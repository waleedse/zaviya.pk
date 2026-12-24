import { describe, expect, it } from 'vitest'
import { pricePagesForSitemap } from '@/lib/appliances/sitemap'
import type { ApplianceView } from '@/lib/appliances/logic'
import { PRICES_SITEMAP_CATEGORIES } from '@/lib/index-scope'

const CITIES = ['Karachi', 'Lahore']
const item = (category: string, group: string, n: number): ApplianceView =>
  ({
    slug: `${category}-${n}`,
    name: `${category} ${n}`,
    brand: group === 'groceries' ? { slug: 'pbs', name: 'PBS', kind: 'source' } : { slug: 'honda', name: 'Honda' },
    category: { slug: category, name: category, group },
    pricePkr: 100 + n,
    hotScore: 0,
    priceHistory: [{ date: `2026-12-${10 + n}T06:00:00Z`, pricePkr: 100 + n }],
    cityPrices: group === 'groceries' ? CITIES.map((city) => ({ city, avg: 100 })) : [],
  }) as unknown as ApplianceView
const many = (category: string, group: string, count: number) => Array.from({ length: count }, (_, i) => item(category, group, i))

describe('price pages in the sitemap', () => {
  const all = [...many('fans', 'cooling', 9), ...many('motorcycles', 'vehicles', 4), ...many('cars', 'vehicles', 1), ...many('vegetables-fruits', 'groceries', 5), ...many('atta-rice', 'groceries', 5)]
  const paths = pricePagesForSitemap(all).map((p) => p.path)

  it('lists what people open, not the biggest categories, and only with 3+ priced items', () => {
    expect(paths).toEqual(expect.arrayContaining(['/prices/vegetables-fruits', '/prices/atta-rice', '/prices/motorcycles']))
    expect(paths).not.toContain('/prices/fans')
    expect(paths).not.toContain('/prices/cars')
  })
  it('lists the rate list of every city with enough PBS items, dated by the last price change', () => {
    expect(paths).toEqual(expect.arrayContaining(['/prices/rate-list/karachi', '/prices/rate-list/lahore']))
    expect(pricePagesForSitemap(all).find((p) => p.path === '/prices/rate-list/karachi')!.lastmod).toBe('2026-12-14T06:00:00.000Z')
    expect(pricePagesForSitemap(many('atta-rice', 'groceries', 4)).some((p) => p.path.includes('rate-list'))).toBe(false)
  })
  it('lists only the hand-picked city pages', () => {
    const milk = [{ ...item('milk-dairy', 'groceries', 1), slug: 'fresh-milk-price', cityPrices: ['Karachi', 'Lahore', 'Quetta'].map((city) => ({ city, avg: 240 })) } as unknown as ApplianceView]
    const got = pricePagesForSitemap(milk).map((p) => p.path)
    expect(got.sort()).toEqual(['/prices/milk-dairy/fresh-milk-price/karachi', '/prices/milk-dairy/fresh-milk-price/lahore'])
  })
  it('names each category once', () => {
    expect(new Set(PRICES_SITEMAP_CATEGORIES).size).toBe(PRICES_SITEMAP_CATEGORIES.length)
  })
})
