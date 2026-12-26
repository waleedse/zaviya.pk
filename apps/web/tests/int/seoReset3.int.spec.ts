import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildPageMetadata } from '../../src/lib/seo'
import { urduIndexable, urduSegment, URDU_SITEMAP_PATHS } from '../../src/lib/index-scope'
import { enforceSitemapPolicy, staticCoreEntries, urduCoreEntries } from '../../src/lib/sitemap-core'
import { chunkRemoved, removedEntriesFromDocs, removedIndexXml, removedSitemapXml } from '../../src/lib/seo-prune'
import robots from '../../src/app/robots'
import { GET as productSitemapGET, HEAD as productSitemapHEAD } from '../../src/app/(frontend)/product-sitemap.xml/route'

const SITE = 'https://zaviya.pk'

describe('Urdu policy', () => {
  it('indexes only the high-demand Urdu pages', () => {
    for (const p of ['/ur', '/ur/', '/ur/gold-rate-today-pakistan', '/ur/petrol-price-today-pakistan', '/ur/namaz-timings', '/ur/namaz-timings/lahore', '/ur/results/lahore', '/ur/winter-vacations-2026-27', '/ur/bisp-8171-pakistan']) {
      expect(urduIndexable(p), p).toBe(true)
    }
    for (const p of ['/ur/pakistan', '/ur/pakistan/some-story', '/ur/dollar-rate-today-pakistan', '/ur/about', '/ur/aqi-pakistan', '/ur/weather/lahore', '/ur/prices', '/gold-rate-today-pakistan', undefined]) {
      expect(urduIndexable(p), String(p)).toBe(false)
    }
  })
  it('reads the first segment after /ur', () => {
    expect(urduSegment('/ur')).toBe('')
    expect(urduSegment('/ur/Namaz-Timings/lahore?x=1')).toBe('namaz-timings')
    expect(urduSegment('/pakistan')).toBeUndefined()
  })
})

describe('hreflang and robots in page metadata (central)', () => {
  const prev = process.env.NEXT_PUBLIC_URDU_ENABLED
  beforeAll(() => { process.env.NEXT_PUBLIC_URDU_ENABLED = 'true' })
  afterAll(() => { if (prev === undefined) delete process.env.NEXT_PUBLIC_URDU_ENABLED; else process.env.NEXT_PUBLIC_URDU_ENABLED = prev })
  it('a pruned Urdu page is noindex, follow with no hreflang, and its English page does not point at it', () => {
    const ur = buildPageMetadata({ locale: 'ur', title: 't', enPath: '/dollar-rate-today-pakistan', urPath: '/ur/dollar-rate-today-pakistan' })
    expect(ur.robots).toMatchObject({ index: false, follow: true })
    expect((ur.alternates as { languages?: unknown }).languages).toBeUndefined()
    const en = buildPageMetadata({ locale: 'en', title: 't', enPath: '/dollar-rate-today-pakistan', urPath: '/ur/dollar-rate-today-pakistan' })
    expect((en.robots as { index: boolean }).index).toBe(true)
    expect((en.alternates as { languages: Record<string, string> }).languages).toEqual({ en: `${SITE}/dollar-rate-today-pakistan`, 'x-default': `${SITE}/dollar-rate-today-pakistan` })
  })
  it('an Urdu story is noindex and has no hreflang on either side', () => {
    const ur = buildPageMetadata({ locale: 'ur', title: 't', enPath: '/pakistan/a', urPath: '/ur/pakistan/b' })
    expect(ur.robots).toMatchObject({ index: false })
    const en = buildPageMetadata({ locale: 'en', title: 't', enPath: '/pakistan/a', urPath: '/ur/pakistan/b' })
    expect(JSON.stringify(en.alternates)).not.toContain('/ur/')
  })
  it('a kept Urdu page stays indexable with hreflang both ways', () => {
    for (const locale of ['en', 'ur'] as const) {
      const m = buildPageMetadata({ locale, title: 't', enPath: '/gold-rate-today-pakistan', urPath: '/ur/gold-rate-today-pakistan' })
      expect((m.robots as { index: boolean }).index).toBe(true)
      expect((m.alternates as { languages: Record<string, string> }).languages).toMatchObject({ en: `${SITE}/gold-rate-today-pakistan`, ur: `${SITE}/ur/gold-rate-today-pakistan` })
    }
    const home = buildPageMetadata({ locale: 'ur', title: 't', enPath: '/', urPath: '/ur' })
    expect((home.robots as { index: boolean }).index).toBe(true)
  })
})

describe('sitemap.xml core list', () => {
  const urls = staticCoreEntries(SITE).map((e) => e.url)
  it('has the daily tools and no junk', () => {
    for (const p of ['/', '/about', '/gold-rate-today-pakistan', '/petrol-price-today-pakistan', '/dollar-rate-today-pakistan', '/passport-fee-pakistan', '/bisp-8171-pakistan', '/sbp-policy-rate', '/prize-bond-list/rs-100', '/namaz-timings', '/namaz-timings/lahore', '/weather', '/aqi-pakistan', '/results', '/winter-vacations-2026-27', '/pakistan', '/cricket']) {
      expect(urls, p).toContain(p === '/' ? SITE : `${SITE}${p}`)
    }
    for (const bad of ['/latest', '/widgets', '/web-stories', '/archive', '/p/', '/tag/', '/product', '/compare', '/mobile', '/baby-names', '/weather/lahore', '/ur']) {
      expect(urls.filter((u) => u.includes(bad)), bad).toEqual([])
    }
  })
  it('lists the hub and nine more namaz cities, no duplicates, English only', () => {
    expect(urls.filter((u) => u.includes('/namaz-timings/'))).toHaveLength(9)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls.some((u) => u.includes('/ur'))).toBe(false)
    expect(urls.length).toBeLessThan(100)
  })
  it('lists four Urdu pages with their English twins', () => {
    const e = urduCoreEntries(SITE)
    expect(e.map((x) => x.url).filter((u) => u.includes('/ur'))).toEqual(URDU_SITEMAP_PATHS.map((p) => `${SITE}${p}`))
    expect(e).toHaveLength(URDU_SITEMAP_PATHS.length * 2)
  })
  it('the final gate drops pruned Urdu URLs and alternates that name them', () => {
    const out = enforceSitemapPolicy([
      { url: `${SITE}/ur/pakistan` },
      { url: `${SITE}/pakistan/a`, alternates: { languages: { en: `${SITE}/pakistan/a`, ur: `${SITE}/ur/pakistan/b` } } },
      { url: `${SITE}/pakistan/a` },
      ...urduCoreEntries(SITE),
    ])
    expect(out.filter((e) => e.url === `${SITE}/pakistan/a`)).toHaveLength(1)
    expect(out.find((e) => e.url === `${SITE}/pakistan/a`)!.alternates).toBeUndefined()
    expect(out.some((e) => e.url === `${SITE}/ur/pakistan`)).toBe(false)
    expect(out.filter((e) => e.url.includes('/ur'))).toHaveLength(URDU_SITEMAP_PATHS.length)
  })
  it('sitemap.ts reads only indexable stories of any age', () => {
    const src = readFileSync('src/app/(frontend)/sitemap.ts', 'utf8')
    expect(src).toContain("'seo.noindex': { not_equals: true }")
    expect(src).toContain("'seo.gone': { not_equals: true }")
    expect(src).not.toContain('sitemapArticleCutoff')
    expect(src).not.toMatch(/webStories|getArchiveDays|phoneSitemapEntries|offerSitemapEntries/)
  })
})

describe('robots.txt and product sitemap', () => {
  it('lists the main, news and removed sitemaps only', () => {
    expect(robots().sitemap).toEqual([`${SITE}/sitemap.xml`, `${SITE}/news-sitemap.xml`, `${SITE}/removed-sitemap.xml`])
  })
  it('product-sitemap.xml answers 410', async () => {
    for (const fn of [productSitemapGET, productSitemapHEAD]) expect((await fn()).status).toBe(410)
  })
})

describe('noindex on product, compare, mobile and price-item pages', () => {
  const base = 'src/app/(frontend)/[locale]'
  it.each(['product/[id]', 'products', 'compare/[pair]', 'mobile/[slug]', 'mobile-prices', 'mobile-prices/[slug]', 'prices/item/[slug]', 'prices/compare/[pair]', 'prices/on-sale', 'prices/shop/[group]'])('%s', (dir) => {
    const src = readFileSync(`${base}/${dir}/page.tsx`, 'utf8')
    const calls = src.match(/buildPageMetadata\(\{/g)!.length
    expect(src.match(/noindex: true,/g)!.length).toBeGreaterThanOrEqual(calls)
  })
  it('price item pages: brand lists stay hidden, only the hand-picked bikes and the weekly chicken page are indexed', () => {
    const src = readFileSync(`${base}/prices/[category]/[slug]/page.tsx`, 'utf8')
    expect(src.match(/noindex: true,/g)).toHaveLength(1)
    expect(src).toContain('const road = bikePageIndexable(a.slug) ?')
    expect(src).toContain('noindex: !road && !(INDEXABLE_GROCERY_ITEMS.includes(a.slug) && a.pricePkr),')
  })
  it('city price pages: only the hand-picked ones are indexed', () => {
    expect(readFileSync(`${base}/prices/[category]/[slug]/[city]/page.tsx`, 'utf8')).toContain('noindex: !cityPageIndexable(slug, city),')
  })
  it('keeps the /prices hub and category hubs on their own rules', () => {
    for (const dir of ['prices', 'prices/[category]', 'prices/c/[...path]']) {
      expect(readFileSync(`${base}/${dir}/page.tsx`, 'utf8')).not.toMatch(/^\s*noindex: true,/m)
    }
  })
})

describe('removed sitemap covers every pruned story', () => {
  const docs = Array.from({ length: 4165 }, (_, i) => ({ category: 'pakistan', en: `s-${i}`, ur: i % 3 === 0 ? `u-${i}` : undefined, prunedAt: '2026-12-13T10:00:00Z' }))
  it('lists every en and ur URL, then splits into files of at most 5,000', () => {
    const entries = removedEntriesFromDocs(SITE, docs)
    expect(entries).toHaveLength(4165 + Math.ceil(4165 / 3))
    expect(entries.filter((e) => e.loc.includes('/ur/'))).toHaveLength(Math.ceil(4165 / 3))
    const parts = chunkRemoved(entries)
    expect(parts.map((p) => p.length)).toEqual([5000, entries.length - 5000])
    expect(parts.flat()).toHaveLength(entries.length)
  })
  it('skips stories without a category or prune date and builds an index', () => {
    expect(removedEntriesFromDocs(SITE, [{ en: 'a', prunedAt: '2026-12-13T00:00:00Z' }, { category: 'x', en: 'a' }])).toEqual([])
    const idx = removedIndexXml(SITE, 2, '2026-12-13T10:00:00.000Z')
    expect(idx).toContain('<sitemapindex')
    expect(idx).toContain(`${SITE}/removed-sitemap/2.xml`)
    expect(removedSitemapXml(chunkRemoved(removedEntriesFromDocs(SITE, docs))[1]!).match(/<url>/g)).toHaveLength(removedEntriesFromDocs(SITE, docs).length - 5000)
  })
})
