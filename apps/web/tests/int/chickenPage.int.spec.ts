import { describe, expect, it } from 'vitest'
import { pricePagesForSitemap } from '@/lib/appliances/sitemap'
import type { ApplianceView } from '@/lib/appliances/logic'
import { CORE_TOOL_PATHS } from '@/lib/index-scope'
import { PERMANENT_REDIRECTS } from '@/lib/redirects'

const NEW = '/prices/meat-chicken-eggs/live-chicken-price'
const item = (slug: string, pricePkr: number | null) =>
  ({ id: 1, slug, name: slug, pricePkr, cityPrices: [], priceHistory: [], category: { slug: 'meat-chicken-eggs', name: 'Meat', group: 'groceries' }, brand: { slug: 'pbs', name: 'PBS', kind: 'source' } }) as unknown as ApplianceView

describe('one chicken rate page', () => {
  it('sends the old address to the weekly page', () => {
    for (const source of ['/chicken-price-pakistan', '/ur/chicken-price-pakistan']) expect(PERMANENT_REDIRECTS.find((r) => r.source === source)?.destination).toBe(NEW)
    expect(CORE_TOOL_PATHS).not.toContain('/chicken-price-pakistan')
  })
  it('lists the weekly page in the sitemap only while it has a price', () => {
    expect(pricePagesForSitemap([item('live-chicken-price', 392)]).map((p) => p.path)).toContain(NEW)
    expect(pricePagesForSitemap([item('live-chicken-price', null)]).map((p) => p.path)).not.toContain(NEW)
    expect(pricePagesForSitemap([item('salt-800g-price', 150)]).map((p) => p.path)).not.toContain('/prices/meat-chicken-eggs/salt-800g-price')
  })
})
