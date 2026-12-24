import { describe, expect, it, vi } from 'vitest'
import nextConfig from '../../next.config'
import { EVENT_CACHE_CONTROL, HTML_CACHE_CONTROL, HTML_HEADER_SOURCE, PRICES_CACHE_CONTROL, PRICES_HEADER_SOURCES, sitemapArticleCutoff } from '../../src/lib/crawl-cache'
import { OFFICIAL_RATES_TAG, RESULTS_TAG, revalidateDataTag, revalidateOfficialRatesTag, revalidateResultsTag } from '../../src/lib/revalidate'

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }))
vi.mock('next/cache', () => ({ revalidateTag, revalidatePath: vi.fn() }))

describe('crawl cache (ZAV-229)', () => {
  it('edge caches 5 min, browser always revalidates, edge may serve stale for a day while it refreshes (crawlers never wait)', () => {
    expect(HTML_CACHE_CONTROL).toContain('s-maxage=300')
    expect(HTML_CACHE_CONTROL).toContain('max-age=0')
    expect(HTML_CACHE_CONTROL).toContain('stale-while-revalidate=86400')
  })
  it('header source covers pages but not api, admin, assets or files', () => {
    // Next compiles the source with path-to-regexp; the group is a plain regex, so test it directly
    const re = new RegExp(`^${HTML_HEADER_SOURCE.replace(/^\//, '\\/')}$`)
    for (const ok of ['/', '/latest', '/tag/cricket', '/ur/pakistan', '/pakistan/some-story']) expect(re.test(ok), ok).toBe(true)
    for (const no of ['/api/pipeline/x', '/admin/collections', '/_next/static/a.js', '/card/x.png', '/embed/rates', '/sitemap.xml', '/rss.xml']) expect(re.test(no), no).toBe(false)
  })
  it('prices pages: 30 min edge, a day stale-while-revalidate, browser revalidates', () => {
    expect(PRICES_CACHE_CONTROL).toContain('s-maxage=1800')
    expect(PRICES_CACHE_CONTROL).toContain('max-age=0,')
    expect(PRICES_CACHE_CONTROL).toContain('stale-while-revalidate=86400')
    expect(PRICES_HEADER_SOURCES).toContain('/prices')
    expect(PRICES_HEADER_SOURCES).toContain('/prices/:path*')
  })
  it('sitemap cutoff is exactly 7 days back', () => {
    expect(sitemapArticleCutoff(new Date('2026-10-27T12:00:00Z'))).toBe('2026-10-20T12:00:00.000Z')
  })
  it('event pages: the last matching header rule keeps them about a minute, other prices pages keep 30 min', async () => {
    // @ts-expect-error -- Next's own matcher ships without types
    const { pathToRegexp } = await import('next/dist/compiled/path-to-regexp')
    const rules = await nextConfig.headers!()
    const cacheFor = (path: string) =>
      rules.filter((r) => pathToRegexp(r.source).test(path)).flatMap((r) => r.headers).filter((h) => h.key === 'Cache-Control').pop()?.value
    for (const p of ['/results', '/results/bise-sukkur/class-9', '/ur/results/bise-sukkur', '/winter-vacations-2026-27/punjab', '/prices/rate-list/lahore', '/ur/prices/rate-list/karachi', '/petrol-price-today-pakistan']) {
      expect(cacheFor(p), p).toBe(EVENT_CACHE_CONTROL)
    }
    expect(cacheFor('/prices')).toBe(PRICES_CACHE_CONTROL)
    expect(cacheFor('/prices/motorcycles')).toBe(PRICES_CACHE_CONTROL)
    expect(cacheFor('/latest')).toBe(HTML_CACHE_CONTROL)
  })
  it('a saved result or rate list expires the old copy instead of serving it once more', async () => {
    await revalidateResultsTag()
    await revalidateOfficialRatesTag()
    await revalidateDataTag('petrol')
    await revalidateDataTag('gold')
    expect(revalidateTag).toHaveBeenCalledWith(RESULTS_TAG, { expire: 0 })
    expect(revalidateTag).toHaveBeenCalledWith(OFFICIAL_RATES_TAG, { expire: 0 })
    expect(revalidateTag).toHaveBeenCalledWith('data:petrol', { expire: 0 })
    expect(revalidateTag).toHaveBeenCalledWith('data:gold', 'max')
  })
})
