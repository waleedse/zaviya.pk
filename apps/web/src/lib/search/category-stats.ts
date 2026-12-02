import { PRODUCTS_INDEX } from '@zaviya/shared'
import { meili } from '@/lib/search/meili'
import { BUDGET_STEPS } from '@/lib/search/product-pure'

/**
 * Price facts for a category that are not thrown off by mis-filed cheap items (a Rs 164 cable in "Laptops").
 * floor = 20% of the median price of the 80 most popular products; items below it are treated as accessories.
 */
export interface CategoryStats { median: number; floor: number; from: number | null; count: number }

const esc = (s: string) => s.replace(/"/g, '')

export async function categoryStats(cat: string): Promise<CategoryStats | null> {
  try {
    const r = await meili<{ hits: { min_price: number }[] }>(
      'POST',
      `/indexes/${PRODUCTS_INDEX}/search`,
      { q: '', filter: [`category_path = "${esc(cat)}"`], sort: ['popularity:desc'], limit: 80, attributesToRetrieve: ['min_price'] },
      6000,
    )
    const prices = r.hits.map((h) => h.min_price).filter((p) => p > 0).sort((a, b) => a - b)
    if (!prices.length) return null
    const median = prices[Math.floor(prices.length / 2)]!
    const floor = Math.round(median * 0.2)
    const c = await meili<{ hits: { min_price: number }[]; estimatedTotalHits: number }>(
      'POST',
      `/indexes/${PRODUCTS_INDEX}/search`,
      { q: '', filter: [`category_path = "${esc(cat)}"`, `min_price >= ${floor}`, 'in_stock_any = true'], sort: ['min_price:asc'], limit: 1, attributesToRetrieve: ['min_price'] },
      6000,
    )
    return { median, floor, from: c.hits[0]?.min_price ?? null, count: c.estimatedTotalHits }
  } catch {
    return null
  }
}

/** Budget steps worth a page for this category: at least 5 real (above-floor) products, and the step is above the cheapest real one */
export async function budgetSteps(cat: string, s: CategoryStats): Promise<{ max: number; count: number }[]> {
  if (s.median < 10_000) return []
  const steps = BUDGET_STEPS.filter((n) => n > (s.from ?? s.floor) && n < s.median * 4)
  const counts = await Promise.all(
    steps.map((n) =>
      meili<{ estimatedTotalHits: number }>(
        'POST',
        `/indexes/${PRODUCTS_INDEX}/search`,
        { q: '', filter: [`category_path = "${esc(cat)}"`, `min_price >= ${s.floor}`, `min_price <= ${n}`], limit: 0 },
        6000,
      ).then((r) => r.estimatedTotalHits).catch(() => 0),
    ),
  )
  return steps.map((max, i) => ({ max, count: counts[i]! })).filter((x) => x.count >= 5)
}
