import { OFFICE_ROWS } from './passport-offices-data'

/**
 * Passport offices and the counters inside NADRA centres. Everything was read on READ_ON from the passport department's own
 * pages (LINKS). To refresh: read both pages again, regenerate passport-offices-data.ts, then change READ_ON here and
 * CORE_TOOL_LASTMOD in index-scope.ts together. When NADRA or DGIP prints a list of the new centres, add it to the page.
 */
export const PASSPORT_OFFICE_PATH = '/passport-office-nadra'
export const READ_ON = '2026-12-26'

export const LINKS = {
  offices: 'https://dgip.gov.pk/contactus/offices.php',
  rules: 'https://dgip.gov.pk/passport/ordinary-passport.php',
  home: 'https://dgip.gov.pk/home/',
  arabNews: 'https://www.arabnews.pk/pakistan/pakistan-to-offer-all-passport-services-online-from-january-1-3010295',
  independent: 'https://www.dailyindependent.com.pk/2026/12/18/pakistan-launches-digital-passport-services-nationwide-from-january-1-2027-pm-shehbaz/',
}

export interface Office {
  province: string
  inNadra: boolean
  name: string
  address: string
  phone: string
}

export const OFFICES: Office[] = OFFICE_ROWS.map(([province, kind, name, address, phone]) => ({ province, inNadra: kind === 'nadra', name, address, phone }))
export const NADRA_COUNTERS = OFFICES.filter((o) => o.inNadra)

/** Offices with more than the morning shift, Monday to Sunday (table "24/7 Passport Processing Services"). */
export const LONG_HOURS: { name: string; nadra: boolean; allNight: boolean }[] = [
  { name: 'Lahore: NADRA Mega Center, Egerton Road (Shimla Pahari)', nadra: true, allNight: true },
  { name: 'Lahore: NADRA Mega Center, Peco Road', nadra: true, allNight: false },
  { name: 'Lahore: NADRA Mega Center, Sanda Road', nadra: true, allNight: false },
  { name: 'Lahore: Garden Town passport office', nadra: false, allNight: true },
  { name: 'Karachi: NADRA Mega Center, Nazimabad', nadra: true, allNight: true },
  { name: 'Karachi: NADRA Mega Center, Siemens Chowrangi', nadra: true, allNight: true },
  { name: 'Karachi: Awami Markaz passport office', nadra: false, allNight: true },
  { name: 'Islamabad: G-10/4 passport office', nadra: false, allNight: true },
  { name: 'Rawalpindi passport office', nadra: false, allNight: false },
  { name: 'Faisalabad passport office', nadra: false, allNight: false },
  { name: 'Gujranwala passport office', nadra: false, allNight: false },
  { name: 'Multan passport office', nadra: false, allNight: false },
  { name: 'Bahawalpur passport office', nadra: false, allNight: false },
  { name: 'Peshawar passport office', nadra: false, allNight: false },
  { name: 'Hyderabad passport office', nadra: false, allNight: false },
  { name: 'Quetta passport office', nadra: false, allNight: false },
]

/** What the Pak ID app offers, by day (YYYY-MM-DD, Karachi). After 1 January it repeats the announcement and does not claim a check. */
export function pakIdLine(day: string): string {
  return day < '2027-01-01'
    ? 'Renewal and reprint are already on the Pak ID app. All other passport types are due on the app from 1 January 2027.'
    : 'The government announced all passport types on the Pak ID app from 1 January 2027, after renewal and reprint. Open the app to see which types it takes today.'
}

/** Offices whose name, address or province contains every word typed. */
export function findOffices(query: string, list: readonly Office[] = OFFICES): Office[] {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  return list.filter((o) => {
    const hay = `${o.name} ${o.address} ${o.province} ${o.inNadra ? 'nadra' : ''}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}
