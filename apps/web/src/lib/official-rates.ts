/**
 * The rate lists a city administration sets itself ("Commissioner Karachi, 21 December 2026"). Pure helpers, unit tested.
 * Why (22 Dec 2026): asked for today's aloo, pyaz and tamatar rate in Karachi, ChatGPT links the page that carries the dated
 * official list. Our city pages had only the weekly PBS survey.
 */
export interface OfficialRateItem {
  /** English name: "Potato (grade 1)" */
  name: string
  /** As printed on the list */
  nameUr?: string
  /** The shop price in rupees; for lists with two grades, grade 1 */
  market: number
  /** Grade 2 (darja doum) shop price, for lists that print both grades in one row (Lahore) */
  second?: number
  /** Bachat bazaar price */
  bachat?: number
  /** Wholesale price */
  mandi?: number
  /** Only when it is not "per kg" */
  unit?: string
}

export const OFFICIAL_LISTS = ['vegetables', 'fruit', 'chicken', 'milk', 'atta', 'beef', 'mutton', 'grocery', 'naan'] as const
export type OfficialList = (typeof OFFICIAL_LISTS)[number]

export const OFFICIAL_LIST_NAMES: Record<OfficialList, string> = {
  vegetables: 'Vegetables',
  fruit: 'Fruit',
  chicken: 'Chicken and eggs',
  milk: 'Milk and curd',
  atta: 'Atta',
  beef: 'Beef',
  mutton: 'Mutton',
  grocery: 'Grocery',
  naan: 'Naan and chapati',
}

export interface OfficialRateList {
  /** City slug: "karachi" */
  city: string
  list: OfficialList
  /** The day printed on the list, YYYY-MM-DD */
  listDate: string
  issuer: string
  sourceUrl: string
  items: OfficialRateItem[]
}

/** What is wrong with a list, in words; empty when it can be shown */
export function officialRateProblems(items: unknown): string[] {
  if (!Array.isArray(items) || !items.length) return ['no items']
  const out: string[] = []
  const seen = new Set<string>()
  for (const [i, raw] of items.entries()) {
    const it = (raw ?? {}) as Partial<OfficialRateItem>
    const label = typeof it.name === 'string' && it.name.trim() ? it.name.trim() : `row ${i + 1}`
    if (label === `row ${i + 1}`) out.push(`${label}: no name`)
    if (seen.has(label.toLowerCase())) out.push(`${label}: listed twice`)
    seen.add(label.toLowerCase())
    const ok = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0 && n < 100_000
    if (!ok(it.market)) out.push(`${label}: market price missing`)
    for (const k of ['bachat', 'mandi', 'second'] as const) if (it[k] != null && !ok(it[k])) out.push(`${label}: bad ${k} price`)
    if (ok(it.market) && ok(it.bachat) && it.bachat > it.market) out.push(`${label}: bachat above market`)
    if (ok(it.market) && ok(it.second) && it.second > it.market) out.push(`${label}: grade 2 above grade 1`)
    if (ok(it.bachat) && ok(it.mandi) && it.mandi > it.bachat) out.push(`${label}: mandi above bachat`)
  }
  return out
}

/**
 * Commissioner Karachi's vegetable and fruit lists follow a fixed margin: bachat = mandi x 1.15 and market = mandi x 1.175, rounded.
 * A row that is off by more than 1 rupee was read wrong from the picture.
 */
export const karachiMarginProblems = (items: OfficialRateItem[]): string[] =>
  items
    .filter((i) => i.mandi && i.bachat && (Math.abs(i.mandi * 1.15 - i.bachat) > 1 || Math.abs(i.mandi * 1.175 - i.market) > 1))
    .map((i) => `${i.name}: ${i.mandi}/${i.bachat}/${i.market}`)

/** Our price item -> the row for it on a city's official list (the eggs are printed on the chicken list) */
const OFFICIAL_ROW: Record<string, { list: OfficialList; re: RegExp }> = {
  'eggs-price': { list: 'chicken', re: /^farm eggs/i },
  'fresh-milk-price': { list: 'milk', re: /milk/i },
  'dahi-price': { list: 'milk', re: /curd|dahi|yog/i },
  'atta-20kg-price': { list: 'atta', re: /^regular atta/i },
  'beef-price': { list: 'beef', re: /^beef( with bone)?$/i },
  'mutton-price': { list: 'mutton', re: /^mutton/i },
}
export function officialRowFor(slug: string, lists: OfficialRateList[]): { list: OfficialRateList; item: OfficialRateItem } | null {
  const want = OFFICIAL_ROW[slug]
  const list = want && lists.find((l) => l.list === want.list)
  const item = list && list.items.find((i) => want.re.test(i.name))
  return list && item ? { list, item } : null
}

/** "Rs 145 per kg for regular atta (No. 2.5)": the unit is always said, the kind of atta too, since the page is about a 20 kg bag */
export function officialPriceText({ list, item }: { list: OfficialRateList; item: OfficialRateItem }): string {
  const what = list.list === 'atta' || / with bone/i.test(item.name) ? ` for ${item.name[0]!.toLowerCase()}${item.name.slice(1)}` : ''
  return `Rs ${item.market.toLocaleString('en-US')} ${item.unit ?? 'per kg'}${what}`
}

/**
 * Lists that stay in force "until further orders" and are printed only a few times a year (naan, meat, milk, grocery).
 * The daily ones (vegetables, fruit, chicken) are out of date after a few weeks.
 */
export const STANDING_LISTS: readonly OfficialList[] = ['milk', 'beef', 'mutton', 'grocery', 'naan']
const STANDING_MAX_AGE_DAYS = 270

/** The newest list of each kind for one city, vegetables first; a daily list older than `maxAgeDays` is left out */
export function newestLists(all: OfficialRateList[], city: string, today: string, maxAgeDays = 45): OfficialRateList[] {
  const best = new Map<OfficialList, OfficialRateList>()
  for (const l of all) {
    if (l.city !== city || l.listDate > today || officialRateProblems(l.items).length) continue
    if ((Date.parse(today) - Date.parse(l.listDate)) / 86_400_000 > (STANDING_LISTS.includes(l.list) ? STANDING_MAX_AGE_DAYS : maxAgeDays)) continue
    const cur = best.get(l.list)
    if (!cur || l.listDate > cur.listDate) best.set(l.list, l)
  }
  return OFFICIAL_LISTS.flatMap((k) => best.get(k) ?? [])
}

/** "Aloo Rs 35, pyaz Rs 82, tamatar Rs 47": the three rates people ask for, by their everyday names */
export function headlineRates(l: OfficialRateList): string[] {
  const pick = (re: RegExp, word: string) => {
    const it = l.items.find((i) => re.test(i.name))
    return it ? [`${word} Rs ${it.market}`] : []
  }
  const named = [...pick(/^potato/i, 'aloo'), ...pick(/^onion/i, 'pyaz'), ...pick(/^tomato/i, 'tamatar')]
  return named.length ? named : l.items.slice(0, 3).map((i) => `${i.name} Rs ${i.market}`)
}

/** "Sabzi Rate List Karachi (21 Dec 2026): Official Commissioner Rates"; "Official" is dropped past ~68 characters */
export function officialRateTitle(city: string, day: { date: string; today: boolean }, issuer: string): string {
  const who = issuer.replace(new RegExp(`\\s*\\b${city}\\b\\s*`, 'i'), ' ').trim()
  const head = `Sabzi Rate List${day.today ? ' Today' : ''} ${city} (${day.date}): `
  const full = `${head}Official ${who} Rates`
  return full.length <= 68 ? full : `${head}${who} Rates`
}

/** Which prices the list prints, for the description */
export const priceKinds = (l: Pick<OfficialRateList, 'items'>): string =>
  l.items.some((i) => i.second) ? 'shop rates for grade 1 and grade 2' : l.items.some((i) => i.bachat) ? 'shop, bachat bazaar and mandi rates' : 'official rates'

/** How to read the list and where to complain, as printed on it */
export const OFFICIAL_LIST_NOTES: Record<string, string> = {
  karachi: 'It has three prices: mandi (wholesale), bachat bazaar and market (shops). Shops must display the list. Overcharging can be reported on the toll-free number 1299 printed on it.',
  lahore: 'It gives the shop price per kg for grade 1 (darja awal) and grade 2 (darja doum). The complaint number printed on it is 0800-02345.',
}
