import type { SheetRow } from './xlsx'

/**
 * Building material, fertilizer and wage prices of the Pakistan Bureau of Statistics (PBS): cement, fertilizer and wages
 * every week (Appendix-B of the weekly SPI annexure), bricks, bars, sand and crush every month (urban construction items).
 * Pure parsing and helpers, unit tested; the fetch lives in materials-data.ts.
 */
export const MATERIALS_SOURCE_URL = 'https://www.pbs.gov.pk/price-statistics/'
export const MATERIALS_ADDED = '2026-12-28'
export const CONSTRUCTION_PATH = '/prices/construction-material-price-list'
export const CEMENT_PATH = '/prices/cement-price'
export const SARIA_PATH = '/prices/saria-rate'
export const BRICKS_PATH = '/prices/bricks-price'
export const FERTILIZER_PATH = '/prices/urea-dap-price'
export const CONSTRUCTION_CSV = '/data/construction-material-prices-pakistan.csv'
export const MATERIAL_PATHS = [CONSTRUCTION_PATH, CEMENT_PATH, SARIA_PATH, BRICKS_PATH, FERTILIZER_PATH] as const

export type CityPrices = Record<string, number>
export interface WeeklyItem {
  avg: number
  /** National average a week and a year earlier, as PBS prints them */
  weekAgo?: number
  yearAgo?: number
  cities: CityPrices
}
export const FERTILIZERS = [
  { key: 'sona', match: /^Sona Urea/i, name: 'Sona urea', ur: 'سونا یوریا' },
  { key: 'urea', match: /^Other Urea/i, name: 'Other urea (Tara, Sarsabz)', ur: 'دیگر یوریا' },
  { key: 'dap', match: /^DIA? ?Amm?[uo]n/i, name: 'DAP', ur: 'ڈی اے پی' },
  { key: 'can', match: /^Calcium Ammonium/i, name: 'CAN', ur: 'کیلشیم امونیم نائٹریٹ' },
  { key: 'np', match: /^Nitro\.? ?Phosphate/i, name: 'NP (nitrophos)', ur: 'نائٹرو فاس' },
  { key: 'npk', match: /^Nitro\.? ?Phosph\. ?&/i, name: 'NPK', ur: 'این پی کے' },
  { key: 'ssp', match: /^S\.? ?S\.? ?Phosphate/i, name: 'SSP (18%)', ur: 'سنگل سپر فاسفیٹ' },
  { key: 'sop', match: /^Sul(?:ph|f)ate of Potash/i, name: 'SOP (potash)', ur: 'پوٹاش' },
] as const
export type FertilizerKey = (typeof FERTILIZERS)[number]['key']
export const WAGES = [
  { key: 'mason', match: /^Mason/i, name: 'Mason (raj mistri)', ur: 'راج مستری', unit: 'per day', max: 12_000 },
  { key: 'labour', match: /^Labour/i, name: 'Labourer (mazdoor)', ur: 'مزدور', unit: 'per day', max: 8000 },
  { key: 'painter', match: /^Painter/i, name: 'Painter', ur: 'پینٹر', unit: 'per day', max: 12_000 },
  { key: 'plumber', match: /^Plumber/i, name: 'Plumber', ur: 'پلمبر', unit: 'per day', max: 12_000 },
  { key: 'electrician', match: /^Electrician/i, name: 'Electrician', ur: 'الیکٹریشن', unit: 'per point', max: 3000 },
] as const
export type WageKey = (typeof WAGES)[number]['key']

/** Columns of the monthly table: `head` must be in the header, min/max is what a real price can be */
export const MONTHLY_ITEMS = [
  { key: 'cement', head: /^Cement \(local\) \(50 ?kg/i, name: 'Cement', ur: 'سیمنٹ', unit: '50 kg bag', min: 800, max: 5000 },
  { key: 'steel', head: /^Iron bars.*per tonne/i, name: 'Saria', ur: 'سریا', unit: 'tonne', min: 100_000, max: 900_000 },
  { key: 'bricks', head: /^Bricks.*\(1000\)/i, name: 'Bricks, first class', ur: 'اول اینٹ', unit: '1,000', min: 6000, max: 90_000 },
  { key: 'blocks', head: /^Cement Blocks.*\(100\)/i, name: 'Cement blocks 6x8x12', ur: 'بلاک', unit: '100', min: 2000, max: 40_000 },
  { key: 'bajri', head: /^Bajri.*100 CFT/i, name: 'Bajri (crush)', ur: 'بجری', unit: '100 cft', min: 2000, max: 80_000 },
  { key: 'sand', head: /^Sand.*100 CFT/i, name: 'Sand (ret)', ur: 'ریت', unit: '100 cft', min: 1000, max: 60_000 },
] as const
export type MonthlyKey = (typeof MONTHLY_ITEMS)[number]['key']

export interface WeeklyMaterials {
  /** Last day of the PBS week, YYYY-MM-DD */
  date: string
  cement: WeeklyItem
  fertilizer: Partial<Record<FertilizerKey, WeeklyItem>>
  wages: Partial<Record<WageKey, WeeklyItem>>
}
export interface MonthlyMaterials {
  /** YYYY-MM */
  month: string
  rows: { city: string; prices: Partial<Record<MonthlyKey, number>> }[]
}
export interface Materials {
  weekly: WeeklyMaterials
  monthly: MonthlyMaterials
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const CITY_NAMES: Record<string, string> = { 'D. G. Khan': 'Dera Ghazi Khan', 'R. Y. Khan': 'Rahim Yar Khan', 'D. I. Khan': 'Dera Ismail Khan', 'D. M. Jamali': 'Dera Murad Jamali', Mirpukhas: 'Mirpur Khas', Gawadar: 'Gwadar', Mingora: 'Mingora (Swat)' }
const cityName = (s: string) => CITY_NAMES[s.trim()] ?? s.replace(/-\s*/g, '').trim()
const isCity = (s: string) => /^[A-Z][A-Za-z.\s-]{2,20}$/.test(s) && !/^(No|SL|Unit|Description)\b/i.test(s)
const price = (s: string | undefined, min: number, max: number) => {
  const n = Number((s ?? '').replace(/,/g, ''))
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : undefined
}
const letters = (row: SheetRow) => Object.keys(row).sort((a, b) => a.length - b.length || a.localeCompare(b))
const nextCol = (c: string, by: number) => String.fromCharCode(c.charCodeAt(0) + by)

/** Reads Appendix-B. Null when anything is not as expected: a wrong price is worse than last week's. */
export function parseWeekly(rows: SheetRow[]): WeeklyMaterials | null {
  const title = rows.map((r) => r.A ?? '').find((a) => /Retail Prices of Cement/i.test(a)) ?? ''
  /** The items under a header row: columns of the cities, then this week's, last week's and last year's average */
  const block = (start: RegExp, min: number, max: number) => {
    const at = rows.findIndex((r) => start.test(r.A ?? ''))
    const headAt = rows.findIndex((r, i) => i > at && /^No\.?$/i.test(r.A ?? ''))
    if (at < 0 || headAt < 0 || headAt - at > 4) return null
    const head = rows[headAt]!
    const avgCol = letters(head).find((c) => /^Average Price/i.test(head[c]!))
    // the first date only: without it the next one would be last week's
    const d = avgCol && /^Average Price\s*(?:for)?\s*(\d{2})[-.](\d{2})[-.](\d{2,4})/i.exec(head[avgCol]!)
    if (!avgCol || !d) return null
    const cols = letters(head).filter((c) => c < avgCol && isCity(head[c]!))
    const items: { name: string; item: WeeklyItem }[] = []
    for (const r of rows.slice(headAt + 1)) {
      if (!/^\d+$/.test(r.A ?? '') || !r.B) break
      const avg = price(r[avgCol], min, max)
      if (!avg) continue
      const cities: CityPrices = {}
      for (const c of cols) {
        const p = price(r[c], min, max)
        if (p) cities[cityName(head[c]!)] = p
      }
      items.push({ name: r.B, item: { avg, weekAgo: price(r[nextCol(avgCol, 1)], min, max), yearAgo: price(r[nextCol(avgCol, 2)], min, max), cities } })
    }
    return { date: `20${d[3]!.slice(-2)}-${d[2]}-${d[1]}`, items }
  }
  const cement = block(/Retail Prices of Cement/i, 800, 5000)
  const fert = block(/Retail Prices of Fertili[sz]ers/i, 1000, 60_000)
  const wages = block(/Wage Rates/i, 50, 12_000)
  const one = cement?.items.find((i) => /^Cement$/i.test(i.name))?.item
  if (!title || !cement || !one || !fert || Object.keys(one.cities).length < 10 || fert.date !== cement.date) return null
  const pick = <T extends { key: string; match: RegExp }>(defs: readonly T[], items: { name: string; item: WeeklyItem }[] = []) =>
    Object.fromEntries(defs.flatMap((d) => items.filter((i) => d.match.test(i.name)).slice(0, 1).map((i) => [d.key, i.item])))
  const fertilizer = pick(FERTILIZERS, fert.items) as WeeklyMaterials['fertilizer']
  if (!fertilizer.sona || !fertilizer.dap) return null
  return { date: cement.date, cement: one, fertilizer, wages: pick(WAGES, wages?.items) as WeeklyMaterials['wages'] }
}

/** Reads "Urban Inter-City Construction Items Prices". Null when a column is missing or the month cannot be read. */
export function parseMonthly(rows: SheetRow[]): MonthlyMaterials | null {
  const m = rows.slice(0, 5).flatMap((r) => Object.values(r)).map((s) => /^([A-Za-z]+),?\s+(20\d\d)$/.exec(s)).find((x) => x && MONTHS.includes(x[1]!.toLowerCase()))
  const headAt = rows.findIndex((r) => /Urban Cent/i.test(r.A ?? ''))
  if (!m || headAt < 0) return null
  const head = rows[headAt]!
  const cols = MONTHLY_ITEMS.map((i) => ({ i, c: letters(head).find((c) => i.head.test(head[c]!)) }))
  if (cols.some((x) => !x.c)) return null
  const out = rows.slice(headAt + 1).flatMap((r): MonthlyMaterials['rows'] => {
    if (!r.A || !isCity(r.A)) return []
    const prices: Partial<Record<MonthlyKey, number>> = {}
    for (const { i, c } of cols) {
      const p = price(r[c!], i.min, i.max)
      if (p) prices[i.key] = p
    }
    return Object.keys(prices).length >= 3 ? [{ city: cityName(r.A), prices }] : []
  })
  return out.length >= 25 ? { month: `${m[2]}-${String(MONTHS.indexOf(m[1]!.toLowerCase()) + 1).padStart(2, '0')}`, rows: out } : null
}

/** The two files on the PBS price page: the newest weekly annexure and the monthly construction table */
export function materialFiles(html: string): { weekly?: string; monthly?: string } {
  const links = [...html.matchAll(/href="(https:\/\/www\.pbs\.gov\.pk\/wp-content\/uploads\/[^"]+\.xlsx)"/g)].map((m) => m[1]!)
  return { weekly: links.find((l) => /\/Annex[^/]*\.xlsx$/i.test(l)), monthly: links.find((l) => /\/Urba?n-Construction[^/]*\.xlsx$/i.test(l)) }
}

export interface PriceRange {
  count: number
  median: number
  low: { city: string; price: number }
  high: { city: string; price: number }
  /** Cheapest first */
  list: { city: string; price: number }[]
}
export function priceRange(cities: CityPrices): PriceRange | null {
  const list = Object.entries(cities).map(([city, p]) => ({ city, price: p })).sort((a, b) => a.price - b.price || a.city.localeCompare(b.city))
  if (list.length < 5) return null
  const median = Math.round((list[Math.floor((list.length - 1) / 2)]!.price + list[Math.ceil((list.length - 1) / 2)]!.price) / 2)
  return { count: list.length, median, low: list[0]!, high: list[list.length - 1]!, list }
}
export const monthlyCities = (m: MonthlyMaterials, key: MonthlyKey): CityPrices => Object.fromEntries(m.rows.flatMap((r) => (r.prices[key] ? [[r.city, r.prices[key]!]] : [])))

/** "up Rs 26 (0.5%)", "down Rs 4 (0.3%)" or "unchanged" */
export function changeText(now: number, before: number | undefined): string | null {
  if (!before) return null
  const d = now - before
  return d === 0 ? 'unchanged' : `${d > 0 ? 'up' : 'down'} Rs ${Math.abs(d).toLocaleString('en-US')} (${((Math.abs(d) / before) * 100).toFixed(1)}%)`
}

export const FEET_PER_BAR = 40
/** Weight of one 40 ft round steel bar: section area x length x 7,850 kg per cubic metre, the density of steel */
export const barKg = (mm: number) => (Math.PI / 4) * (mm / 1000) ** 2 * FEET_PER_BAR * 0.3048 * 7850
export const BAR_SIZES = [
  { name: '3 sutar (3/8 inch)', mm: 9.525 },
  { name: '4 sutar (1/2 inch)', mm: 12.7 },
  { name: '5 sutar (5/8 inch)', mm: 15.875 },
  { name: '6 sutar (3/4 inch)', mm: 19.05 },
  { name: '8 sutar (1 inch)', mm: 25.4 },
] as const

/** Last real change: the week or the month the figures belong to, never earlier than the day the pages were added */
export function materialsLastmod(m: Materials, kind: 'weekly' | 'monthly'): string {
  const [y, mo] = m.monthly.month.split('-').map(Number)
  const from = kind === 'weekly' ? m.weekly.date : new Date(Date.UTC(y!, mo!, 0)).toISOString().slice(0, 10)
  return `${from > MATERIALS_ADDED ? from : MATERIALS_ADDED}T00:00:00.000Z`
}

export const materialSitemapPages = (m: Materials): { path: string; lastmod: string }[] =>
  MATERIAL_PATHS.map((path) => ({ path, lastmod: materialsLastmod(m, path === SARIA_PATH || path === BRICKS_PATH ? 'monthly' : 'weekly') }))

export function constructionCsv(m: Materials): string {
  const head = ['city', 'month', ...MONTHLY_ITEMS.map((i) => `${i.key}_pkr_per_${i.unit.replace(/,/g, '').replace(/\s+/g, '_')}`)]
  return [head, ...m.monthly.rows.map((r) => [r.city, m.monthly.month, ...MONTHLY_ITEMS.map((i) => r.prices[i.key] ?? '')])].map((r) => r.join(',')).join('\n') + '\n'
}
