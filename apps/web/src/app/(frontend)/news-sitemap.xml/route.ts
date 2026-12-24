import { SITE } from '@zaviya/shared'
import { NEWS_SITEMAP_HOURS, newsEntries, newsSitemapXml, type NewsDoc } from '@/lib/news-sitemap'
import { getPayloadClient } from '@/lib/payload'
import { siteUrl } from '@/lib/seo'

/** Stories with an official source from the last 48 hours, at most three a day: see lib/news-sitemap.ts */
export const dynamic = 'force-dynamic'

export async function GET() {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'articles',
    locale: 'en',
    fallbackLocale: false,
    where: {
      and: [
        { _status: { equals: 'published' } },
        { workflow: { not_equals: 'retracted' } },
        { publishedAt: { greater_than: new Date(Date.now() - NEWS_SITEMAP_HOURS * 3_600_000).toISOString() } },
        { 'seo.noindex': { not_equals: true } },
        { 'seo.gone': { not_equals: true } },
        { 'seo.canonical': { exists: false } },
      ],
    },
    sort: '-publishedAt',
    limit: 200,
    depth: 1,
    select: { slug: true, title: true, publishedAt: true, category: true, sources: true },
    overrideAccess: true,
  })
  return new Response(newsSitemapXml(newsEntries(res.docs as unknown as NewsDoc[]), siteUrl(), SITE.brandName), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=300' },
  })
}
