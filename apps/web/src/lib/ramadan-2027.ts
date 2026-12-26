/**
 * Ramadan 1448 (2027) sehri and iftar calendar. Times come from lib/prayer-times (Karachi method), the same numbers the
 * namaz pages show. Nothing here is official until RAMADAN_START is set.
 *
 * To do when it happens: 7 Feb 2027 evening (Ruet-e-Hilal announcement): set RAMADAN_START, RAMADAN_UPDATED and the
 * CORE_TOOL_LASTMOD entries together.
 */
import { addDays, nightOf } from './pk-dates-2027'
import { PK_CITIES, prayerTimes, type PkCity } from './prayer-times'

export const RAMADAN_PATH = '/ramadan-calendar-2027-pakistan'
export const RAMADAN_UPDATED = '2026-12-26'
/** Evening the Committee looks for the Ramadan moon */
export const RAMADAN_MOON_EVENING = '2027-02-07'
/** 1 Ramadan 1448, only after the Committee announces it */
export const RAMADAN_START: string | null = null

export const RAMADAN_SOURCE = { name: 'Daily Ausaf, 17 December 2026', url: 'https://dailyausaf.com/en/pakistan/ramadan-2027-first-fast-in-pakistan-expected-on-february-8/' }

/** The announced first fast, or both possible ones. */
export const firstFasts = (start: string | null = RAMADAN_START): string[] => (start ? [start] : [addDays(RAMADAN_MOON_EVENING, 1), addDays(RAMADAN_MOON_EVENING, 2)])

/** Cities people search a 2027 calendar for (Google suggestions in Pakistan, 26 Dec 2026). The others stay live, not indexed. */
export const RAMADAN_INDEXED_CITIES: readonly string[] = ['karachi', 'lahore', 'islamabad', 'faisalabad', 'peshawar', 'quetta', 'sialkot', 'gujranwala']

/** Rawalpindi shares Islamabad's times, so it shares the page. */
export const RAMADAN_CITIES: PkCity[] = PK_CITIES.filter((c) => c.slug !== 'rawalpindi')
export const ramadanCityName = (c: PkCity): string => (c.slug === 'islamabad' ? 'Islamabad and Rawalpindi' : c.en)
export const ramadanCityPath = (slug: string): string => `${RAMADAN_PATH}/${slug === 'rawalpindi' ? 'islamabad' : slug}`
export const ramadanSitemapPaths = (): string[] => [RAMADAN_PATH, ...RAMADAN_INDEXED_CITIES.map(ramadanCityPath)]

const parts = (day: string) => ({ y: Number(day.slice(0, 4)), m: Number(day.slice(5, 7)), d: Number(day.slice(8, 10)) })

export function fastTimes(city: PkCity, day: string): { sehri: number; iftar: number; length: number } {
  const t = prayerTimes(city, parts(day))
  return { sehri: t.fajr, iftar: t.maghrib, length: t.maghrib - t.fajr }
}

export interface FastRow {
  date: string
  /** Number of the fast on this date for each possible first fast; null when the date is outside that month */
  roza: (number | null)[]
  sehri: number
  iftar: number
}

/** Every date that can be a fast, 30 days from each possible start. */
export function fastRows(city: PkCity, start: string | null = RAMADAN_START): FastRow[] {
  const starts = firstFasts(start)
  const out: FastRow[] = []
  for (let day = starts[0]!; day <= addDays(starts[starts.length - 1]!, 29); day = addDays(day, 1)) {
    const roza = starts.map((s) => Math.round((Date.parse(day) - Date.parse(s)) / 86_400_000) + 1).map((n) => (n >= 1 && n <= 30 ? n : null))
    const { sehri, iftar } = fastTimes(city, day)
    out.push({ date: day, roza, sehri, iftar })
  }
  return out
}

/** Eve of the 27th fast: the night most people in Pakistan keep as Shab e Qadr. */
export const night27 = (start: string | null = RAMADAN_START): string[] => firstFasts(start).map((s) => nightOf(s, 27).evening)
/** Eid ul-Fitr after 29 or 30 fasts, for every possible first fast. */
export const eidDays = (start: string | null = RAMADAN_START): string[] => [...new Set(firstFasts(start).flatMap((s) => [addDays(s, 29), addDays(s, 30)]))].sort()
