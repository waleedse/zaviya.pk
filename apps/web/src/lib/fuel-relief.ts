/**
 * PM Fuel Relief Scheme (SMS 9771) for /fuel-relief-9771-pakistan. The scheme ran from 13 September to 20 December 2026.
 * Edit this file only. If the government starts a new petrol relief, write it as a new scheme with its own source.
 */
export const RELIEF = {
  shortcode: '9771',
  complaintsCode: '9772',
  perLitre: 100,
  start: '2026-09-13',
  end: '2026-12-20',
  /** Last day a token issued before the end could be used (The Nation, Pakistan Observer and MM News, 20 December) */
  lastDayBikes: '2026-12-27',
  lastDayCars: '2026-12-30',
  asOf: '2026-12-26',
}

export const SOURCES = [
  { label: 'The Nation: scheme ends today, token dates (20 Dec)', url: 'https://www.nation.com.pk/20-Dec-2026/pm-s-fuel-subsidy-scheme-ends-today-rs80b-relief' },
  { label: 'Pakistan Observer: tokens valid until December 30 (20 Dec)', url: 'https://pakobserver.net/pms-fuel-relief-scheme-ends-today-tokens-valid-until-december-30/' },
  { label: 'Express Tribune: IT ministry on the end of the scheme (19 Dec)', url: 'https://tribune.com.pk/story/2646398/pms-fuel-scheme-to-wrap-up-on-dec-20-rs80b-disbursed-in-relief-it-ministry' },
  { label: 'PakWheels: no replacement announced (20 Dec)', url: 'https://www.pakwheels.com/blog/pakistan-petrol-subsidy-ends-december-20-2026/' },
  { label: 'Geo: how the relief worked (13 Sep)', url: 'https://www.geo.tv/latest/681919-explainer-how-can-you-apply-for-rs100-per-litre-petrol-relief' },
  { label: 'ProPakistani: litres and tokens (13 Sep)', url: 'https://propakistani.pk/2026/09/13/how-to-get-discounted-petrol-for-bikes-rickshaws-qingis-and-cars/' },
]

export type TokenState = 'both' | 'cars' | 'none'

/** Which tokens issued before the end can still be used on a day (YYYY-MM-DD, Pakistan) */
export const tokenState = (day: string): TokenState => (day <= RELIEF.lastDayBikes ? 'both' : day <= RELIEF.lastDayCars ? 'cars' : 'none')
