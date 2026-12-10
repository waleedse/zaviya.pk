import { describe, expect, it } from 'vitest'
import { lastPriceChange, newestOf, productLastmod } from '../../src/lib/lastmod'
import { itemLastmod, listLastmod } from '../../src/lib/appliances/sitemap'
import { phoneLastmod } from '../../src/lib/phones/sitemap'
import { mergeAppliance } from '../../src/lib/appliances/importer'
import { buildDoc } from '../../src/lib/search/build-doc'

describe('lastPriceChange', () => {
  it('is the date of the newest row whose price differs from the one before', () => {
    const h = [
      { date: '2026-11-01T06:00:00Z', pricePkr: 100 },
      { date: '2026-11-08T06:00:00Z', pricePkr: 110 },
      { date: '2026-12-10T06:00:00Z', pricePkr: 110 },
    ]
    expect(lastPriceChange(h)).toBe('2026-11-08T06:00:00.000Z')
  })
  it('uses the first price when it never moved, and ignores row order', () => {
    const h = [
      { date: '2026-12-09T06:00:00Z', pricePkr: 50 },
      { date: '2026-11-01T06:00:00Z', pricePkr: 50 },
    ]
    expect(lastPriceChange(h)).toBe('2026-11-01T06:00:00.000Z')
  })
  it('is undefined without a usable history', () => {
    expect(lastPriceChange([])).toBeUndefined()
    expect(lastPriceChange(undefined)).toBeUndefined()
    expect(lastPriceChange([{ date: 'bad', pricePkr: 5 }, { date: '2026-11-01T00:00:00Z', pricePkr: 0 }])).toBeUndefined()
  })
  it('compares each phone variant with its own earlier row, then takes the newest', () => {
    const h = [
      { date: '2026-11-01T00:00:00Z', variant: '8/128', pricePkr: 100 },
      { date: '2026-11-02T00:00:00Z', variant: '8/256', pricePkr: 200 },
      { date: '2026-12-01T00:00:00Z', variant: '8/256', pricePkr: 200 },
      { date: '2026-11-20T00:00:00Z', variant: '8/128', pricePkr: 90 },
    ]
    expect(phoneLastmod({ priceHistory: h.map((r) => ({ ...r })) })).toBe('2026-11-20T00:00:00.000Z')
  })
})

describe('sitemap lastmod selection', () => {
  const stale = { priceHistory: [{ date: '2026-11-01T06:00:00Z', pricePkr: 10 }] }
  const moved = { priceHistory: [{ date: '2026-11-01T06:00:00Z', pricePkr: 10 }, { date: '2026-12-05T06:00:00Z', pricePkr: 12 }] }
  it('item lastmod ignores priceUpdatedAt and updatedAt (daily check, every save)', () => {
    const item = { ...stale, priceUpdatedAt: '2026-12-10T07:14:28.118Z', updatedAt: '2026-12-10T07:14:28.118Z' }
    expect(itemLastmod(item)).toBe('2026-11-01T06:00:00.000Z')
  })
  it('category, brand and compare pages take the newest real change among their items', () => {
    expect(listLastmod([stale, moved])).toBe('2026-12-05T06:00:00.000Z')
    expect(listLastmod([{ priceHistory: [] }])).toBeUndefined()
  })
  it('newestOf skips empty values', () => {
    expect(newestOf([undefined, null, '2026-11-01T00:00:00Z'])).toBe('2026-11-01T00:00:00.000Z')
    expect(newestOf([])).toBeUndefined()
  })
})

describe('a daily check with the same price does not move lastmod', () => {
  it('appliance merge adds no history row when the price is unchanged', () => {
    const base = { name: 'Sugar', brand: 'pbs', category: 'sugar-tea-spices', officialUrl: 'https://pbs.gov.pk/x', pricePkr: 150 }
    const first = mergeAppliance(null, base as never, new Date('2026-12-01T06:00:00Z'))
    const again = mergeAppliance(first.data, base as never, new Date('2026-12-10T06:00:00Z'))
    expect(again.change).toBeNull()
    expect(again.data.priceHistory).toHaveLength(1)
    expect(lastPriceChange(again.data.priceHistory!.map((r) => ({ date: r.date, pricePkr: r.pricePkr })))).toBe('2026-12-01T06:00:00.000Z')
  })
})

describe('product sitemap lastmod', () => {
  it('uses the price change time and omits when unknown (never the crawl time)', () => {
    expect(productLastmod({ price_changed_at: 1_765_000_000 })).toBe('<lastmod>2025-12-06T05:46:40.000Z</lastmod>')
    expect(productLastmod({})).toBe('')
    expect(productLastmod({ price_changed_at: null })).toBe('')
  })
  it('buildDoc carries the newest price_changed_at of its stores and none when no price ever changed', () => {
    const row = (store: string, changed: string | null) => ({ slug: store, store, title: 'T', group: 'mobiles', url: 'https://x.pk', price_pkr: 10, seen_at: '2026-12-10T00:00:00Z', price_changed_at: changed })
    const doc = buildDoc('k', [row('a', '2026-11-01T00:00:00Z'), row('b', '2026-12-01T00:00:00Z')])
    expect(doc?.price_changed_at).toBe(Math.floor(Date.parse('2026-12-01T00:00:00Z') / 1000))
    expect(buildDoc('k', [row('a', null)])?.price_changed_at).toBeUndefined()
  })
})
