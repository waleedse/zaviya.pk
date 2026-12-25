import { describe, expect, it } from 'vitest'
import { BIKE_SPECS, INDEXABLE_BIKES, bikeFaqs, bikePageIndexable, onRoadPunjab } from '@/lib/appliances/honda-bikes'
import type { ApplianceView } from '@/lib/appliances/logic'
import { pricePagesForSitemap } from '@/lib/appliances/sitemap'

const bike = (slug: string, pricePkr: number | null, history: [string, number][] = [['2026-11-05T22:47:03Z', 1]]): ApplianceView =>
  ({
    slug,
    name: slug,
    brand: { slug: 'honda', name: 'Honda', kind: 'store' },
    category: { slug: 'motorcycles', name: 'Motorcycles', group: 'vehicles' },
    pricePkr,
    hotScore: 0,
    popularity: 0,
    specs: [],
    cityPrices: [],
    priceHistory: history.map(([date, p]) => ({ date, pricePkr: p })),
  }) as unknown as ApplianceView

describe('Honda 125 and Honda 70 price pages', () => {
  it('adds the Punjab Excise fees of the right engine class', () => {
    expect(onRoadPunjab('honda-cg-125', 238_500)).toEqual({ price: 238_500, registration: 2000, token: 1500, card: 1300, total: 243_300 })
    expect(onRoadPunjab('honda-cd-70', 159_900)!.total).toBe(163_700)
    expect(onRoadPunjab('honda-pridor', 211_900)!.registration).toBe(1500)
  })
  it('has no total without a store price or for an unknown bike', () => {
    expect(onRoadPunjab('honda-cg-125', null)).toBeNull()
    expect(onRoadPunjab('yamaha-ybr', 400_000)).toBeNull()
  })
  it('opens only the two hand-picked pages, each with known specs for every compared model', () => {
    expect(Object.keys(INDEXABLE_BIKES)).toEqual(['honda-cg-125', 'honda-cd-70'])
    expect(bikePageIndexable('honda-cg-125s')).toBe(false)
    for (const slug of Object.values(INDEXABLE_BIKES).flat()) expect(BIKE_SPECS[slug]).toBeDefined()
  })
  it('puts them in the sitemap while they have a price, and dates them by a newer price change', () => {
    const paths = pricePagesForSitemap([bike('honda-cg-125', 238_500), bike('honda-cg-125s', 286_900), bike('honda-cd-70', null)])
    expect(paths.filter((p) => p.path.includes('/honda-'))).toEqual([{ path: '/prices/motorcycles/honda-cg-125', lastmod: '2026-12-26T00:00:00.000Z' }])
    const later = pricePagesForSitemap([bike('honda-cg-125', 243_000, [['2026-11-05T22:47:03Z', 238_500], ['2027-01-02T05:00:00.000Z', 243_000]])])
    expect(later.find((p) => p.path.endsWith('honda-cg-125'))!.lastmod).toContain('2027-01-02')
  })
  it('answers with live prices, not fixed ones', () => {
    const faqs = bikeFaqs(bike('honda-cg-125', 240_000), [bike('honda-cg-125', 240_000), bike('honda-cg-125s', 290_000)])
    expect(faqs[0]!.a).toContain('Rs 244,800')
    expect(faqs[1]!.a).toContain('Rs 50,000 more')
    expect(bikeFaqs(bike('honda-cg-125s', 290_000), [])).toEqual([])
  })
})
