/**
 * Late filing of the income tax return: the surcharge to get on the Active Taxpayers List and the penalty (/late-filer-fee-pakistan).
 * Amounts are from the Income Tax Ordinance 2001 as amended to 30 June 2026 (sections 118, 182 and 182A) and SRO 2097(I)/2026.
 * Edit this file only. The next Finance Act (June 2027) or a new FBR circular can change every number here.
 */
export const LATE_FILER_PATH = '/late-filer-fee-pakistan'
export const LATE_READ_ON = '2026-12-27'

/** Last date for Tax Year 2026. Companies: tax year ending 1 January to 30 June (section 118(2)(a)). */
export const DUE = { person: '2026-10-31', company: '2026-12-31' } as const

export const SURCHARGE = [
  { who: 'Individual', now: 25_000, before: 1_000 },
  { who: 'Association of persons (AOP)', now: 50_000, before: 10_000 },
  { who: 'Company', now: 100_000, before: 20_000 },
] as const

/** Section 182, entry 1: the penalty falls by this share when the return comes in by the date. Months count from 31 October 2026. */
export const REDUCTIONS = [
  { until: '2026-11-30', off: 75 },
  { until: '2026-12-31', off: 50 },
  { until: '2027-01-31', off: 25 },
] as const

export const LINKS = {
  ordinance: 'https://download1.fbr.gov.pk/Docs/2026724177725705IncomeTaxOrdinanace2001.pdf',
  sro: 'https://download1.fbr.gov.pk/SROs/202611101511326308SRO2097of2026.pdf',
  atlPage: 'https://www.fbr.gov.pk/categ/active-taxpayer-list-income-tax/51147/30859/71168',
  dueDates: 'https://www.fbr.gov.pk/categ/income-tax-due-dates/51147/40846/81148',
  irisMenu: 'https://qanoonmarkaz.com/law-points/fbr-launches-atl-u-form-on-iris-save-rs-25000-surcharge-and-join-the-active-taxpayer-list/',
  formMissing: 'https://propakistani.pk/2026/12/01/fbr-yet-to-upload-atl-u-form-late-filers-still-paying-rs-25000-fine/',
  iris: 'https://iris.fbr.gov.pk/',
} as const

const DAY = 86_400_000
const at = (d: string) => Date.parse(`${d}T00:00:00Z`)

/** Days of default for a person or AOP who files on a day (YYYY-MM-DD). 0 when it is on time. */
export const daysLate = (filed: string): number => Math.max(0, Math.round((at(filed) - at(DUE.person)) / DAY))

/** Percent taken off the penalty for a return filed on this day; 0 after the third month. */
export const reductionOn = (filed: string): number => (daysLate(filed) === 0 ? 0 : (REDUCTIONS.find((r) => filed <= r.until)?.off ?? 0))

/** The next date after which the penalty gets bigger; undefined once the reductions are over. */
export const nextReduction = (day: string) => REDUCTIONS.find((r) => day <= r.until)

export interface PenaltyInput {
  /** Day of filing, YYYY-MM-DD */
  filed: string
  /** Tax payable for the year in rupees (the law takes the higher of this year and the last year filed) */
  tax: number
  /** Individual with 75% or more of the income from salary */
  salaried: boolean
}

/**
 * Section 182, entry 1: the higher of 0.1% of the tax and Rs 1,000 for each day, not under Rs 10,000 (salaried) or Rs 50,000 (others),
 * never over 200% of the tax, then the reduction. The law does not say in which order the minimum and the reduction apply: an estimate.
 */
export function latePenalty({ filed, tax, salaried }: PenaltyInput) {
  const days = daysLate(filed)
  if (days === 0) return { days, off: 0, full: 0, due: 0 }
  const t = Math.max(0, Number.isFinite(tax) ? tax : 0)
  const raw = Math.max(days * 1_000, days * t * 0.001, salaried ? 10_000 : 50_000)
  const full = Math.round(Math.min(raw, 2 * t))
  const off = reductionOn(filed)
  return { days, off, full, due: Math.round((full * (100 - off)) / 100) }
}
