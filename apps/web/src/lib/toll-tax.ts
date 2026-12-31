/**
 * Toll rates for /motorway-toll-tax-pakistan. Edit this file only.
 * Read by eye on 31 Dec 2026 from the two notices the National Highway Authority lists on nha.gov.pk/documents/topic/76.
 * M-2 has its own notice (concession, valid 5 July 2026 to 23 April 2027): replace its row when the next notice is out.
 */
export const TOLL_PATH = '/motorway-toll-tax-pakistan'
export const TOLL_READ_ON = '2026-12-31'
export const M2_UNTIL = '2027-04-23'
export const MTAG_STORY = '/tech-telecom/m-tag-recharge-easypaisa-jazzcash-restored'

export const TOLL_SOURCES = {
  list: { name: 'NHA toll rates page', url: 'https://nha.gov.pk/documents/topic/76' },
  all: { name: 'NHA notification of 6 July 2026', url: 'https://nha.gov.pk/uploads/topics/17836851086836.pdf' },
  m2: { name: 'NHA notice for M-2', url: 'https://nha.gov.pk/uploads/topics/17830729131595.pdf' },
}

export const VEHICLES = [
  { id: 'car', label: 'Car, jeep or taxi' },
  { id: 'wagon', label: 'Wagon, up to 12 seats' },
  { id: 'coaster', label: 'Coaster or mini bus, 13 to 24 seats' },
  { id: 'bus', label: 'Bus' },
  { id: 'truck', label: 'Truck, 2 or 3 axles' },
  { id: 'trailer', label: 'Articulated truck' },
] as const
export type Vehicle = (typeof VEHICLES)[number]['id']

export interface TollRoad {
  code: string
  name: string
  from: string
  /** Rs, full length, one way. NHA prints no coaster rate for the highway rows. */
  rates: Partial<Record<Vehicle, number>>
}

const row = (code: string, name: string, r: number[], from = '2026-07-10'): TollRoad => ({ code, name, from, rates: Object.fromEntries(VEHICLES.map((v, i) => [v.id, r[i]!])) })
const plaza = (code: string, name: string, [car, wagon, bus, truck, trailer]: [number, number, number, number, number]): TollRoad => ({ code, name, from: '2026-07-10', rates: { car, wagon, bus, truck, trailer } })

export const MOTORWAYS: TollRoad[] = [
  row('M-2', 'Lahore to Islamabad', [1430, 2390, 3350, 4770, 6210, 7980], '2026-07-05'),
  row('M-1', 'Islamabad to Peshawar', [700, 1100, 1450, 2100, 2700, 3350]),
  row('M-3', 'Lahore to Abdul Hakeem', [1000, 1500, 2200, 3150, 4050, 5000]),
  row('M-4', 'Pindi Bhattian to Faisalabad to Multan', [1350, 1950, 2900, 4050, 5300, 6500]),
  row('M-5', 'Multan to Sukkur', [1500, 2200, 3250, 4600, 5950, 7250]),
  row('M-14', 'Hakla (Islamabad) to D.I. Khan', [800, 1400, 1850, 2800, 3550, 4250]),
  row('E-35', 'Hassanabdal to Havelian to Mansehra', [400, 550, 750, 1150, 1450, 1750]),
]

export const HIGHWAYS: TollRoad[] = [
  plaza('National highways', 'each toll plaza, for example on GT Road (N-5)', [100, 200, 300, 400, 700]),
  plaza('Kohat Tunnel', 'N-55', [250, 650, 750, 750, 1150]),
  plaza('Islamabad to Murree', 'dual carriageway, E-75', [300, 300, 450, 500, 1000]),
]

export const ROADS = [...MOTORWAYS, ...HIGHWAYS]

/** Rs per km on M-2, printed in the same notice as the full toll. */
export const M2_PER_KM: Record<Vehicle, number> = { car: 3.98, wagon: 6.68, coaster: 9.34, bus: 13.32, truck: 17.33, trailer: 22.29 }

export const rate = (code: string, v: Vehicle) => ROADS.find((r) => r.code === code)?.rates[v]

/** One way toll, both ways when `both`, times trips; null where NHA prints no rate for that vehicle. */
export function tollFor(code: string, v: Vehicle, both: boolean, trips = 1): number | null {
  const one = rate(code, v)
  return one == null ? null : one * (both ? 2 : 1) * Math.max(1, Math.round(trips) || 1)
}
