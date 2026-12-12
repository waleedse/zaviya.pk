/**
 * SEO reset 2 (12 Dec 2026): which published story is kept in Google, hidden from Google, or removed (410).
 * Plan: ~/.zaviya-agents/shared/SEO-RESET-PLAN-2026-12-12.md. Pure rules here; scripts/seo-prune.ts does the I/O.
 */

export const GONE_MIN_AGE_DAYS = 14
export const GONE_MAX_VIEWS_30D = 5 // fewer than this in 30 days
export const REMOVED_SITEMAP_DAYS = 21
export const REMOVED_SITEMAP_MAX_URLS = 5000

export type Bucket = 'keep' | 'gone' | 'noindex'

export type PruneInput = {
  /** en and /ur path of the story are in the Google-clicks keep-list */
  inKeepList: boolean
  ageDays: number
  views30: number
  /** the story is already gone (410): stays gone unless it is in the keep-list */
  alreadyGone?: boolean
}

export function decideBucket(i: PruneInput): Bucket {
  if (i.inKeepList) return 'keep'
  if (i.alreadyGone) return 'gone' // sticky: Google has been told 410, a re-run must not resurrect it
  if (i.ageDays > GONE_MIN_AGE_DAYS && i.views30 < GONE_MAX_VIEWS_30D) return 'gone'
  return 'noindex'
}

/** The flags a bucket means. A gone story is also noindex so any list we forgot still keeps it out of Google. */
export function targetFlags(b: Bucket): { noindex: boolean; gone: boolean } {
  return b === 'keep' ? { noindex: false, gone: false } : b === 'gone' ? { noindex: true, gone: true } : { noindex: true, gone: false }
}

export type Flags = { noindex: boolean; gone: boolean }

export const flagsChanged = (cur: Flags, next: Flags): boolean => cur.noindex !== next.noindex || cur.gone !== next.gone

/** prunedAt feeds the removal sitemap, so it is stamped only when the story ends up gone or noindex AND that is a change. */
export function shouldStampPrunedAt(cur: Flags, next: Flags): boolean {
  return flagsChanged(cur, next) && (next.gone || next.noindex)
}

/** '/Pakistan/slug/?utm=1' -> '/pakistan/slug' (decoded, no query, no trailing slash) so keep-list, views and article paths compare. */
export function normalizePath(p: string): string {
  let s = p.trim().split(/[?#]/)[0]!
  try {
    s = decodeURIComponent(s)
  } catch {
    // keep as is
  }
  s = s.replace(/\/+$/, '')
  return (s || '/').toLowerCase()
}

export function parseKeepList(text: string): Set<string> {
  return new Set(
    text
      .split(/[,\n]/)
      .map((x) => x.trim())
      .filter((x) => x.startsWith('/'))
      .map(normalizePath),
  )
}

export const articlePaths = (category: string, enSlug?: string, urSlug?: string): string[] => [
  ...(enSlug ? [normalizePath(`/${category}/${enSlug}`)] : []),
  ...(urSlug ? [normalizePath(`/ur/${category}/${urSlug}`)] : []),
]

export const ageInDays = (publishedAt: string | Date, now: Date): number =>
  Math.floor((now.getTime() - new Date(publishedAt).getTime()) / 86_400_000)

export type RemovedEntry = { loc: string; lastmod: string }

/** /removed-sitemap.xml body. Newest prune first, capped at 5,000 URLs. */
export function removedSitemapXml(entries: RemovedEntry[]): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const urls = entries
    .slice(0, REMOVED_SITEMAP_MAX_URLS)
    .map((e) => `<url><loc>${esc(e.loc)}</loc><lastmod>${e.lastmod}</lastmod></url>`)
    .join('')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}\n</urlset>`
}

export const csvCell = (v: string | number | boolean): string => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))

export type ArticleRow = {
  id: number | string
  category: string
  enSlug?: string
  urSlug?: string
  publishedAt: string
  noindex: boolean
  gone: boolean
}

export type Decision = {
  id: number | string
  path: string
  bucket: Bucket
  views30: number
  ageDays: number
  from: Flags
  to: Flags
  changed: boolean
  stampPrunedAt: boolean
}

/** One decision per published story. `views` maps a normalized path to its pageviews in the last 30 days; en and /ur views add up. */
export function planPrune(rows: ArticleRow[], views: Map<string, number>, keep: Set<string>, now: Date): Decision[] {
  return rows.map((r) => {
    const paths = articlePaths(r.category, r.enSlug, r.urSlug)
    const views30 = paths.reduce((n, p) => n + (views.get(p) ?? 0), 0)
    const ageDays = ageInDays(r.publishedAt, now)
    const bucket = decideBucket({ inKeepList: paths.some((p) => keep.has(p)), ageDays, views30, alreadyGone: r.gone })
    const from = { noindex: r.noindex, gone: r.gone }
    const to = targetFlags(bucket)
    return {
      id: r.id,
      path: paths[0] ?? '',
      bucket,
      views30,
      ageDays,
      from,
      to,
      changed: flagsChanged(from, to),
      stampPrunedAt: shouldStampPrunedAt(from, to),
    }
  })
}

// ---- removed sitemap, all pruned URLs (13 Dec 2026) ----
/** 4,165 stories were pruned but the sitemap listed 2,501 URLs: it read only the first 2,500 stories (limit = half the URL cap). */
export type PrunedDoc = { category?: string; en?: string; ur?: string; prunedAt?: string }

/** Every en and /ur URL of the pruned stories, newest prune first, nothing dropped. */
export function removedEntriesFromDocs(base: string, docs: PrunedDoc[]): RemovedEntry[] {
  const out: RemovedEntry[] = []
  for (const d of docs) {
    if (!d.category || !d.prunedAt) continue
    const lastmod = new Date(d.prunedAt).toISOString()
    if (d.en) out.push({ loc: `${base}/${d.category}/${d.en}`, lastmod })
    if (d.ur) out.push({ loc: `${base}/ur/${d.category}/${d.ur}`, lastmod })
  }
  return out
}

/** Parts of at most 5,000 URLs each (the sitemap protocol limit is 50,000; 5,000 keeps each file small and quick to read). */
export function chunkRemoved(entries: RemovedEntry[], size = REMOVED_SITEMAP_MAX_URLS): RemovedEntry[][] {
  const parts: RemovedEntry[][] = []
  for (let i = 0; i < entries.length; i += size) parts.push(entries.slice(i, i + size))
  return parts
}

/** /removed-sitemap.xml when there is more than one part: an index pointing at /removed-sitemap/1.xml, 2.xml, ... */
export function removedIndexXml(base: string, parts: number, lastmod: string): string {
  const items = Array.from({ length: parts }, (_, i) => `<sitemap><loc>${base}/removed-sitemap/${i + 1}.xml</loc><lastmod>${lastmod}</lastmod></sitemap>`).join('')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items}</sitemapindex>\n`
}
