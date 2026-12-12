import { getPayloadClient } from '@/lib/payload'
import { siteUrl } from '@/lib/seo'
import { REMOVED_SITEMAP_DAYS, REMOVED_SITEMAP_MAX_URLS, removedSitemapXml, type RemovedEntry } from '@/lib/seo-prune'

/**
 * SEO reset 2: TEMPORARY sitemap of stories the prune turned gone (410) or noindex in the last 21 days, lastmod = the prune
 * date, so Google recrawls them and sees the 410 / noindex (those only count after a recrawl).
 * Remove after 2027-01-05 (delete this route and the robots.txt entry).
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  const base = siteUrl()
  const entries: RemovedEntry[] = []
  try {
    const payload = await getPayloadClient()
    const since = new Date(Date.now() - REMOVED_SITEMAP_DAYS * 86_400_000).toISOString()
    const res = await payload.find({
      collection: 'articles',
      where: {
        and: [
          { _status: { equals: 'published' } },
          { 'seo.prunedAt': { greater_than_equal: since } },
          { or: [{ 'seo.gone': { equals: true } }, { 'seo.noindex': { equals: true } }] },
        ],
      },
      locale: 'all',
      sort: '-seo.prunedAt',
      limit: Math.ceil(REMOVED_SITEMAP_MAX_URLS / 2),
      depth: 1,
      select: { slug: true, category: true, seo: true },
      overrideAccess: true,
    })
    for (const a of res.docs) {
      const cat = typeof a.category === 'object' && a.category ? (a.category as { slug: string }).slug : undefined
      const slug = a.slug as Record<string, string> | string | undefined
      const en = typeof slug === 'object' ? slug.en : slug
      const ur = typeof slug === 'object' ? slug.ur : undefined
      const prunedAt = a.seo?.prunedAt
      if (!cat || !prunedAt) continue
      const lastmod = new Date(prunedAt).toISOString()
      if (en) entries.push({ loc: `${base}/${cat}/${en}`, lastmod })
      if (ur) entries.push({ loc: `${base}/ur/${cat}/${ur}`, lastmod })
    }
  } catch {
    // database down: an empty sitemap beats an error for the crawler
  }
  return new Response(removedSitemapXml(entries), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  })
}
