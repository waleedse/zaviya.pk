import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl()
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/og', '/api/media/'],
        // /compare-products/** answers 410 (src/proxy.ts) and must stay crawlable so Google sees the 410 and drops the ~27K URLs.
        // The live compare tool (/products/compare?a=&b=) is for people only: never crawled.
        // 9 Dec 2026 (GSC Crawl stats, 90 d): 54% of Google's crawl went to images, mostly /api/media/file size variants;
        // HTML got only 10%. The square/portrait social formats are for Instagram/Facebook, never for search: keep them out.
        disallow: [
          '/admin', '/api/', '/search', '/ur/search', '/*?q=', '/products/compare', '/ur/products/compare',
          '/api/media/file/*-1080x1080.', '/api/media/file/*-1080x1350.',
        ],
      },
    ],
    // /removed-sitemap.xml lists stories the SEO prune turned 410/noindex so Google recrawls them: remove after 2027-01-05
    sitemap: [`${base}/sitemap.xml`, `${base}/product-sitemap.xml`, `${base}/removed-sitemap.xml`],
    host: base,
  }
}
