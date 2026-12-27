import type { OfficialRateList } from './official-rates'
import type { PunjabRow } from './punjab-rates'

/**
 * Official roti and naan prices (/prices/roti-naan-price). Every row was read from the printed notice on the city
 * administration's own site on 28 Dec 2026. A newer list in the official-rates collection replaces the row here.
 */
export const ROTI_NAAN_PATH = '/prices/roti-naan-price'
/** The day the facts on the page last changed. Not the day it was rendered. */
export const ROTI_NAAN_UPDATED = '2026-12-28'

export const KARACHI_LISTS_URL = 'https://commissionerkarachi.gos.pk/price-list'
export const LAHORE_LISTS_URL = 'https://lahore.punjab.gov.pk/commodities-rate-list'

export interface BreadRate {
  name: string
  nameUr: string
  price: number
  /** Printed weight; a range is [from, to] */
  grams: [number, number]
}
export interface BreadList {
  city: 'Lahore' | 'Karachi'
  issuer: string
  /** The day printed on the notice */
  date: string
  ref?: string
  sourceUrl: string
  rates: BreadRate[]
}

export const BREAD_LISTS: BreadList[] = [
  {
    city: 'Lahore',
    issuer: 'Deputy Commissioner Lahore',
    date: '2026-08-03',
    sourceUrl: LAHORE_LISTS_URL,
    rates: [{ name: 'Tandoori roti', nameUr: 'تندوری روٹی', price: 14, grams: [100, 100] }],
  },
  {
    city: 'Karachi',
    issuer: 'Commissioner Karachi',
    date: '2026-10-09',
    ref: 'CK/AC(HQ)/837/2026',
    sourceUrl: KARACHI_LISTS_URL,
    rates: [
      { name: 'Chapati', nameUr: 'چپاتی', price: 16, grams: [100, 100] },
      { name: 'Tandoori naan', nameUr: 'تندوری نان', price: 21, grams: [120, 120] },
      { name: 'Tandoori naan', nameUr: 'تندوری نان', price: 25, grams: [140, 150] },
      { name: 'Tandoori naan', nameUr: 'تندوری نان', price: 30, grams: [180, 180] },
    ],
  },
]

/** Lahore's roti (100 g) on each list its site keeps, newest first. The list of 28 August 2024 has no roti row. */
export const LAHORE_ROTI_HISTORY = [
  { date: '2026-08-03', price: 14 },
  { date: '2026-02-11', price: 14 },
  { date: '2025-10-21', price: 14 },
  { date: '2025-01-24', price: 14 },
]

/** What tandoors charge, from a dated report; not an official price */
export const LAHORE_TANDOOR = {
  roti: 20,
  naan: 35,
  naanBefore: 30,
  date: '2026-10-29',
  source: 'The Express Tribune',
  url: 'https://tribune.com.pk/story/2637525/bakers-extort-cost-hike-from-consumers',
}

/** Rawalpindi: we have the newspaper report only, not the notice itself */
export const RAWALPINDI = { date: '2026-07-28', source: 'Dawn', url: 'https://www.dawn.com/news/2018828' }

export const gramsText = ([a, b]: [number, number]): string => (a === b ? `${a} g` : `${a} to ${b} g`)

/** Rupees per 100 g, one decimal; a weight range gives a price range, dearer end last */
export function per100g({ price, grams: [a, b] }: Pick<BreadRate, 'price' | 'grams'>): string {
  const one = (g: number) => String(Math.round((price / g) * 1000) / 10)
  return a === b ? `Rs ${one(a)}` : `Rs ${one(b)} to ${one(a)}`
}

/** "each, 100 g" or "each, 140 to 150 g" as the collection stores the unit */
export function parseGrams(unit?: string): [number, number] | null {
  const m = /(\d+)(?:\s*(?:to|-)\s*(\d+))?\s*g\b/i.exec(unit ?? '')
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null
}

/** The list for a city: ours, or the newer one entered in the official-rates collection */
export function currentBreadList(city: BreadList['city'], lists: OfficialRateList[]): BreadList {
  const own = BREAD_LISTS.find((l) => l.city === city)!
  const db = lists.find((l) => l.list === 'naan' && l.city === city.toLowerCase())
  if (!db || db.listDate <= own.date) return own
  const rates = db.items.flatMap((i): BreadRate[] => {
    const grams = parseGrams(i.unit)
    return grams ? [{ name: i.name.replace(/\s*\(.*\)$/, ''), nameUr: i.nameUr ?? '', price: i.market, grams }] : []
  })
  return rates.length ? { city, issuer: db.issuer, date: db.listDate, sourceUrl: db.sourceUrl, rates } : own
}

/** The roti price most Punjab districts have, and the districts with another one, dearest first */
export function rotiByDistrict(rows: PunjabRow[]) {
  const listed = rows.flatMap((r) => (r.prices.roti ? [{ district: r.district, price: r.prices.roti }] : []))
  const count = new Map<number, number>()
  for (const r of listed) count.set(r.price, (count.get(r.price) ?? 0) + 1)
  const [usual, usualCount] = [...count].sort((a, b) => b[1] - a[1])[0] ?? [0, 0]
  return { usual, usualCount, total: listed.length, other: listed.filter((r) => r.price !== usual).sort((a, b) => b.price - a.price || a.district.localeCompare(b.district)) }
}
