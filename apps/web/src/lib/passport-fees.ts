/**
 * E-passport fee chart (ZAV-195). Edit this file only; the page and the sitemap read it.
 * Read on 26 Dec 2026 from the e-passport chart on DGIP's own page (DELIVERY.dgipUrl); the same amounts were reported on
 * 15 Oct 2026. That chart has no fast-track fee, so the Rs22,000 figure circulating elsewhere is not shown.
 */
export interface PassportFee {
  years: 5 | 10
  pages: 36 | 72
  normal: number
  urgent: number
}

export const FEES: PassportFee[] = [
  { years: 5, pages: 36, normal: 9000, urgent: 15000 },
  { years: 5, pages: 72, normal: 16500, urgent: 27000 },
  { years: 10, pages: 36, normal: 13500, urgent: 22500 },
  { years: 10, pages: 72, normal: 24750, urgent: 40500 },
]

export const PASSPORT = {
  asOf: '2026-12-26',
  officialSite: 'https://www.dgip.gov.pk/',
}

/**
 * Delivery time (checked 26 Dec 2026). DGIP's ordinary-passport page table (modified 2 Dec 2026): Urgent 5 working days,
 * Normal 14 working days; courier time to remote areas/missions not included. Normal was cut from 21 to 14 days by the
 * Interior Minister on 30 Apr 2026 (Dawn). The same DGIP page's older guideline text says 4/10 days; we show the table.
 */
export const DELIVERY = {
  urgentDays: 5,
  normalDays: 14,
  checked: '2026-12-26',
  dgipUrl: 'https://dgip.gov.pk/passport/ordinary-passport.php',
  dawnUrl: 'https://www.dawn.com/news/1996397',
}

export const SOURCES = [
  { label: 'DGIP: ordinary passport, fee chart and delivery time (checked 26 Dec 2026)', url: DELIVERY.dgipUrl },
  { label: 'Dawn, 30 Apr 2026: normal passport delivery cut from 21 to 14 days', url: DELIVERY.dawnUrl },
  { label: 'DGIP (official site)', url: PASSPORT.officialSite },
  { label: 'ProPakistani: Govt announces e-passport fees', url: 'https://propakistani.pk/2026/10/15/govt-announces-e-passport-fees-in-pakistan/' },
  { label: 'ARY News: new fee structure for 2026', url: 'https://arynews.tv/e-passport-pakistan-announces-new-fee-structure-for-2026' },
]

export function findFee(years: number, pages: number): PassportFee | undefined {
  return FEES.find((f) => f.years === years && f.pages === pages)
}

export const rs = (n: number) => `Rs${n.toLocaleString('en-US')}`
