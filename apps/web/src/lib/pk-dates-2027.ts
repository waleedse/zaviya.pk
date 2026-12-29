/**
 * 2027 dates people ask for: Shab-e-Meraj, Shab-e-Barat and the public holidays. Edit this file only; the pages and the
 * schools-closed page read it. Nothing here is presented as official unless `status` says so.
 *
 * To do when they happen: 8 Jan 2027 Shaban moon (set SHABAN_START), about 19 Jan the Cabinet Division list (set
 * HOLIDAY_LIST), each Eid moon (set the entry's `status` to 'notified' and correct its dates).
 */
export const DATES_UPDATED = '2026-12-25'
/** The holidays page changed on its own on 29 December: the 1 January answer */
export const HOLIDAYS_UPDATED = '2026-12-29'
/** Banks closed to customers on 1 January 2027 */
export const BANK_HOLIDAY_JAN = { name: 'Circular Letter No. 26 of 29 December', url: 'https://www.sbp.org.pk/circulars/bprd-circular-letter-no-26-of-2026' }
/** The story on what is open on 1 January 2027 */
export const NEW_YEAR_STORY = '/business/1-january-2027-holiday-pakistan-banks-schools-offices'

/** 1 Rajab 1448 in Pakistan: the Central Ruet-e-Hilal Committee announced the moon on 10 December 2026. */
export const RAJAB_START = '2026-12-11'
/** Evening the Committee looks for the Shaban moon: 29 Rajab */
export const SHABAN_MOON_EVENING = '2027-01-08'
/** 1 Shaban 1448, only after the Committee announces it */
export const SHABAN_START: string | null = null

export const SOURCES = {
  rajab: [
    { name: 'Bol News', url: 'https://bolnews.com/pakistan/rajab-moon-sighted-in-pakistan-shab-e-meraj-set-for-january-5' },
    { name: 'Minute Mirror', url: 'https://minutemirror.com.pk/rajab-moon-sighted-in-pakistan-first-day-to-fall-on-december-11-672290/' },
  ],
  holidays2026: { name: 'TechJuice report of the Cabinet Division list for 2026', url: 'https://www.techjuice.pk/pakistans-official-holiday-schedule-for-2026-announced/' },
}

export const addDays = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
export const weekday = (day: string): string => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })
export const longDay = (day: string): string => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const shortDay = (day: string): string => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })

/** An Islamic date begins at sunset, so "the night of 27 Rajab" is the evening before the 27th day. */
export const nightOf = (monthStart: string, islamicDay: number): { evening: string; day: string } => {
  const day = addDays(monthStart, islamicDay - 1)
  return { evening: addDays(day, -1), day }
}

export const shabEMeraj = nightOf(RAJAB_START, 27)

/** Both possible nights until the moon is announced, then one. */
export function shabEBarat(start: string | null = SHABAN_START): { starts: string; evening: string; day: string }[] {
  const starts = start ? [start] : [addDays(SHABAN_MOON_EVENING, 1), addDays(SHABAN_MOON_EVENING, 2)]
  return starts.map((s) => ({ starts: s, ...nightOf(s, 15) }))
}

export interface Holiday {
  name: string
  start: string
  end: string
  kind: 'fixed' | 'moon'
  status: 'expected' | 'notified'
  note?: string
}

/** Set when the Cabinet Division issues the 2027 circular */
export const HOLIDAY_LIST: { date: string; url: string } | null = null

/** Fixed days are the ones on the 2026 list; moon days are calendar estimates that can move by a day. */
export const HOLIDAYS_2027: Holiday[] = [
  { name: 'Kashmir Solidarity Day', start: '2027-02-05', end: '2027-02-05', kind: 'fixed', status: 'expected' },
  { name: 'Eid ul-Fitr', start: '2027-03-10', end: '2027-03-12', kind: 'moon', status: 'expected' },
  { name: 'Pakistan Day', start: '2027-03-23', end: '2027-03-23', kind: 'fixed', status: 'expected' },
  { name: 'Labour Day', start: '2027-05-01', end: '2027-05-01', kind: 'fixed', status: 'expected' },
  { name: 'Eid ul-Azha', start: '2027-05-17', end: '2027-05-19', kind: 'moon', status: 'expected' },
  { name: 'Youm-e-Takbeer', start: '2027-05-28', end: '2027-05-28', kind: 'fixed', status: 'expected' },
  { name: 'Ashura (9 and 10 Muharram)', start: '2027-06-15', end: '2027-06-16', kind: 'moon', status: 'expected' },
  { name: 'Independence Day', start: '2027-08-14', end: '2027-08-14', kind: 'fixed', status: 'expected' },
  { name: 'Eid Milad-un-Nabi (12 Rabi ul-Awwal)', start: '2027-08-15', end: '2027-08-15', kind: 'moon', status: 'expected' },
  { name: 'Iqbal Day', start: '2027-11-09', end: '2027-11-09', kind: 'fixed', status: 'expected' },
  { name: 'Quaid-e-Azam Day and Christmas', start: '2027-12-25', end: '2027-12-25', kind: 'fixed', status: 'expected' },
]

const isWeekend = (day: string): boolean => /^S/.test(weekday(day))

/** Days off in a row around a holiday when Saturday and Sunday are off */
export function breakAround(h: Pick<Holiday, 'start' | 'end'>): { start: string; end: string; days: number } {
  let { start, end } = h
  while (isWeekend(addDays(start, -1))) start = addDays(start, -1)
  while (isWeekend(addDays(end, 1))) end = addDays(end, 1)
  return { start, end, days: Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1 }
}

export const longWeekends = (list: Holiday[] = HOLIDAYS_2027): { h: Holiday; start: string; end: string; days: number }[] =>
  list.map((h) => ({ h, ...breakAround(h) })).filter((x) => x.days >= 3)

/** A fixed national holiday on this day (any year), for "is school closed tomorrow". Moon days need a notified entry. */
const FIXED_BY_DAY: Record<string, string> = Object.fromEntries(HOLIDAYS_2027.filter((h) => h.kind === 'fixed').map((h) => [h.start.slice(5), h.name]))
export function publicHolidayOn(day: string): string | null {
  const moon = HOLIDAYS_2027.find((h) => h.kind === 'moon' && h.status === 'notified' && h.start <= day && day <= h.end)
  return moon?.name ?? FIXED_BY_DAY[day.slice(5)] ?? null
}
