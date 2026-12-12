import { getPayloadClient } from './payload'
import { siteUrl } from './seo'
import { REMOVED_SITEMAP_DAYS, removedEntriesFromDocs, type PrunedDoc, type RemovedEntry } from './seo-prune'

const PAGE = 500
const MAX_DOCS = 20_000

/**
 * All stories the SEO prune turned gone (410) or noindex in the last 21 days, as en + /ur URLs with lastmod = prune date.
 * Pages through every story. (13 Dec 2026: the first version read one page of 2,500 stories and listed 2,501 of 4,165.)
 */
export async function loadRemovedEntries(): Promise<RemovedEntry[]> {
  const base = siteUrl()
  const docs: PrunedDoc[] = []
  try {
    const payload = await getPayloadClient()
    const since = new Date(Date.now() - REMOVED_SITEMAP_DAYS * 86_400_000).toISOString()
    for (let page = 1; docs.length < MAX_DOCS; page++) {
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
        sort: ['-seo.prunedAt', 'id'],
        limit: PAGE,
        page,
        depth: 1,
        select: { slug: true, category: true, seo: true },
        overrideAccess: true,
      })
      for (const a of res.docs) {
        const cat = typeof a.category === 'object' && a.category ? (a.category as { slug: string }).slug : undefined
        const slug = a.slug as Record<string, string> | string | undefined
        docs.push({
          category: cat,
          en: typeof slug === 'object' ? slug.en : slug,
          ur: typeof slug === 'object' ? slug.ur : undefined,
          prunedAt: a.seo?.prunedAt ?? undefined,
        })
      }
      if (!res.hasNextPage) break
    }
  } catch {
    // database down: an empty sitemap beats an error for the crawler
  }
  return removedEntriesFromDocs(base, docs)
}
