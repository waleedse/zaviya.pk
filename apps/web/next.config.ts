import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'
import { HTML_CACHE_CONTROL, HTML_HEADER_SOURCE, PRICES_CACHE_CONTROL, PRICES_HEADER_SOURCES } from './src/lib/crawl-cache'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  transpilePackages: ['@zaviya/shared'],
  // Pre-rendering reads the live DB; on a loaded server a page can take over the 60 s default (the 22 Oct deploys failed on it)
  staticPageGenerationTimeout: 240,
  images: {
    remotePatterns: [
      // Cloudflare R2 public bucket for media in production
      ...(process.env.R2_PUBLIC_URL ? [{ protocol: 'https' as const, hostname: new URL(process.env.R2_PUBLIC_URL).hostname }] : []),
    ],
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  async rewrites() {
    // IndexNow key file (ZAV-146): /<key>.txt is answered by /api/indexnow/<key>, which checks it against INDEXNOW_KEY
    return [{ source: '/:key([A-Za-z0-9-]{8,128}).txt', destination: '/api/indexnow/:key' }]
  },
  async headers() {
    // ZAV-215: Cloudflare was stamping its 4 h default max-age on the sitemaps, so Google could read a news sitemap hours old.
    // Browsers/Google always revalidate; the edge may hold them a few minutes.
    const cc = 'public, max-age=0, s-maxage=300, stale-while-revalidate=300'
    return [
      { source: '/sitemap.xml', headers: [{ key: 'Cache-Control', value: cc }] },
      { source: '/news-sitemap.xml', headers: [{ key: 'Cache-Control', value: cc }] },
      // ZAV-229: HTML pages (Next keeps a Cache-Control set here instead of its own s-maxage=60)
      { source: HTML_HEADER_SOURCE, headers: [{ key: 'Cache-Control', value: HTML_CACHE_CONTROL }] },
      // Prices: longer edge cache (last matching rule wins in Next)
      ...PRICES_HEADER_SOURCES.map((source) => ({ source, headers: [{ key: 'Cache-Control', value: PRICES_CACHE_CONTROL }] })),
    ]
  },
  async redirects() {
    return [
      { source: '/sbp-policy-rate-pakistan', destination: '/sbp-policy-rate', permanent: true },
      { source: '/aqi-today-pakistan', destination: '/aqi-pakistan', permanent: true },
      { source: '/ur/aqi-today-pakistan', destination: '/ur/aqi-pakistan', permanent: true },
      { source: '/zaviya-news', destination: '/about', permanent: true },
      { source: '/ur/zaviya-news', destination: '/ur/about', permanent: true },
      // One URL per query (11 Dec 2026): the two e-passport fee articles split 'e passport fee pakistan' with the fee tool page
      // (GSC: 66 vs 58 impressions). A canonical/noindex is only a hint; a 301 hands their signals to the tool page.
      { source: '/tech-telecom/e-passport-fee-in-pakistan', destination: '/passport-fee-pakistan', permanent: true },
      { source: '/pakistan/pakistan-e-passport-fee-new-rates-validity-pages', destination: '/passport-fee-pakistan', permanent: true },
      { source: '/tech-telecom/pakistan-e-passport-fee-new-rates-validity-pages', destination: '/passport-fee-pakistan', permanent: true },
      // 12 Oct articles whose URL is the tool query itself, with October numbers (petrol Rs398, gold $4,206); noindexed, now 301.
      { source: '/pakistan/petrol-price-in-pakistan-today', destination: '/petrol-price-today-pakistan', permanent: true },
      { source: '/business/gold-rate-in-pakistan-today-spot-gold-4206', destination: '/gold-rate-today-pakistan', permanent: true },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname, '../..'),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
