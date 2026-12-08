import { describe, expect, it } from 'vitest'
import { rateListCities, rateListHref, rateListRows, rateListTitle } from '@/lib/appliances/cities'
import type { ApplianceView } from '@/lib/appliances/logic'

const pbs = { slug: 'pbs', name: 'Pakistan Bureau of Statistics', kind: 'source' as const }
const item = (slug: string, cat: 'vegetables-fruits' | 'atta-rice', cities: string[], price: number | null = 100): ApplianceView => ({
  id: slug,
  slug,
  name: slug,
  brand: pbs,
  category: cat === 'vegetables-fruits' ? { slug: cat, name: 'Vegetables & Fruits', singular: 'Item', ur: 'سبزی', group: 'groceries' } : { slug: cat, name: 'Atta, Rice & Bread', singular: 'Staple', ur: 'آٹا', group: 'groceries' },
  cityPrices: cities.map((city, i) => ({ city, min: 90, avg: 95 + i, max: 110 })),
  hotScore: 0,
  pricePkr: price,
  listPricePkr: null,
  inStock: true,
  officialUrl: 'https://www.pbs.gov.pk/',
  specs: [],
  priceHistory: [],
  popularity: 50,
})

describe('city rate lists (sabzi rate list today lahore)', () => {
  const staples = Array.from({ length: 8 }, (_, i) => item(`staple-${i}`, 'atta-rice', ['Lahore', 'Karachi', 'Dera Ghazi Khan']))
  const veg = ['tomato-price', 'onion-price'].map((s) => item(s, 'vegetables-fruits', ['Lahore', 'Karachi']))
  const unpriced = item('garlic-price', 'vegetables-fruits', ['Lahore'], null)
  const all = [...staples, ...veg, unpriced]

  it('lists every priced PBS grocery in the city, vegetables first', () => {
    const r = rateListRows(all, 'lahore')!
    expect(r.city).toBe('Lahore')
    expect(r.rows).toHaveLength(10)
    expect(r.rows.slice(0, 2).map((x) => x.item.slug)).toEqual(['onion-price', 'tomato-price'])
  })

  it('needs at least 10 items, so thin cities get no page', () => {
    expect(rateListRows(all, 'dera-ghazi-khan')).toBeNull()
    expect(rateListRows(all, 'quetta')).toBeNull()
    expect(rateListCities(all)).toEqual(['Karachi', 'Lahore'])
  })

  it('builds the URL and the search title', () => {
    expect(rateListHref('Dera Ghazi Khan')).toBe('/prices/rate-list/dera-ghazi-khan')
    expect(rateListTitle('Lahore', '4 Dec 2026')).toBe('Sabzi Rate List Lahore (4 Dec 2026): Vegetables, Fruit, Atta')
    expect(rateListTitle('Lahore', '8 Dec 2026', true)).toBe('Sabzi Rate List Today Lahore (8 Dec 2026): Vegetables, Fruit, Atta')
    expect(rateListTitle('Rawalpindi', '8 Dec 2026').length).toBeLessThanOrEqual(68)
  })
})
