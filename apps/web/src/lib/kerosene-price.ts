/**
 * Kerosene oil prices for /kerosene-oil-price-in-pakistan. Edit this file only, every Friday or Saturday.
 * OGRA issues a weekly notice, in force from Saturday, at ogra.org.pk/kerosene-prices (scanned PDF: read it by eye;
 * from the Mac the site resets connections, zaviya2 can fetch it). Put the new row FIRST: [from, prescribed, freight, max, download id].
 * prescribed + freight = max in every notice; the test checks it, so a misread digit fails.
 */
export const KEROSENE_PATH = '/kerosene-oil-price-in-pakistan'
export const KEROSENE_READ_ON = '2027-01-01'
export const KEROSENE_LIST = 'https://ogra.org.pk/kerosene-prices'
/** Rs per litre inside the prescribed price, the same in all 18 notices. */
export const KEROSENE_LEVY = 20.36

export interface KeroseneRow {
  from: string
  prescribed: number
  freight: number
  /** Maximum ex-depot sale price, Rs a litre. */
  max: number
  url: string
}

const r = (from: string, prescribed: number, freight: number, max: number, id: number): KeroseneRow => ({ from, prescribed, freight, max, url: `https://ogra.org.pk/download/${id}` })

export const KEROSENE: KeroseneRow[] = [
  r('2027-01-02', 210.87, 7.23, 218.1, 19785),
  r('2026-12-26', 221.42, 7.74, 229.16, 19600),
  r('2026-12-19', 221.44, 7.9, 229.34, 19404),
  r('2026-12-12', 233.47, 7.94, 241.41, 19168),
  r('2026-12-05', 251.96, 8.04, 260, 18911),
  r('2026-11-28', 249.58, 8.09, 257.67, 18708),
  r('2026-11-21', 265.01, 8.21, 273.22, 18469),
  r('2026-11-14', 275.23, 8.41, 283.64, 18256),
  r('2026-11-07', 300.05, 8.47, 308.52, 18073),
  r('2026-10-31', 315.26, 8.41, 323.67, 17816),
  r('2026-10-24', 324.05, 6.91, 330.96, 17603),
  r('2026-10-17', 319.84, 6.91, 326.75, 17342),
  r('2026-10-10', 323.18, 6.96, 330.14, 17102),
  r('2026-10-03', 322.48, 7.06, 329.54, 16902),
  r('2026-09-26', 314.81, 7.05, 321.86, 16671),
  r('2026-09-19', 340.48, 6.84, 347.32, 16462),
  r('2026-09-12', 317.64, 6.71, 324.35, 16249),
  r('2026-09-05', 300.3, 6.7, 307, 15980),
]

/** PSO's own list, read on KEROSENE_READ_ON. */
export const LDO = { price: 183.55, from: '2026-12-31', url: 'https://psopk.com/en/fuels/fuel-prices' }

/** The price in force on a day, the one before it, and the next one when OGRA has already announced it. */
export function keroseneOn(day: string, rows: KeroseneRow[] = KEROSENE) {
  const i = Math.max(0, rows.findIndex((x) => x.from <= day))
  const now = rows[i]!
  const weekOver = (Date.parse(day) - Date.parse(now.from)) / 86_400_000 >= 7
  return { now, before: rows[i + 1], next: i > 0 ? rows[i - 1] : undefined, weekOver }
}

export const money = (n: number) => `Rs${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
