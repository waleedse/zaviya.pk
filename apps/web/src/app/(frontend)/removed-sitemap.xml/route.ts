import { siteUrl } from '@/lib/seo'
import { loadRemovedEntries } from '@/lib/removed-sitemap'
import { chunkRemoved, removedIndexXml, removedSitemapXml } from '@/lib/seo-prune'

/**
 * SEO reset 2/3: TEMPORARY sitemap of stories the prune turned gone (410) or noindex in the last 21 days, lastmod = the prune
 * date, so Google recrawls them and sees the 410 / noindex (those only count after a recrawl).
 * Up to 5,000 URLs per file: one file when it fits, otherwise this URL becomes an index of /removed-sitemap/1.xml, 2.xml, ...
 * Remove after 2027-01-05 (delete both routes and the robots.txt entry).
 */
export const dynamic = 'force-dynamic'

const HEADERS = { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' }

export async function GET() {
  const entries = await loadRemovedEntries()
  const parts = chunkRemoved(entries)
  if (parts.length <= 1) return new Response(removedSitemapXml(entries), { headers: HEADERS })
  return new Response(removedIndexXml(siteUrl(), parts.length, entries[0]!.lastmod), { headers: HEADERS })
}
