/**
 * The notified rates of every Punjab district, from the daily table of the Food Safety and Consumer Protection Department
 * (/prices/punjab-rate-list). Pure parsing and helpers, unit tested; the fetch lives in punjab-rates-data.ts.
 */
export const PUNJAB_LIST_PATH = '/prices/punjab-rate-list'
export const PUNJAB_CSV_PATH = '/data/punjab-district-prices.csv'
export const PUNJAB_LIST_ADDED = '2026-12-28'
export const PUNJAB_SOURCE_URL = 'https://fscpdpunjab.gop.pk/Commodities/Prices/'
export const PUNJAB_ISSUER = 'Punjab Food Safety and Consumer Protection Department'

/** One column of the table: `head` is the exact header we expect, min/max is what a real price can be */
export const PUNJAB_ITEMS = [
  { key: 'atta', head: 'Atta Bag (20Kg)', name: 'Atta', nameUr: 'آٹا', unit: '20 kg bag', min: 800, max: 8000, group: 'staples' },
  { key: 'milk', head: 'Milk', name: 'Milk', nameUr: 'دودھ', unit: 'litre', min: 80, max: 600, group: 'staples' },
  { key: 'mutton', head: 'Mutton (Kg)', name: 'Mutton', nameUr: 'بکرے کا گوشت', unit: 'kg', min: 800, max: 6000, group: 'staples' },
  { key: 'beef', head: 'Beef (Kg)', name: 'Beef', nameUr: 'گائے کا گوشت', unit: 'kg', min: 400, max: 4000, group: 'staples' },
  { key: 'roti', head: 'Roti', name: 'Roti', nameUr: 'روٹی', unit: 'each', min: 5, max: 80, group: 'staples' },
  { key: 'chickenLive', head: 'Chicken Live (kg)', name: 'Live chicken', nameUr: 'زندہ مرغی', unit: 'kg', min: 100, max: 1500, group: 'fresh' },
  { key: 'chicken', head: 'Chicken Meat (Kg)', name: 'Chicken meat', nameUr: 'مرغی کا گوشت', unit: 'kg', min: 150, max: 2000, group: 'fresh' },
  { key: 'eggs', head: 'Eggs', name: 'Eggs', nameUr: 'انڈے', unit: 'dozen', min: 80, max: 900, group: 'fresh' },
  { key: 'potato', head: 'Potato Fresh (Kg)', name: 'Potato', nameUr: 'آلو', unit: 'kg', min: 8, max: 400, group: 'fresh' },
  { key: 'tomato', head: 'Tomato (Kg)', name: 'Tomato', nameUr: 'ٹماٹر', unit: 'kg', min: 8, max: 900, group: 'fresh' },
  { key: 'onion', head: 'Onion (Kg)', name: 'Onion', nameUr: 'پیاز', unit: 'kg', min: 8, max: 700, group: 'fresh' },
  { key: 'chana', head: 'Gram Pulse Fine(Kg)', name: 'Daal chana', nameUr: 'دال چنا', unit: 'kg', min: 80, max: 1200, group: 'karyana' },
  { key: 'mash', head: 'Mash Washed (Local) (Kg)', name: 'Daal mash', nameUr: 'دال ماش', unit: 'kg', min: 120, max: 1800, group: 'karyana' },
  { key: 'moong', head: 'Moong Washed (Kg)', name: 'Daal moong', nameUr: 'دال مونگ', unit: 'kg', min: 80, max: 1200, group: 'karyana' },
  { key: 'rice', head: 'Rice Basmati New (Kg)', name: 'Basmati rice', nameUr: 'باسمتی چاول', unit: 'kg', min: 80, max: 1200, group: 'karyana' },
  { key: 'sugar', head: 'Sugar(kg)', name: 'Sugar', nameUr: 'چینی', unit: 'kg', min: 60, max: 600, group: 'karyana' },
  { key: 'ghee', head: 'Vegetable Ghee(Kg)', name: 'Ghee', nameUr: 'گھی', unit: 'kg', min: 200, max: 1800, group: 'karyana' },
] as const

export type PunjabItem = (typeof PUNJAB_ITEMS)[number]
export type PunjabKey = PunjabItem['key']
export interface PunjabRow {
  division: string
  district: string
  prices: Partial<Record<PunjabKey, number>>
}
export interface PunjabRates {
  /** The day printed over the table, YYYY-MM-DD */
  date: string
  rows: PunjabRow[]
}

export const PUNJAB_GROUPS = [
  { key: 'staples', title: 'Atta, milk, meat and roti' },
  { key: 'fresh', title: 'Chicken, eggs and vegetables' },
  { key: 'karyana', title: 'Karyana: daal, rice, sugar and ghee' },
] as const

const text = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const cells = (row: string, tag: 'td' | 'th') => [...row.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => text(m[1]!))
const DISTRICT_NAMES: Record<string, string> = { KotAddu: 'Kot Addu', Tunsa: 'Taunsa', 'D.G.Khan': 'Dera Ghazi Khan' }
const tidy = (s: string) => DISTRICT_NAMES[s] ?? s

/** Reads the department's page. Null when anything is not as expected: a wrong price is worse than yesterday's. */
export function parsePunjabRates(html: string): PunjabRates | null {
  const d = /Notified Rates\s+(\d{2})-(\d{2})-(\d{4})/.exec(html)
  if (!d) return null
  const trs = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => m[1]!)
  const head = trs.map((r) => cells(r, 'th')).find((c) => c.includes('District'))
  if (!head || PUNJAB_ITEMS.some((i) => !head.includes(i.head))) return null
  const at = (name: string) => head.indexOf(name)
  const rows = trs.flatMap((r): PunjabRow[] => {
    const c = cells(r, 'td')
    if (c.length !== head.length || !c[at('District')]) return []
    const prices: PunjabRow['prices'] = {}
    for (const i of PUNJAB_ITEMS) {
      const n = Number(c[at(i.head)]!.replace(/,/g, ''))
      // the table prints 0 where a district sent no rate
      if (Number.isFinite(n) && n >= i.min && n <= i.max) prices[i.key] = n
    }
    return [{ division: tidy(c[at('Division')]!), district: tidy(c[at('District')]!), prices }]
  })
  return rows.length >= 30 ? { date: `${d[3]}-${d[2]}-${d[1]}`, rows } : null
}

/**
 * The daily table is saved in `official-rates` (city "punjab", this list name) by the worker job `punjab-rates`, because the
 * department shows one day only. The district and city pages read it back for the change since the last list and the day table.
 */
export const PUNJAB_DAY_LIST = 'notified'

/** What is wrong with a saved table, in words; empty when it can be stored and shown */
export function punjabRowsProblems(rows: unknown): string[] {
  if (!Array.isArray(rows)) return ['no rows']
  if (rows.length < 30) return [`only ${rows.length} districts`]
  const out: string[] = []
  const seen = new Set<string>()
  for (const r of rows as Partial<PunjabRow>[]) {
    if (!r?.district || !r.division || !r.prices) out.push(`${r?.district ?? 'a row'}: incomplete`)
    else if (seen.has(r.district)) out.push(`${r.district}: listed twice`)
    else if (Object.values(r.prices).some((p) => typeof p !== 'number' || !(p > 0))) out.push(`${r.district}: bad price`)
    if (r?.district) seen.add(r.district)
  }
  return out
}

export interface DistrictDay {
  date: string
  prices: PunjabRow['prices']
}

/** One district through the saved tables, newest first, up to `until`; days on which it sent too little are left out */
export function districtDays(tables: PunjabRates[], district: string, until: string, max = 10): DistrictDay[] {
  const byDate = new Map<string, DistrictDay>()
  for (const t of tables) {
    const row = t.date <= until && !byDate.has(t.date) ? punjabRow(t, district) : undefined
    if (punjabLeads(row)) byDate.set(t.date, { date: t.date, prices: row.prices })
  }
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, max)
}

/** What moved between the newest day and the one before it, biggest move first, and what the newest day left out; null with one day only */
export function districtChanges(days: DistrictDay[]): { since: string; moves: { item: PunjabItem; from: number; to: number }[]; missing: PunjabItem[] } | null {
  const [now, before] = days
  if (!now || !before) return null
  const moves = PUNJAB_ITEMS.flatMap((item) => {
    const to = now.prices[item.key]
    const from = before.prices[item.key]
    return to && from && to !== from ? [{ item, from, to }] : []
  })
  return { since: before.date, moves: moves.sort((a, b) => Math.abs(b.to / b.from - 1) - Math.abs(a.to / a.from - 1)), missing: PUNJAB_ITEMS.filter((i) => before.prices[i.key] && !now.prices[i.key]) }
}

export interface PunjabSummary {
  item: PunjabItem
  /** Districts that sent a rate */
  count: number
  median: number
  low: { price: number; districts: string[] }
  high: { price: number; districts: string[] }
}

/** Middle price and the cheapest and dearest districts of each item; items with fewer than 5 districts are left out */
export function punjabSummary({ rows }: Pick<PunjabRates, 'rows'>): PunjabSummary[] {
  return PUNJAB_ITEMS.flatMap((item) => {
    const list = rows.flatMap((r) => (r.prices[item.key] ? [{ d: r.district, p: r.prices[item.key]! }] : [])).sort((a, b) => a.p - b.p)
    if (list.length < 5) return []
    const mid = (list[Math.floor((list.length - 1) / 2)]!.p + list[Math.ceil((list.length - 1) / 2)]!.p) / 2
    const at = (price: number) => ({ price, districts: list.filter((x) => x.p === price).map((x) => x.d) })
    return [{ item, count: list.length, median: Math.round(mid), low: at(list[0]!.p), high: at(list[list.length - 1]!.p) }]
  })
}

/** "Okara", "Okara and Sahiwal" or "Okara and 3 more" */
export const districtsText = (d: string[]): string => (d.length <= 1 ? (d[0] ?? '') : d.length === 2 ? `${d[0]} and ${d[1]}` : `${d[0]} and ${d.length - 1} more`)

export const punjabRow = ({ rows }: Pick<PunjabRates, 'rows'>, district: string): PunjabRow | undefined => rows.find((r) => r.district.toLowerCase() === district.toLowerCase())

const HEAD_KEYS: PunjabKey[] = ['chicken', 'eggs', 'atta', 'tomato', 'onion', 'potato', 'milk']

/** A district row with too few rates does not lead a page */
export const punjabLeads = (row?: PunjabRow | null): row is PunjabRow => !!row && PUNJAB_ITEMS.filter((i) => row.prices[i.key]).length >= 8

/** ["Chicken meat Rs 510 a kg", "Eggs Rs 330 a dozen", ...]: the rates people look for first */
export function districtHeadline(row: PunjabRow, max = 5): string[] {
  return HEAD_KEYS.flatMap((k) => {
    const i = PUNJAB_ITEMS.find((x) => x.key === k)!
    const p = row.prices[k]
    return p ? [`${i.name} Rs ${p.toLocaleString('en-US')} ${i.unit === '20 kg bag' ? 'for 20 kg' : `a ${i.unit}`}`] : []
  }).slice(0, max)
}

/** One table per printed day, oldest first; of two tables of the same day the first one given is kept */
export function punjabDaysOnce(tables: PunjabRates[]): PunjabRates[] {
  const byDate = new Map<string, PunjabRates>()
  for (const t of tables) if (!byDate.has(t.date)) byDate.set(t.date, t)
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/** Open data: one line per day and district, one column per item. A rate the district did not send stays empty. */
export function punjabCsv(tables: PunjabRates[]): string {
  const head = ['date', 'division', 'district', ...PUNJAB_ITEMS.map((i) => `${i.name} (Rs per ${i.unit === 'each' ? 'piece' : i.unit})`)]
  const lines = punjabDaysOnce(tables).flatMap((t) => t.rows.map((r) => [t.date, r.division, r.district, ...PUNJAB_ITEMS.map((i) => r.prices[i.key] ?? '')].join(',')))
  return [head.join(','), ...lines].join('\n') + '\n'
}

/** "Rate List Sialkot (27 Dec 2026): Chicken, Atta, Sabzi"; "Today" only when the list carries today's date */
export const districtListTitle = (city: string, when: string, today = false): string => `Rate List ${city}${today ? ' Today' : ''} (${when}): Chicken, Atta, Sabzi`

/**
 * Districts with their own rate list page although PBS has no survey there (/prices/rate-list/okara). Hand-picked: on 29 Dec
 * 2026 Google's first page for "rate list today <district>" (gl=pk) was small mandi sites, Instagram and Lahore's list, and
 * none had the district's notified shop rates. Rahim Yar Khan and Narowal were added the same day: Google suggests both after
 * "rate list today". Jhang and Sheikhupura were left out because they send no chicken or vegetable rates. Vehari,
 * Toba Tek Singh and Chakwal came on 30 Dec after the same check; Mandi Bahauddin and Layyah send no chicken or vegetable
 * rates. Add a district only after the same check.
 */
export const DISTRICT_PAGES = ['Okara', 'Sahiwal', 'Gujrat', 'Rahim Yar Khan', 'Narowal', 'Vehari', 'Toba Tek Singh', 'Chakwal'] as const
export const DISTRICT_PAGES_ADDED = '2026-12-29'

const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')
export const districtPageHref = (district: string) => `/prices/rate-list/${slugOf(district)}`
export const hasDistrictPage = (district: string): boolean => (DISTRICT_PAGES as readonly string[]).includes(district)

export interface DistrictItem {
  item: PunjabItem
  price: number
  /** Middle price of all districts, null when too few sent one */
  median: number | null
}
export interface DistrictView {
  row: PunjabRow
  date: string
  items: DistrictItem[]
  /** The other districts of the division */
  near: PunjabRow[]
  cheaper: DistrictItem[]
  dearer: DistrictItem[]
}

/** The page of one district. On a day its row is missing or nearly empty, the last saved list stands in, with its own date. */
export function districtView(live: PunjabRates, saved: PunjabRates, slug: string): DistrictView | null {
  const name = DISTRICT_PAGES.find((d) => slugOf(d) === slug)
  if (!name) return null
  const rates = punjabLeads(punjabRow(live, name)) ? live : saved
  const row = punjabRow(rates, name)
  if (!punjabLeads(row)) return null
  const medians = new Map(punjabSummary(rates).map((s) => [s.item.key, s.median]))
  const items = PUNJAB_ITEMS.flatMap((item): DistrictItem[] => (row.prices[item.key] ? [{ item, price: row.prices[item.key]!, median: medians.get(item.key) ?? null }] : []))
  const gap = (i: DistrictItem) => (i.median ? i.price / i.median - 1 : 0)
  return {
    row,
    date: rates.date,
    items,
    near: rates.rows.filter((r) => r.division === row.division && r.district !== row.district && punjabLeads(r)),
    cheaper: items.filter((i) => gap(i) <= -0.05).sort((a, b) => gap(a) - gap(b)),
    dearer: items.filter((i) => gap(i) >= 0.05).sort((a, b) => gap(b) - gap(a)),
  }
}
