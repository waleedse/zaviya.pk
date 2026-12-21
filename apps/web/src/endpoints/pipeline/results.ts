import type { Endpoint, PayloadRequest } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import { canCreateExam, classify, extractLinks, type FoundLink } from '../../lib/results/watch-parse'
import { revalidateResultsTag } from '../../lib/revalidate'
import { json, requireBotOrAdmin } from './helpers'

/**
 * Results watch (worker job every 30 minutes, docs/SEO-KEYWORD-PLAN.md section 4.2).
 * 1. Opens each board's result page / home page and keeps the links about results, date sheets and roll number slips.
 *    A NEW official link that names one exam (classes, session, year) we list as not yet announced marks it announced,
 *    with the link as its source. An exam we have no row for is added when it is a second annual result of the running
 *    cycle (canCreateExam); any other one is reported as a signal. The first visit to a board only records what is there.
 * 2. Reads Google News for each board's result headlines from the last 3 days. News never changes a page by itself:
 *    it is stored as a signal for the editor to confirm.
 * Boards whose site answered get checkedAt = today, so pages can honestly say when they were last checked.
 */

type Row = Record<string, unknown>
const run = async (req: PayloadRequest, q: ReturnType<typeof sql>): Promise<Row[]> => ((await req.payload.db.drizzle.execute(q)) as unknown as { rows?: Row[] }).rows ?? []

const UA = 'Mozilla/5.0 (compatible; ZaviyaBot/1.0; +https://zaviya.pk/p/about)'
const todayPk = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10)

async function get(url: string, ms = 15_000): Promise<string | null> {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xml;q=0.9,*/*;q=0.8' }, signal: AbortSignal.timeout(ms), redirect: 'follow' })
    if (!r.ok) return null
    return (await r.text()).slice(0, 1_500_000)
  } catch {
    return null
  }
}

/** Google News RSS headlines about this board's results (last 3 days) */
async function news(boardName: string): Promise<FoundLink[]> {
  const q = `"${boardName.replace(/^BISE /, '')}" (result OR gazette OR "date sheet") when:3d`
  const xml = await get(`https://news.google.com/rss/search?${new URLSearchParams({ q, hl: 'en-PK', gl: 'PK', ceid: 'PK:en' })}`)
  if (!xml) return []
  return [...xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>/g)]
    .map((m) => ({ text: m[1]!.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').trim(), href: m[2]!.trim() }))
    .filter((l) => /result|gazette|date ?sheet/i.test(l.text))
    // 6 Dec 2026: "Hyderabad" also matched Indian lottery / NEET / Telangana items. Keep only Pakistani board news.
    .filter((l) => /\b(bise|board|matric|inter|ssc|hssc|class (9|10|11|12)|9th|10th|11th|12th|pakistan|punjab|sindh|kp|balochistan)\b/i.test(l.text))
    .filter((l) => !/lottery|sambad|neet|jee|cbse|icse|telangana|ts ?bie|\bts (inter|ssc)\b|assam|kerala|andhra|india/i.test(l.text))
    .slice(0, 10)
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []
  let i = 0
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++
      out[idx] = await fn(items[idx]!)
    }
  }))
  return out
}

interface Board { id: number; slug: string; name: string; officialSite?: string | null; resultUrl?: string | null }
interface Exam { id: number; board: number | { id: number }; classLevel: string; session: string; year: number; status: string }

export async function resultsWatch(req: PayloadRequest) {
  const today = todayPk()
  const year = Number(today.slice(0, 4))
  const boards = (await req.payload.find({ collection: 'result-boards', limit: 100, depth: 0, pagination: false })).docs as unknown as Board[]
  const exams = (await req.payload.find({ collection: 'result-exams', limit: 1000, depth: 0, pagination: false, where: { year: { greater_than_equal: year - 1 } } })).docs as unknown as Exam[]
  const report = { boards: boards.length, reached: 0, newOfficial: 0, newNews: 0, announced: [] as string[], signals: [] as string[] }

  await pool(boards, 6, async (b) => {
    const pages = [b.resultUrl, b.officialSite].filter((u): u is string => Boolean(u))
    const found: FoundLink[] = []
    let reached = false
    for (const u of [...new Set(pages)]) {
      const html = await get(u)
      if (html) {
        reached = true
        found.push(...extractLinks(html, u))
      }
    }
    const had = Number((await run(req, sql`SELECT count(*)::int AS n FROM result_watch_signals WHERE board_slug = ${b.slug} AND source = 'official'`))[0]?.n ?? 0)
    for (const l of found) {
      const info = classify(l.text)
      const ins = await run(req, sql`INSERT INTO result_watch_signals (board_slug, source, url, text, kind, info) VALUES (${b.slug}, 'official', ${l.href.slice(0, 1000)}, ${l.text.slice(0, 300)}, ${info.kind}, ${JSON.stringify(info)}::jsonb) ON CONFLICT DO NOTHING RETURNING id`)
      if (!ins.length || had === 0) continue // seen before, or the baseline visit
      report.newOfficial++
      if (info.kind !== 'result' || !info.session || !info.year || !info.classes.length) {
        report.signals.push(`${b.slug}: official "${l.text}"`)
        continue
      }
      for (const c of info.classes) {
        const e = exams.find((x) => (typeof x.board === 'number' ? x.board : x.board.id) === b.id && x.classLevel === String(c) && x.session === info.session && x.year === info.year)
        if (e?.status === 'announced') continue
        const data = { status: 'announced' as const, announcedDate: today, sourceUrl: l.href, resultLink: l.href, sourceNote: `New link on ${b.name}'s official site: "${l.text}" (found by Zaviya results watch, ${today})`, checkedAt: today }
        if (e) {
          await req.payload.update({ collection: 'result-exams', id: e.id, data })
          e.status = 'announced'
        } else if (canCreateExam(info, today)) {
          const made = await req.payload.create({ collection: 'result-exams', data: { board: b.id, classLevel: String(c) as '9' | '10' | '11' | '12', session: info.session, year: info.year, ...data } })
          exams.push({ id: Number(made.id), board: b.id, classLevel: String(c), session: info.session, year: info.year, status: 'announced' })
        } else {
          report.signals.push(`${b.slug}: official "${l.text}" names class ${c} ${info.session} ${info.year}, not on the site`)
          continue
        }
        report.announced.push(`${b.slug} class ${c} ${info.session} ${info.year}`)
        await run(req, sql`UPDATE result_watch_signals SET action = 'announced' WHERE id = ${ins[0]!.id as number}`)
      }
    }
    if (reached) {
      report.reached++
      await run(req, sql`UPDATE result_boards SET checked_at = ${today} WHERE id = ${b.id}`)
    }
    for (const n of await news(b.name)) {
      const info = classify(n.text)
      const ins = await run(req, sql`INSERT INTO result_watch_signals (board_slug, source, url, text, kind, info) VALUES (${b.slug}, 'news', ${n.href.slice(0, 1000)}, ${n.text.slice(0, 300)}, ${info.kind}, ${JSON.stringify(info)}::jsonb) ON CONFLICT DO NOTHING RETURNING id`)
      if (ins.length) {
        report.newNews++
        report.signals.push(`${b.slug}: news "${n.text}"`)
      }
    }
  })
  await revalidateResultsTag()
  return report
}

export const resultEndpoints: Endpoint[] = [
  {
    path: '/pipeline/results/watch',
    method: 'post',
    handler: async (req) => {
      const denied = requireBotOrAdmin(req)
      if (denied) return denied
      return json({ ok: true, report: await resultsWatch(req) })
    },
  },
  {
    // What the watch saw lately (for the editor and the daily SEO run)
    path: '/pipeline/results/signals',
    method: 'get',
    handler: async (req) => {
      const denied = requireBotOrAdmin(req)
      if (denied) return denied
      const days = Math.min(Number(new URL(req.url!).searchParams.get('days')) || 2, 30)
      const rows = await run(req, sql`SELECT board_slug, source, kind, text, url, action, first_seen FROM result_watch_signals WHERE first_seen > now() - make_interval(days => ${days}) AND (source = 'news' OR first_seen > (SELECT min(first_seen) + interval '1 hour' FROM result_watch_signals s2 WHERE s2.board_slug = result_watch_signals.board_slug AND s2.source = 'official')) ORDER BY first_seen DESC LIMIT 200`)
      return json({ ok: true, signals: rows })
    },
  },
]
