import { describe, expect, it } from 'vitest'
import { groceryCsv, groceryGuide, groceryList, groceryListDay } from '../../src/lib/appliances/grocery-guide'
import { productFaqs, type ApplianceView } from '../../src/lib/appliances/logic'
import { pricePagesForSitemap } from '../../src/lib/appliances/sitemap'
import { itemH1, itemTitle } from '../../src/lib/appliances/searchNames'

const item = (slug: string, name: string, extra: Partial<ApplianceView> = {}): ApplianceView => ({
  id: slug,
  slug,
  name,
  unit: '40 kg',
  brand: { slug: 'pbs', name: 'PBS', kind: 'source' },
  category: { slug: 'lpg-fuel-household', name: 'LPG, Firewood & Soap', singular: 'Item', ur: '', group: 'groceries' },
  cityPrices: [
    { city: 'Islamabad', min: 2000, avg: 2289.99, max: 2500 },
    { city: 'Bannu', min: 1100, avg: 1132.37, max: 1200 },
    { city: 'Karachi', min: 1300, avg: 1395.13, max: 1500 },
  ],
  hotScore: 0,
  pricePkr: 1617,
  listPricePkr: null,
  inStock: null,
  priceUpdatedAt: '2026-12-27T06:00:00.000Z',
  officialUrl: 'https://www.pbs.gov.pk/x/',
  specs: [{ label: 'Prices collected on', value: '2026-12-24' }],
  priceHistory: [
    { date: '2025-12-11T00:00:00.000Z', pricePkr: 1460 },
    { date: '2025-12-24T00:00:00.000Z', pricePkr: 1472 },
    { date: '2026-02-26T00:00:00.000Z', pricePkr: 1500 },
    { date: '2026-12-26T00:00:00.000Z', pricePkr: 1617 },
  ],
  popularity: 50,
  ...extra,
})
const wood = item('firewood-price', 'Firewood 40 kg (1 Maund)')

describe('grocery guide', () => {
  it('works out other weights from the surveyed one', () => {
    const g = groceryGuide(wood)!
    expect(g.rows.find((r) => r.kg === 40)).toEqual({ kg: 40, average: 1617, cheapest: 1132, costliest: 2290 })
    expect(g.rows.find((r) => r.kg === 1)!.average).toBe(40)
    expect([g.cheapest.city, g.costliest.city, g.gapPct]).toEqual(['Bannu', 'Islamabad', 102])
  })
  it('compares with the price recorded a year before the survey, and says nothing without one', () => {
    expect(groceryGuide(wood)!.yearAgo).toMatchObject({ price: 1472, abs: 145, pct: 9.9 })
    expect(groceryGuide(wood)!.yearAgo!.day.slice(0, 10)).toBe('2025-12-24')
    expect(groceryGuide(item('firewood-price', 'Firewood', { priceHistory: wood.priceHistory.slice(2) }))!.yearAgo).toBeNull()
  })
  it('is only for the opened items with a price', () => {
    expect(groceryGuide(item('salt-800g-price', 'Salt 800 g Packet'))).toBeNull()
    expect(groceryGuide(item('firewood-price', 'Firewood', { pricePkr: null }))).toBeNull()
  })
  it('titles and questions use the words people type', () => {
    expect(itemH1(wood)).toBe('Firewood Price today in Pakistan (40 kg)')
    expect(itemTitle(wood, 'December 2026')).toMatch(/^Firewood Price Today in Pakistan \(40 kg, December 2026\)/)
    const qs = productFaqs(wood).map((f) => f.q)
    expect(qs).toContain('What is the firewood price in Pakistan today?')
    expect(qs).toContain('Where is firewood cheapest?')
    expect(qs).toContain('What is the firewood price in Karachi?')
  })
})

describe('grocery price list', () => {
  const all = [wood, ...Array.from({ length: 10 }, (_, i) => item(`x-${i}`, `Item ${i}, small`, { category: { ...wood.category, slug: 'atta-rice', name: 'Atta & Rice' } }))]
  it('groups priced items and leaves out the rest', () => {
    const groups = groceryList([...all, item('none', 'No price', { pricePkr: null })])
    expect(groups.map((g) => [g.category.slug, g.rows.length])).toEqual([['atta-rice', 10], ['lpg-fuel-household', 1]])
    expect(groceryListDay(all)).toBe('2026-12-24')
  })
  it('writes one CSV line per item and city', () => {
    const lines = groceryCsv(all).trim().split('\n')
    expect(lines).toHaveLength(1 + 11 * 3)
    expect(lines).toContain('Firewood 40 kg (1 Maund),40 kg,Bannu,1100,1132.37,1200,2026-12-24')
    expect(lines).toContain('"Item 0, small",40 kg,Bannu,1100,1132.37,1200,2026-12-24')
  })
  it('the sitemap has the list and the opened item, not the closed ones', () => {
    const paths = pricePagesForSitemap(all).map((p) => p.path)
    expect(paths).toContain('/prices/grocery-price-list')
    expect(paths).toContain('/prices/lpg-fuel-household/firewood-price')
    expect(paths.some((p) => p.includes('/x-'))).toBe(false)
  })
})
