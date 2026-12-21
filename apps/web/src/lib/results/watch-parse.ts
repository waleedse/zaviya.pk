/**
 * Pure parsing for the results watch (docs/SEO-KEYWORD-PLAN.md section 4.2): which links on a board's site are about a
 * result, and which exam (classes, session, year) a link names. No network here, so it is unit tested.
 */

export type WatchKind = 'result' | 'notice' | 'datesheet' | 'rollslip' | 'other'
export interface LinkInfo { kind: WatchKind; classes: (9 | 10 | 11 | 12)[]; session: 'annual' | 'supplementary' | null; year: number | null }
export interface FoundLink { href: string; text: string }

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&#8211;|&ndash;/g, '-').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

/** Anchors whose text names a result, gazette, date sheet or roll number slip, made absolute and de-duplicated */
export function extractLinks(html: string, baseUrl: string): FoundLink[] {
  const out = new Map<string, FoundLink>()
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]{1,400}?)<\/a>/gi)) {
    const text = decode(m[2]!)
    if (text.length < 4 || text.length > 200) continue
    if (!/result|gazette|position|date ?sheet|roll ?(no|number)|slip/i.test(text)) continue
    let href: string
    try {
      href = new URL(m[1]!.trim(), baseUrl).toString()
    } catch {
      continue
    }
    if (!/^https?:/.test(href)) continue
    const key = `${href}|${text.toLowerCase()}`
    if (!out.has(key)) out.set(key, { href, text })
  }
  return [...out.values()]
}

/** "Result SSC (Part-I & II) 2nd Annual 2026" -> result, classes 9 and 10, supplementary, 2026 */
export function classify(raw: string): LinkInfo {
  let t = ` ${raw.toLowerCase().replace(/[()\[\],]/g, ' ').replace(/\s+/g, ' ')} `
  const kind: WatchKind = /date ?sheet|schedule/.test(t)
    ? 'datesheet'
    : /roll ?(no|number)|slip|admit/.test(t)
      ? 'rollslip'
      : // Seen on board sites in Dec 2026: "National Talent Scholarship ... Result of SSC", "Result Card - SSC (9th)", "OLD RESULTS SSC ANNUAL 2025 AND 2026",
        // "Gazette HSSC 1st Annual 2026 Medical Technology". None of them is a new board result.
        /admission|form|fee|registration|re-?checking|re-?totall?ing|scholarship|result card|old results?|medical tech/.test(t)
        ? 'other'
        : // "Press Note ... Regarding Result Announcement of SSC 2nd Annual 2026" (Sargodha, 1 Dec 2026) gives the DATE, not the result
          /press note|regarding|notification|will be (announced|declared)|announcement date|result date|to be announced/.test(t)
          ? 'notice'
          : /result|gazette|position holder/.test(t)
          ? 'result'
          : 'other'
  const years = [...t.matchAll(/\b(20[2-3]\d)\b/g)].map((m) => Number(m[1]))
  const year = years.length ? Math.max(...years) : null
  // KP boards write "HSSC A-II 2026" (Annual-II); Quetta writes "HSSC Bi-Annual". "F.A-II" is a class, not a session.
  const session = /supplementary|supply|\b(2nd|second) annual|\bbi-?annual|annual[- ]?(ii|2)\b|(?<![.\w])a-(ii|2)\b/.test(t)
    ? 'supplementary'
    : /\bannual\b|(?<![.\w])a-(i|1)\b/.test(t)
      ? 'annual'
      : null
  // drop the session words so "2nd annual" is not read as "2nd year"
  t = t.replace(/\b(1st|2nd|first|second) annual\b/g, ' ').replace(/annual[- ]?(i|ii|1|2)\b/g, ' ').replace(/(?<![.\w])a-(i|ii|1|2)\b/g, ' ')
  const classes = new Set<9 | 10 | 11 | 12>()
  if (/\b9th\b|class[- ]?9\b|\bix\b/.test(t)) classes.add(9)
  if (/\b10th\b|class[- ]?10\b|\bx\b/.test(t)) classes.add(10)
  if (/\b11th\b|class[- ]?11\b|\b(1st|first) year\b|\bxi\b/.test(t)) classes.add(11)
  if (/\b12th\b|class[- ]?12\b|\b(2nd|second) year\b|\bxii\b/.test(t)) classes.add(12)
  if (!classes.size) {
    const hssc = /\bhssc\b|\binter(mediate)?\b|\bfsc\b|\bf\.?a\b/.test(t)
    const ssc = !hssc && /\bssc\b|\bmatric(ulation)?\b|\bsecondary\b/.test(t)
    if (hssc || ssc) {
      const [lo, hi] = hssc ? ([11, 12] as const) : ([9, 10] as const)
      const p1 = /part[- ]?(i|1)\b(?![- ]?&)/.test(t) || /part[- ]?(i|1)\s*(&|and)/.test(t)
      const p2 = /part[- ]?(ii|2)\b|(&|and)\s*(ii|2)\b/.test(t)
      if (p1 || !p2) classes.add(lo)
      if (p2 || !p1) classes.add(hi)
    }
  }
  return { kind, classes: [...classes].sort((a, b) => a - b), session, year }
}

/**
 * May the watch add an exam we have no row for? (22 Dec 2026: Quetta's 15 Dec HSSC second annual gazette was read and then
 * dropped, because no row existed.) Only second annual results of the running cycle: boards keep posting annual gazettes and
 * notices for months, so a new link would give an annual result a wrong date. Those stay signals for a person to enter.
 */
export function canCreateExam(info: LinkInfo, today: string): boolean {
  if (info.kind !== 'result' || info.session !== 'supplementary' || !info.year || !info.classes.length) return false
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  // The second annual exam is sat from October and its results run into the next March
  return (info.year === year && month >= 9) || (info.year === year - 1 && month <= 3)
}
