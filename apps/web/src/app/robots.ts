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
        disallow: ['/admin', '/api/', '/search', '/ur/search', '/*?q=', '/compare-products/', '/ur/compare-products/'],
      },
    ],
    sitemap: [`${base}/sitemap.xml`, `${base}/news-sitemap.xml`, `${base}/product-sitemap.xml`],
    host: base,
  }
}
