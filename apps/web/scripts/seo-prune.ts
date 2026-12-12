/**
 * SEO reset 2 (12 Dec 2026): hybrid prune of published stories. DRY-RUN unless --apply.
 *
 *   pnpm payload run scripts/seo-prune.ts --keep /tmp/gsc-keep-90d.txt --out /tmp/seo-prune.csv            (dry run)
 *   pnpm payload run scripts/seo-prune.ts --keep /tmp/gsc-keep-90d.txt --out /tmp/seo-prune.csv --apply    (writes)
 *
 * Rules (lib/seo-prune.ts): keep-list -> indexable; else older than 14 days and under 5 pageviews in 30 days -> gone (410);
 * else noindex. Idempotent: only stories whose flags change are written; a gone story stays gone unless it is in the keep-list.
 * Writes run with context.skipSideEffects, so there is no revalidate/IndexNow/audit row per story.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { csvCell, normalizePath, parseKeepList, planPrune, type ArticleRow, type Decision } from '../src/lib/seo-prune'

const args = process.argv.slice(2)
const flag = (name: string) => args.includes(`--${name}`)
const value = (name: string) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : undefined
}

const CONCURRENCY = 5

async function main() {
  const keepFile = value('keep')
  const out = value('out') ?? `seo-prune-${new Date().toISOString().slice(0, 10)}.csv`
  const apply = flag('apply')
  if (!keepFile) throw new Error('--keep <file> is required (comma separated paths that earned Google clicks)')
  const keep = parseKeepList(readFileSync(keepFile, 'utf8'))
  if (keep.size === 0) throw new Error(`keep-list ${keepFile} has no paths: refusing to run`)

  const payload = await getPayload({ config })
  const now = new Date()

  // pageviews of the last 30 days per path (bots are stored apart, in zaviya_bot_hits)
  const res = (await payload.db.drizzle.execute(
    sql`SELECT path, count(*)::int AS n FROM zaviya_pageviews WHERE ts >= now() - interval '30 days' GROUP BY path`,
  )) as unknown as { rows?: { path: string; n: number }[] } | { path: string; n: number }[]
  const viewRows = Array.isArray(res) ? res : (res.rows ?? [])
  const views = new Map<string, number>()
  for (const r of viewRows) {
    const p = normalizePath(r.path)
    views.set(p, (views.get(p) ?? 0) + Number(r.n))
  }

  // every published story, including ones already marked gone
  const rows: ArticleRow[] = []
  for (let page = 1; ; page++) {
    const r = await payload.find({
      collection: 'articles',
      where: { and: [{ _status: { equals: 'published' } }, { workflow: { not_equals: 'retracted' } }] },
      locale: 'all',
      select: { slug: true, category: true, publishedAt: true, createdAt: true, seo: true },
      sort: 'id',
      page,
      limit: 500,
      depth: 1,
      overrideAccess: true,
    })
    for (const a of r.docs) {
      const slug = a.slug as Record<string, string> | string | undefined
      const cat = typeof a.category === 'object' && a.category ? (a.category as { slug: string }).slug : undefined
      if (!cat) continue
      rows.push({
        id: a.id,
        category: cat,
        enSlug: typeof slug === 'object' ? slug?.en : slug,
        urSlug: typeof slug === 'object' ? slug?.ur : undefined,
        publishedAt: (a.publishedAt ?? a.createdAt) as string,
        noindex: Boolean(a.seo?.noindex),
        gone: Boolean(a.seo?.gone),
      })
    }
    if (!r.hasNextPage) break
  }

  const plan = planPrune(rows, views, keep, now)
  const count = (f: (d: Decision) => boolean) => plan.filter(f).length
  console.log(`${apply ? 'APPLY' : 'DRY RUN'}: ${plan.length} published stories, keep-list ${keep.size} paths, ${views.size} paths with views`)
  for (const b of ['keep', 'noindex', 'gone'] as const) {
    console.log(`  ${b.padEnd(8)} ${String(count((d) => d.bucket === b)).padStart(5)}   (will change: ${count((d) => d.bucket === b && d.changed)})`)
  }

  const header = 'path,bucket,views30,age_days,noindex_before,gone_before,noindex_after,gone_after,changed'
  const lines = plan.map((d) =>
    [d.path, d.bucket, d.views30, d.ageDays, d.from.noindex, d.from.gone, d.to.noindex, d.to.gone, d.changed].map(csvCell).join(','),
  )
  writeFileSync(out, `${header}\n${lines.join('\n')}\n`)
  console.log(`decisions written to ${out}`)

  if (!apply) {
    console.log('dry run: nothing written. Add --apply to write.')
    return
  }

  const todo = plan.filter((d) => d.changed)
  const stamp = now.toISOString()
  let done = 0
  const failed: (number | string)[] = []
  let next = 0
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < todo.length) {
        const d = todo[next++]!
        try {
          await payload.update({
            collection: 'articles',
            id: d.id,
            data: { seo: { noindex: d.to.noindex, gone: d.to.gone, ...(d.stampPrunedAt ? { prunedAt: stamp } : {}) } },
            context: { skipSideEffects: true },
            depth: 0,
            overrideAccess: true,
          })
          if (++done % 250 === 0) console.log(`  ${done}/${todo.length}`)
        } catch (err) {
          failed.push(d.id)
          console.error(`  failed ${d.id}: ${(err as Error).message}`)
        }
      }
    }),
  )
  console.log(`applied ${done}/${todo.length}${failed.length ? `, FAILED ${failed.length}: ${failed.join(' ')} (re-run to retry)` : ''}`)
  console.log('Pages refresh within 5 min (ISR); the 410 starts within 10 min (proxy cache). /removed-sitemap.xml now lists the changed stories.')
  if (failed.length) process.exitCode = 1
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => process.exit())
