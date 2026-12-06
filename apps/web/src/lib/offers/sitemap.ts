import type { MetadataRoute } from 'next'
import { OFFER_GROUPS } from '@zaviya/shared'
import { offerGroupSummaries } from './queries'

type Entry = MetadataRoute.Sitemap[number]

/**
 * Store category pages only. The single-store /prices/item pages (about 3,900, 84% of the old sitemap) are left
 * out (6 Dec 2026): each copies one shop's listing, and GSC showed Google reading the main sitemap only once in
 * 18 days while 42K URLs sat "discovered, not indexed". Products sold by 2+ stores are in /product-sitemap.xml.
 * The item pages stay live; they are only not advertised. Never takes the sitemap down.
 */
export async function offerSitemapEntries(siteUrl: string): Promise<Entry[]> {
  try {
    const sums = await offerGroupSummaries()
    const out: Entry[] = []
    for (const g of OFFER_GROUPS) {
      const s = sums.find((x) => x.slug === g.slug)
      if (g.slug !== 'other' && s && s.count >= 6) out.push({ url: `${siteUrl}/prices/shop/${g.slug}`, changeFrequency: 'daily', priority: 0.8 })
    }
    return out
  } catch (err) {
    console.error('offer sitemap failed', err)
    return []
  }
}
