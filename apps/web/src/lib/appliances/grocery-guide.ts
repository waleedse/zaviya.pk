import { pricedCities } from './cities'
import { priceDay, type ApplianceView } from './logic'
import { buildSeries, changeOver, priceAt, type Change } from './series'

/** The all-items list and the guide section on the opened grocery pages went live on this day (PKT) */
export const GROCERY_GUIDE_ON = '2026-12-28'
export const GROCERY_LIST_PATH = '/prices/grocery-price-list'
export const GROCERY_LIST_CSV = '/data/grocery-prices-pakistan.csv'

/** Weights people ask for, per item, and how many kg the surveyed price covers. Only items sold by weight. */
const WEIGHTS: Readonly<Record<string, { surveyedKg: number; kg: readonly number[] }>> = {
  'firewood-price': { surveyedKg: 40, kg: [1, 5, 10, 20, 40, 100] },
  'gur-price': { surveyedKg: 1, kg: [1, 2, 5, 10, 40] },
  'mustard-oil-price': { surveyedKg: 1, kg: [0.5, 1, 5, 16] },
  'sugar-price': { surveyedKg: 1, kg: [1, 5, 10, 40, 50] },
  'beef-price': { surveyedKg: 1, kg: [0.5, 1, 2, 5] },
  'mutton-price': { surveyedKg: 1, kg: [0.5, 1, 2, 5] },
  'daal-mash-price': { surveyedKg: 1, kg: [0.5, 1, 5, 40] },
  'daal-chana-price': { surveyedKg: 1, kg: [0.5, 1, 5, 40] },
}

export const hasGroceryGuide = (a: ApplianceView): boolean => a.slug in WEIGHTS && a.brand.kind === 'source' && !!a.pricePkr && pricedCities(a).length >= 3

const YEAR = 365 * 86_400_000

export interface GroceryGuideData {
  rows: { kg: number; average: number; cheapest: number; costliest: number }[]
  cheapest: { city: string; avg: number }
  costliest: { city: string; avg: number }
  gapPct: number
  /** the last recorded price at least a year before the survey day, with the day it was recorded */
  yearAgo: { price: number; day: string; abs: number; pct: number } | null
  day?: string
}

export function groceryGuide(a: ApplianceView): GroceryGuideData | null {
  if (!hasGroceryGuide(a)) return null
  const { surveyedKg, kg } = WEIGHTS[a.slug]!
  const cities = pricedCities(a)
  const cheapest = cities[0]!
  const costliest = cities.at(-1)!
  const at = (price: number, w: number) => Math.round((price / surveyedKg) * w)
  const day = priceDay(a)
  const series = buildSeries(a.priceHistory, null)
  const surveyed = day ? Date.parse(day) : NaN
  // end of that day: a survey dated 24 Dec counts for 24 Dec
  const cut = surveyed - YEAR + 86_399_000
  const old = Number.isFinite(surveyed) ? priceAt(series, cut) : null
  const point = old == null ? undefined : series.filter((p) => p.t <= cut).at(-1)
  const abs = old == null ? 0 : a.pricePkr! - old
  return {
    rows: kg.map((w) => ({ kg: w, average: at(a.pricePkr!, w), cheapest: at(cheapest.avg, w), costliest: at(costliest.avg, w) })),
    cheapest,
    costliest,
    gapPct: Math.round((costliest.avg / cheapest.avg - 1) * 100),
    yearAgo: old && point ? { price: old, day: new Date(point.t).toISOString(), abs, pct: Math.round((abs / old) * 1000) / 10 } : null,
    day,
  }
}

export interface GroceryListRow {
  item: ApplianceView
  price: number
  week: Change | null
  cheapest: { city: string; avg: number }
  costliest: { city: string; avg: number }
}

/** What a kitchen buys first comes first; a new category lands at the end */
const CATEGORY_ORDER = ['atta-rice', 'sugar-tea-spices', 'cooking-oil-ghee', 'milk-dairy', 'meat-chicken-eggs', 'vegetables-fruits', 'daal-pulses', 'lpg-fuel-household']
const orderOf = (slug: string) => (CATEGORY_ORDER.indexOf(slug) + 1 || CATEGORY_ORDER.length + 1)

/** Every surveyed grocery with a price, grouped by category */
export function groceryList(all: ApplianceView[]): { category: ApplianceView['category']; rows: GroceryListRow[] }[] {
  const groups = new Map<string, { category: ApplianceView['category']; rows: GroceryListRow[] }>()
  for (const item of all) {
    if (item.brand.kind !== 'source' || item.category.group !== 'groceries' || !item.pricePkr) continue
    const cities = pricedCities(item)
    if (!cities.length) continue
    const g = groups.get(item.category.slug) ?? { category: item.category, rows: [] }
    g.rows.push({ item, price: item.pricePkr, week: changeOver(buildSeries(item.priceHistory, item.pricePkr, item.priceUpdatedAt), 7), cheapest: cities[0]!, costliest: cities.at(-1)! })
    groups.set(item.category.slug, g)
  }
  for (const g of groups.values()) g.rows.sort((x, y) => x.item.name.localeCompare(y.item.name))
  return [...groups.values()].sort((x, y) => orderOf(x.category.slug) - orderOf(y.category.slug) || x.category.name.localeCompare(y.category.name))
}

/** The survey day the list speaks for: the newest one among its items */
export const groceryListDay = (all: ApplianceView[]): string | undefined =>
  all
    .filter((a) => a.brand.kind === 'source' && a.category.group === 'groceries' && a.pricePkr)
    .map(priceDay)
    .filter((d): d is string => !!d)
    .sort()
    .at(-1)

const cell = (v: string | number) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : String(v))

/** One line per item and city, so anybody can sort or chart it */
export function groceryCsv(all: ApplianceView[]): string {
  const out = ['item,unit,city,lowest_pkr,average_pkr,highest_pkr,surveyed_on']
  for (const { rows } of groceryList(all)) {
    for (const { item } of rows) {
      for (const c of [...pricedCities(item)].sort((x, y) => x.city.localeCompare(y.city))) {
        out.push([item.name, item.unit ?? '', c.city, c.min ?? '', c.avg, c.max ?? '', (priceDay(item) ?? '').slice(0, 10)].map(cell).join(','))
      }
    }
  }
  return `${out.join('\n')}\n`
}
