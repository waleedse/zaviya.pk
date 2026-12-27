import type { CityPrice } from '@zaviya/shared'
import { searchName } from './searchNames'
import type { ApplianceView } from './logic'

/**
 * Items that get a page per city (/prices/<category>/<item>/<city>): the groceries people search by city.
 * Prices come only from the PBS weekly survey (17 cities). Gold and the dollar get no city pages: no real per-city source.
 */
export const CITY_PAGE_ITEMS = [
  'eggs-price',
  'atta-20kg-price',
  'live-chicken-price',
  'sugar-price',
  'ghee-1kg-price',
  'fresh-milk-price',
  'dahi-price',
  'tomato-price',
  'onion-price',
  'lpg-cylinder-price',
  'beef-price',
  'mutton-price',
] as const

/**
 * City pages Google may index (25 Dec 2026). SEO reset 3 hid every one of them, also the ones Bing shows at #2 for
 * "fresh milk price karachi today" while Google's first page is shops. A short hand-picked list, not every city:
 * widen it only when these get into Google's index.
 */
export const INDEXABLE_CITY_ITEMS: readonly string[] = ['fresh-milk-price', 'dahi-price', 'eggs-price', 'atta-20kg-price', 'beef-price', 'mutton-price']
/** Grocery pages (all cities on one page) that are indexed: the weekly PBS figure arrives by itself, unlike the hand-edited page it replaced. */
export const INDEXABLE_GROCERY_ITEMS: readonly string[] = [
  'live-chicken-price',
  // 28 Dec 2026: Google's first page for these is shops, PDFs and old news (checked live, gl=pk). They carry the
  // GroceryGuide section (price per weight, a year ago, city gap). Add an item only after the same check.
  'firewood-price',
  'gur-price',
  'mustard-oil-price',
  'sugar-price',
  'beef-price',
  'mutton-price',
  'daal-mash-price',
  'daal-chana-price',
]
export const INDEXABLE_CITIES: readonly string[] = ['karachi', 'lahore']
export const cityPageIndexable = (slug: string, city: string): boolean => INDEXABLE_CITY_ITEMS.includes(slug) && INDEXABLE_CITIES.includes(citySlug(city))

export const citySlug = (city: string): string =>
  city
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const cityHref = (a: Pick<ApplianceView, 'slug' | 'category'>, city: string) => `/prices/${a.category.slug}/${a.slug}/${citySlug(city)}`

export const hasCityPages = (a: ApplianceView): boolean =>
  a.brand.kind === 'source' && (CITY_PAGE_ITEMS as readonly string[]).includes(a.slug) && a.pricePkr != null && a.cityPrices.length >= 3

/** City rows with a price, cheapest average first */
export const pricedCities = (a: ApplianceView): CityPrice[] => a.cityPrices.filter((c) => c.avg > 0).sort((x, y) => x.avg - y.avg || x.city.localeCompare(y.city))

export const findCity = (a: ApplianceView, slug: string): CityPrice | undefined => pricedCities(a).find((c) => citySlug(c.city) === slug)

export interface CityView {
  row: CityPrice
  national: number
  cheapest: CityPrice
  costliest: CityPrice
  isCheapest: boolean
  isCostliest: boolean
  /** other cities, cheapest first */
  others: CityPrice[]
  /** this city's average against the national average, in percent (rounded) */
  vsNationalPct: number
}

export function cityView(a: ApplianceView, slug: string): CityView | null {
  if (!hasCityPages(a)) return null
  const row = findCity(a, slug)
  if (!row) return null
  const all = pricedCities(a)
  const cheapest = all[0]!
  const costliest = all[all.length - 1]!
  const national = a.pricePkr!
  return {
    row,
    national,
    cheapest,
    costliest,
    isCheapest: cheapest.city === row.city,
    isCostliest: costliest.city === row.city,
    others: all.filter((c) => c.city !== row.city),
    vsNationalPct: Math.round((row.avg / national - 1) * 100),
  }
}

/** "Egg Rate Today in Lahore (November 2026)" */
export const cityTitle = (a: ApplianceView, city: string, when: string): string => `${searchName(a)} Today in ${city} (${when})`

/** Every (item, city) pair that has a page: the sitemap and static params */
export function cityPages(all: ApplianceView[]): { item: ApplianceView; city: string }[] {
  return all.filter(hasCityPages).flatMap((item) => pricedCities(item).map((c) => ({ item, city: c.city })))
}

/**
 * City rate lists (/prices/rate-list/<city>): every PBS grocery item in one city, vegetables and fruit first.
 * People search "vegetable rate list today lahore", "sabzi rate list today karachi", "fruit rate list today rawalpindi"
 * (Google autocomplete gl=pk, 5 Dec 2026). PBS has only 5 vegetables/fruit, so the page carries all ~50 groceries.
 */
export const RATE_LIST_MIN_ITEMS = 10

export const rateListHref = (city: string) => `/prices/rate-list/${citySlug(city)}`

export interface RateListRow {
  item: ApplianceView
  row: CityPrice
  national: number
}

const isPbs = (item: ApplianceView) => item.category.group === 'groceries' && item.brand.kind === 'source' && item.pricePkr != null

export function rateListRows(all: ApplianceView[], slug: string): { city: string; rows: RateListRow[] } | null {
  let city: string | null = null
  const rows: RateListRow[] = []
  for (const item of all) {
    if (!isPbs(item)) continue
    const row = item.cityPrices.find((c) => c.avg > 0 && citySlug(c.city) === slug)
    if (!row) continue
    city ??= row.city
    rows.push({ item, row, national: item.pricePkr! })
  }
  if (!city || rows.length < RATE_LIST_MIN_ITEMS) return null
  const rank = (r: RateListRow) => (r.item.category.slug === 'vegetables-fruits' ? 0 : 1)
  rows.sort((x, y) => rank(x) - rank(y) || x.item.category.name.localeCompare(y.item.category.name) || x.item.name.localeCompare(y.item.name))
  return { city, rows }
}

/** Cities that have a rate list, most priced items first */
export function rateListCities(all: ApplianceView[]): string[] {
  const count = new Map<string, number>()
  for (const item of all) {
    if (!isPbs(item)) continue
    for (const c of item.cityPrices) if (c.avg > 0) count.set(c.city, (count.get(c.city) ?? 0) + 1)
  }
  return [...count.entries()].filter(([, n]) => n >= RATE_LIST_MIN_ITEMS).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c)
}

/** "Sabzi Rate List Lahore (4 Dec 2026): Vegetables, Fruit, Atta"; `when` is the survey date. "Today" only if the data is from today. Tail dropped past ~68 chars */
export const rateListTitle = (city: string, when: string, today = false): string => {
  const head = `Sabzi Rate List${today ? ' Today' : ''} ${city} (${when})`
  const full = `${head}: Vegetables, Fruit, Atta`
  return full.length <= 68 ? full : `${head}: Vegetables, Fruit`
}
