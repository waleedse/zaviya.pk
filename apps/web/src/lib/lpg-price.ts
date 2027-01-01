/**
 * LPG prices for /lpg-price-today-pakistan. Edit this file only.
 * HISTORY = OGRA's monthly notices, read from the scanned PDFs on ogra.org.pk/lpg-notified-prices (25 Dec 2026).
 * Every row satisfies OGRA's own formula, (producer price + levy 4,669) x 1.18 + margins 35,000 x 1.18, checked in lpgPrice.int.spec.ts.
 * From December 2026 OGRA notifies the producer price only: a new month goes in PRODUCER, never in HISTORY.
 */
export const LPG_PATH = '/lpg-price-today-pakistan'
export const LPG_CSV_PATH = '/data/lpg-price-history-pakistan.csv'
export const LPG_UPDATED = '2027-01-02'
export const CYLINDER_KG = 11.8

export const OGRA_LIST_URL = 'https://www.ogra.org.pk/lpg-notified-prices'
export const PSO_URL = 'https://www.psopk.com/en/fuels/fuel-prices'
export const ograNoticeUrl = (id: number) => `https://www.ogra.org.pk/download/${id}`

/** The state fuel company's own rate. PSO shows no start date beside it, so the page says when we read it. */
export const PSO_LPG = { perKg: 478.51, readOn: '2027-01-02' }

/** PSO rates by city as reported by UrduPoint for 10 December 2026. */
export const PSO_CITIES = {
  asOf: '2026-12-10',
  source: 'UrduPoint',
  url: 'https://www.urdupoint.com/business/lpg-price-in-pakistan.html',
  rows: [
    { city: 'Karachi', perKg: 478.51 },
    { city: 'Lahore', perKg: 506.72 },
    { city: 'Rawalpindi and Islamabad', perKg: 509.86 },
  ],
}

/** OGRA producer price notices since the December 2026 change, newest first. Rs per tonne, before levy, duties and taxes. */
export const PRODUCER: { month: string; perTonne: number; noticeId: number }[] = [
  { month: '2027-01', perTonne: 201_746.23, noticeId: 19804 },
  { month: '2026-12', perTonne: 211_964.15, noticeId: 19199 },
]

/** Sui Northern sells cylinders too. It asked Rs546 a kg on 5 December and Rs470 by 17 December 2026; refill only, without deposit and regulator. */
export const SNGPL_LPG = { perKg: 470, deposit: 10_500, asOf: '2026-12-17', url: 'https://en.dailypakistan.com.pk/17-Dec-2026/sngpl-lpg-cylinder-price-full-cost-breakdown-revealed-full-details-here' }

export interface LpgMonth {
  month: string
  /** Producer price, Rs per tonne, before levy and GST */
  producer: number
  /** Maximum consumer price, Rs per tonne */
  consumer: number
  /** Maximum consumer price, Rs per 11.8 kg cylinder, as printed */
  cylinder: number
  noticeId: number
}

const ROWS: [string, number, number, number, number][] = [
  ['2023-09', 163827.89, 240126.33, 2833.49, 9601],
  ['2023-10', 181506.16, 260986.69, 3079.64, 9672],
  ['2023-11', 173069.32, 251031.22, 2962.17, 9772],
  ['2023-12', 176314.47, 254860.49, 3007.35, 9840],
  ['2024-01', 177644.2, 256429.58, 3025.87, 9931],
  ['2024-02', 178632.46, 257595.72, 3039.63, 10085],
  ['2024-03', 177949.78, 256790.16, 3030.12, 10270],
  ['2024-04', 172484.88, 250341.58, 2954.03, 10391],
  ['2024-05', 162417.56, 238462.14, 2813.85, 10492],
  ['2024-06', 159140.76, 234595.52, 2768.23, 10597],
  ['2024-07', 159243.94, 234717.27, 2769.66, 10705],
  ['2024-08', 161175.33, 236996.31, 2796.56, 10901],
  ['2024-09', 167103.69, 243991.77, 2879.1, 11098],
  ['2024-10', 173300.31, 251303.79, 2965.38, 11190],
  ['2024-11', 175748.33, 254192.45, 2999.47, 11281],
  ['2024-12', 175843.38, 254304.61, 3000.79, 11398],
  ['2025-01', 172436.45, 250284.43, 2953.36, 11566],
  ['2025-02', 175561.97, 253972.54, 2996.88, 11637],
  ['2025-03', 170350.62, 247823.15, 2924.31, 11797],
  ['2025-04', 170809.93, 248365.14, 2930.71, 11904],
  ['2025-05', 168095.25, 245161.82, 2892.91, 12046],
  ['2025-06', 164173.79, 240534.49, 2838.31, 12153],
  ['2025-07', 157875.08, 233102.01, 2750.6, 12240],
  ['2025-08', 142847.32, 215369.26, 2541.36, 12326],
  ['2025-09', 141850.0, 214192.42, 2527.47, 12585],
  ['2025-10', 136166.29, 207485.64, 2448.33, 12609],
  ['2025-11', 131178.82, 201600.43, 2378.89, 12764],
  ['2025-12', 137442.36, 208991.4, 2466.1, 12986],
  ['2026-01', 146498.38, 219677.51, 2592.19, 13078],
  ['2026-02', 151899.53, 226050.87, 2667.4, 13192],
  ['2026-03', 151718.28, 225836.99, 2664.88, 13400],
  ['2026-04', 218057.72, 304117.53, 3588.59, 13656],
  ['2026-05', 217792.59, 303804.68, 3584.9, 13971],
  ['2026-06', 221995.31, 308763.89, 3643.41, 14157],
  ['2026-07', 164935.1, 241432.84, 2848.91, 14400],
  ['2026-08', 175852.48, 254315.35, 3000.92, 14971],
  ['2026-09', 179527.2, 258651.52, 3052.09, 15793],
  ['2026-10', 197061.08, 279341.49, 3296.23, 16809],
  ['2026-11', 209547.5, 294075.47, 3470.09, 17819],
]

export const HISTORY: readonly LpgMonth[] = ROWS.map(([month, producer, consumer, cylinder, noticeId]) => ({ month, producer, consumer, cylinder, noticeId }))

export const perKg = (m: LpgMonth) => Math.round(m.consumer / 10) / 100
export const cylinderCost = (rate: number, kg = CYLINDER_KG) => Math.round(rate * kg)

export const monthLabel = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export function lpgCsv(): string {
  const rows = HISTORY.map((m, i) => {
    const p = HISTORY[i - 1]
    return [`${m.month}-01`, perKg(m).toFixed(2), m.cylinder.toFixed(2), p ? (perKg(m) - perKg(p)).toFixed(2) : '', m.producer.toFixed(2), ograNoticeUrl(m.noticeId)].join(',')
  })
  return ['effective_date,max_consumer_rs_per_kg,max_consumer_rs_per_11_8kg_cylinder,change_rs_per_kg,producer_rs_per_tonne,ogra_notice', ...rows].join('\n') + '\n'
}
