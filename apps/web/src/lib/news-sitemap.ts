import { pktDate } from './web-stories'

/**
 * News sitemap (back on 25 Dec 2026, in a small form). The SEO reset removed it because it listed 40 rewrites a day.
 * It now takes only a story that names its official source (a `sources` row with tier 1: the notice, the regulator, the
 * board), at most three per Pakistan day, from the last 48 hours as Google News asks. A story without one is not listed,
 * so the way to add a story is to open the official document and cite it.
 */
export const NEWS_SITEMAP_HOURS = 48
export const NEWS_SITEMAP_PER_DAY = 3

export interface NewsDoc {
  slug?: unknown
  title?: unknown
  publishedAt?: unknown
  category?: unknown
  sources?: unknown
}

export interface NewsEntry {
  path: string
  title: string
  date: string
}

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const hasOfficialSource = (sources: unknown): boolean => Array.isArray(sources) && sources.some((s) => (s as { tier?: unknown } | null)?.tier === 1)

export function newsEntries(docs: NewsDoc[], now: Date = new Date()): NewsEntry[] {
  const since = now.getTime() - NEWS_SITEMAP_HOURS * 3_600_000
  const perDay = new Map<string, number>()
  return docs
    .flatMap((d) => {
      const category = text((d.category as { slug?: unknown } | null | undefined)?.slug)
      const entry = { path: `/${category}/${text(d.slug)}`, title: text(d.title), date: text(d.publishedAt) }
      const at = Date.parse(entry.date)
      return category && text(d.slug) && entry.title && at >= since && at <= now.getTime() && hasOfficialSource(d.sources) ? [entry] : []
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((e) => {
      const day = pktDate(new Date(e.date))
      const n = (perDay.get(day) ?? 0) + 1
      perDay.set(day, n)
      return n <= NEWS_SITEMAP_PER_DAY
    })
}

export function newsSitemapXml(entries: NewsEntry[], siteUrl: string, publication: string): string {
  const urls = entries.map(
    (e) => `
  <url>
    <loc>${esc(siteUrl + e.path)}</loc>
    <news:news>
      <news:publication><news:name>${esc(publication)}</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${esc(e.date)}</news:publication_date>
      <news:title>${esc(e.title)}</news:title>
    </news:news>
  </url>`,
  )
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls.join('')}
</urlset>`
}
