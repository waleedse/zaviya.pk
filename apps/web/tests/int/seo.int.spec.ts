import { describe, it, expect } from 'vitest'
import robots from '@/app/robots'
import { newsSitemapEntry } from '@/lib/news-sitemap'
import { dataPageJsonLd, newsArticleJsonLd, organizationJsonLd, logoUrl, brandedTitle, buildPageMetadata, websiteJsonLd } from '@/lib/seo'

const SITE = 'https://zaviya.pk'

describe('news sitemap entries', () => {
  const english = { slug: 'sbp-rate', title: 'SBP holds rate', publishedAt: '2026-10-12T00:00:00Z', category: { slug: 'business' } }
  it('emits an English entry', () => {
    const e = newsSitemapEntry(english, 'en', SITE, 'Zaviya')!
    expect(e).toContain('<loc>https://zaviya.pk/business/sbp-rate</loc>')
    expect(e).toContain('<news:language>en</news:language>')
  })
  it('skips an English-only article for ur (empty slug and title)', () => {
    expect(newsSitemapEntry({ ...english, slug: '', title: '' }, 'ur', SITE, 'Zaviya')).toBeNull()
    expect(newsSitemapEntry({ ...english, slug: undefined, title: undefined }, 'ur', SITE, 'Zaviya')).toBeNull()
    expect(newsSitemapEntry({ ...english, title: '  ' }, 'ur', SITE, 'Zaviya')).toBeNull()
  })
  it('emits ur entry only with Urdu slug and title', () => {
    const e = newsSitemapEntry({ ...english, slug: 'rate', title: 'شرح سود' }, 'ur', SITE, 'Zaviya')!
    expect(e).toContain('/ur/business/rate')
    expect(e).toContain('<news:language>ur</news:language>')
  })
})

describe('robots', () => {
  it('allows /api/media/file/x.jpg despite the /api/ disallow (longest match wins)', () => {
    const rule = (robots().rules as { allow: string[]; disallow: string[] }[])[0]
    const path = '/api/media/file/x.jpg'
    const best = (list: string[]) => Math.max(-1, ...list.filter((p) => path.startsWith(p)).map((p) => p.length))
    expect(rule.allow).toContain('/api/media/')
    expect(best(rule.allow)).toBeGreaterThan(best(rule.disallow))
  })
  it('blocks the compare tool but leaves /compare-products open so Google can see the 410', () => {
    const rule = (robots().rules as { allow: string[]; disallow: string[] }[])[0]
    expect(rule.disallow).toEqual(expect.arrayContaining(['/products/compare', '/ur/products/compare']))
    expect(rule.disallow.some((d) => d.includes('compare-products'))).toBe(false)
  })
})

describe('structured data', () => {
  const base = {
    title: 'T', dek: 'd', publishedAt: '2026-10-12T00:00:00Z', href: '/cricket/t', author: { name: 'Zaviya' },
    category: { slug: 'cricket', name: 'Cricket' },
  }
  it('falls back to the og image when there is no hero', () => {
    const ld = newsArticleJsonLd({ ...base, image: null } as never, 'en')
    expect(ld.image).toHaveLength(1)
    expect(ld.image[0]).toContain('/api/og?')
  })
  it('uses the hero image when present', () => {
    const ld = newsArticleJsonLd({ ...base, image: { url: '/api/media/file/a.jpg' } } as never, 'en')
    expect(ld.image[0]).toMatch(/\/api\/media\/file\/a\.jpg$/)
  })
  it('uses a PNG logo and alternateName', () => {
    expect(logoUrl()).toMatch(/\/logo\.png$/)
    expect(organizationJsonLd().alternateName).toEqual(['Zaviya.pk', 'Zaviya PK', 'زاویہ', 'Zaviya News'])
    expect(newsArticleJsonLd({ ...base, image: null } as never, 'en').publisher.logo.url).toMatch(/logo\.png$/)
  })
})

describe('brand in titles and schema (ZAV-125)', () => {
  it('appends " | Zaviya" when the whole title is within 65 characters', () => {
    expect(brandedTitle('SBP holds rate')).toBe('SBP holds rate | Zaviya')
  })
  it('keeps a long headline whole, without the brand', () => {
    const long = 'Government announces a sweeping new package of relief measures for exporters'
    expect(long.length).toBeGreaterThan(60)
    expect(brandedTitle(long)).toBe(long)
  })
  it('fits exactly at 65 characters and not at 66', () => {
    const fit = 'x'.repeat(65 - ' | Zaviya'.length)
    expect(brandedTitle(fit)).toBe(`${fit} | Zaviya`)
    expect(brandedTitle(`${fit}y`)).toBe(`${fit}y`)
  })
  it('sets the branded title, plain og:title and og:site_name', () => {
    const m = buildPageMetadata({ locale: 'en', title: 'SBP holds rate', enPath: '/business/sbp' })
    expect(m.title).toEqual({ absolute: 'SBP holds rate | Zaviya' })
    expect(m.openGraph?.title).toBe('SBP holds rate')
    expect((m.openGraph as { siteName?: string }).siteName).toBe('Zaviya')
  })
  it('uses one brand name for Organization, WebSite and publisher', () => {
    const base = { title: 'T', dek: 'd', publishedAt: '2026-10-12T00:00:00Z', href: '/cricket/t', author: { name: 'Zaviya' }, category: { slug: 'cricket', name: 'Cricket' }, image: null }
    const org = organizationJsonLd() as Record<string, unknown>
    const site = websiteJsonLd('en') as Record<string, unknown>
    expect(org.name).toBe('Zaviya')
    expect(site.name).toBe('Zaviya')
    expect(site.alternateName).toEqual(['Zaviya.pk', 'Zaviya PK', 'زاویہ', 'Zaviya News'])
    expect(newsArticleJsonLd(base as never, 'en').publisher.name).toBe('Zaviya')
  })
})

describe('daily rate page schema', () => {
  it('emits a WebPage with dateModified and the right language', () => {
    const ld = dataPageJsonLd({ title: 'Petrol Price Today in Pakistan', intro: 'Official OGRA rates', updatedAt: '2026-12-03T05:32:26.952Z' }, '/ur/petrol-price-today-pakistan', 'ur')
    expect(ld['@type']).toBe('WebPage')
    expect(ld.dateModified).toBe('2026-12-03T05:32:26.952Z')
    expect(ld.inLanguage).toBe('ur-PK')
    expect(ld.url).toMatch(/\/ur\/petrol-price-today-pakistan$/)
  })
  it('omits dateModified when the page has no update time', () => {
    const ld = dataPageJsonLd({ title: 'Gold Rate Today in Pakistan' }, '/gold-rate-today-pakistan', 'en')
    expect('dateModified' in ld).toBe(false)
    expect('description' in ld).toBe(false)
  })
})
