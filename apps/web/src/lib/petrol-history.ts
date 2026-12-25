import { PSO_FUEL_CHANGES, PSO_READ_ON } from './petrol-history-data'
import { rateFamilyByKey, type SeriesDay } from './rate-history'

/** Every change of the petrol or diesel price since 2016: the PSO archive, then our own record for the days after it was read. */

export const PETROL_CSV_PATH = '/data/petrol-price-history-pakistan.csv'

export interface FuelChange {
  date: string
  petrol: number
  diesel: number
  source: 'pso' | 'zaviya'
}

export interface FuelDay {
  date: string
  headline: number | null
}

/** Price in force on a Pakistan day according to the PSO archive; null outside the period it covers. */
export function psoPriceOn(date: string): { petrol: number; diesel: number } | null {
  if (date > PSO_READ_ON || date < PSO_FUEL_CHANGES[0]![0]) return null
  let hit = PSO_FUEL_CHANGES[0]!
  for (const row of PSO_FUEL_CHANGES) {
    if (row[0] > date) break
    hit = row
  }
  return { petrol: hit[1], diesel: hit[2] }
}

const psoValue = (date: string, series: string): number | null => {
  const p = psoPriceOn(date)
  if (!p) return null
  return series === 'petrol_super' ? p.petrol : series === 'hsd' ? p.diesel : null
}

/** Our record took some notices a day early or missed one (about 20 days, Oct to Dec 2026): the state company's figure wins. */
export function psoDayHeadline<T extends FuelDay>(day: T, series: string): T {
  const v = psoValue(day.date, series)
  return v === null ? day : { ...day, headline: v }
}

/** Same for a day page: petrol and diesel from the archive, other fuels as recorded. A day without any record stays empty. */
export function psoDayRows(date: string, rows: SeriesDay[]): SeriesDay[] {
  if (!rows.length || !psoPriceOn(date)) return rows
  return rateFamilyByKey('petrol').series.flatMap((s) => {
    const own = rows.find((r) => r.series === s.series)
    const v = psoValue(date, s.series)
    if (v === null) return own ? [own] : []
    const base = own ?? { ...rows[0]!, series: s.series, label: s.label, suffix: s.suffix }
    return [{ ...base, open: v, close: v, low: v, high: v, source: 'Pakistan State Oil price archive' }]
  })
}

/** Oldest first. A later day of our record becomes a row only when one of the two prices moved. */
export function fuelChanges(petrolDays: FuelDay[] = [], dieselDays: FuelDay[] = []): FuelChange[] {
  const out: FuelChange[] = PSO_FUEL_CHANGES.map(([date, petrol, diesel]) => ({ date, petrol, diesel, source: 'pso' }))
  const petrol = new Map(petrolDays.map((d) => [d.date, d.headline]))
  const diesel = new Map(dieselDays.map((d) => [d.date, d.headline]))
  const later = [...new Set([...petrol.keys(), ...diesel.keys()])].filter((d) => d > PSO_READ_ON).sort()
  for (const date of later) {
    const last = out[out.length - 1]!
    const p = petrol.get(date) ?? last.petrol
    const h = diesel.get(date) ?? last.diesel
    if (p !== last.petrol || h !== last.diesel) out.push({ date, petrol: p, diesel: h, source: 'zaviya' })
  }
  return out
}

export interface FuelYear {
  year: string
  /** Price in force when the year began */
  start: number
  end: number
  low: number
  lowDate: string
  high: number
  highDate: string
  /** Times the petrol price moved */
  moves: number
  rows: FuelChange[]
}

/** Petrol by calendar year, newest first. */
export function fuelYears(changes: FuelChange[]): FuelYear[] {
  const years = [...new Set(changes.map((c) => c.date.slice(0, 4)))]
  return years
    .map((year) => {
      const rows = changes.filter((c) => c.date.startsWith(year))
      const before = changes.filter((c) => c.date < `${year}-01-01`).pop()
      const start = rows[0]!.date === `${year}-01-01` || !before ? rows[0]!.petrol : before.petrol
      let low = { v: start, d: `${year}-01-01` }
      let high = { ...low }
      let moves = 0
      let prev = before?.petrol
      for (const r of rows) {
        if (prev !== undefined && r.petrol !== prev) moves++
        prev = r.petrol
        if (r.petrol < low.v) low = { v: r.petrol, d: r.date }
        if (r.petrol > high.v) high = { v: r.petrol, d: r.date }
      }
      return { year, start, end: rows[rows.length - 1]!.petrol, low: low.v, lowDate: low.d, high: high.v, highDate: high.d, moves, rows }
    })
    .reverse()
}

const round = (n: number) => Math.round(n * 100) / 100

export function fuelCsv(changes: FuelChange[]): string {
  const lines = changes.map((c, i) => {
    const p = changes[i - 1]
    return [
      c.date,
      c.petrol.toFixed(2),
      c.diesel.toFixed(2),
      p ? round(c.petrol - p.petrol).toFixed(2) : '',
      p ? round(c.diesel - p.diesel).toFixed(2) : '',
      c.source === 'pso' ? 'PSO price archive' : 'Zaviya record of the notified price',
    ].join(',')
  })
  return ['effective_date,petrol_rs_per_litre,diesel_rs_per_litre,petrol_change,diesel_change,source', ...lines].join('\n') + '\n'
}
