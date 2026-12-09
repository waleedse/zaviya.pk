import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl()
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/og', '/api/media/'],
        // /compare-products: one URL per pair of products (40k+ found by Google, none worth indexing)
        // 9 Dec 2026 (GSC Crawl stats, 90 d): 54% of Google's crawl went to images, mostly /api/media/file size variants;
        // HTML got only 10%. The square/portrait social formats are for Instagram/Facebook, never for search: keep them out.
        disallow: [
          '/admin', '/api/', '/search', '/ur/search', '/*?q=', '/compare-products/', '/ur/compare-products/',
          '/api/media/file/*-1080x1080.', '/api/media/file/*-1080x1350.',
        ],
      },
    ],
    sitemap: [`${base}/sitemap.xml`, `${base}/news-sitemap.xml`, `${base}/product-sitemap.xml`],
    host: base,
  }
}
