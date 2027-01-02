/**
 * Traffic fines in Punjab for /traffic-challan-fine-list-punjab. Edit this file only.
 * Amounts: Twelfth Schedule as replaced by section 19 of the Provincial Motor Vehicles (Second Amendment) Act 2026 (Act XXVI of 2026),
 * Punjab Gazette of 7 May 2026, pages 5852 and 5853, read by eye from the scanned PDF.
 * OLD holds the earlier list (Ordinance VIII of 2025, repealed by section 20), which the traffic police sites still showed on PB_READ_ON.
 * When the police pages change or a new Act comes, read again and set PB_READ_ON.
 */
export const PB_CHALLAN_PATH = '/traffic-challan-fine-list-punjab'
export const PB_READ_ON = '2027-01-02'
export const PB_IN_FORCE = '2026-05-07'

export const PB_SOURCES = {
  act: 'https://punjablaws.punjab.gov.pk/uploads/articles/provincial-motor-vehicles-second-amnd-act-2026-pdf.pdf',
  police: 'https://trafficpolice.punjab.gov.pk/offences_penalties',
  lahore: 'https://ctplahore.gop.pk/offenses-penalties',
  faq: 'https://ctplahore.gop.pk/faqs',
  check: 'https://echallan.psca.gop.pk/',
  nation: 'https://www.nation.com.pk/07-May-2026/punjab-reduces-traffic-fines-ends-jail-terms-new-motor-vehicles-amendment-law',
}

export const PB_VEHICLES = ['Motorcycle', 'Rickshaw', 'Car up to 2000cc', 'Car above 2000cc', 'Taxi or delivery van', 'Wagon or pickup', 'Bus or truck'] as const

/** label, fines in the order of PB_VEHICLES (null = a dash in the schedule), points */
export type PbRow = readonly [string, readonly (number | null)[], number]

export const PB_GROUPS: readonly { title: string; rows: readonly PbRow[] }[] = [
  {
    title: 'Speed, signals and wrong way',
    rows: [
      ['Overspeeding', [2000, 2000, 5000, 10000, 5000, 7000, 10000], 4],
      ['Breaking a traffic signal', [2000, 2000, 3000, 5000, 3000, 3000, 5000], 3],
      ['Wrong side of the road (one-way)', [2000, 2000, 5000, 5000, 3000, 4000, 5000], 4],
      ['Line, lane or zebra crossing', [1000, 1000, 2000, 2000, 2000, 2000, 2000], 1],
      ['Reckless or negligent driving', [2000, 2000, 5000, 10000, 5000, 7000, 10000], 4],
      ['Obstructing traffic', [1000, 1000, 3000, 5000, 3000, 3000, 5000], 2],
      ['Driving where or when it is not allowed', [1000, 1000, 3000, 3000, 3000, 3000, 3000], 2],
      ['Wrong parking', [2000, 2000, 3000, 3000, 3000, 3000, 3000], 1],
    ],
  },
  {
    title: 'Helmet, seat belt, phone and passengers',
    rows: [
      ['No helmet', [2000, 2000, null, null, null, null, null], 2],
      ['More than two people on a motorcycle', [2000, null, null, null, null, null, null], 1],
      ['No seat belt', [null, null, 2000, 3000, 2000, 2000, 3000], 2],
      ['Using a hand-held phone', [1000, 1000, 3000, 3000, 3000, 3000, 3000], 3],
      ['Too many passengers in public transport', [null, 2000, null, null, 2000, 2000, 5000], 3],
    ],
  },
  {
    title: 'Licence, registration and papers',
    rows: [
      ['No driving licence', [2000, 2000, 5000, 5000, 5000, 5000, 5000], 4],
      ['Underage driving', [2000, 2000, 5000, 10000, 5000, 10000, 10000], 4],
      ['Unregistered vehicle', [2000, 2000, 5000, 5000, 3000, 4000, 5000], 4],
      ['Fake number plate', [2000, 2000, 5000, 5000, 5000, 5000, 5000], 3],
      ['No fitness certificate', [1000, 1000, 5000, 5000, 5000, 5000, 5000], 4],
      ['No route permit, or breaking its conditions', [null, 1000, null, null, 2000, 2000, 2000], 2],
    ],
  },
  {
    title: 'Lights, glass, horn, smoke and load',
    rows: [
      ['No proper lights at night', [2000, 2000, 3000, 5000, 3000, 4000, 5000], 3],
      ['Tinted or covered glass', [null, null, 5000, 5000, 5000, 5000, 5000], 2],
      ['Pressure or musical horn', [1000, 1000, 2000, 2000, 2000, 2000, 2000], 1],
      ['Excessive smoke', [2000, 2000, 3000, 4000, 3000, 3000, 5000], 2],
      ['Overloading a goods vehicle', [null, 2000, null, null, 3000, 3000, 4000], 3],
      ['Load sticking out of a goods vehicle', [null, 2000, null, null, 5000, 5000, 7000], 4],
      ['Any other violation (section 112)', [1000, 1000, 3000, 3000, 3000, 3000, 3000], 1],
    ],
  },
]

export const PB_FINES: readonly PbRow[] = PB_GROUPS.flatMap((g) => [...g.rows])

export const pbFine = (label: string, vehicle: number): number | null => PB_FINES.find((r) => r[0] === label)?.[1][vehicle] ?? null

export function pbTotal(labels: readonly string[], vehicle: number): { fine: number; points: number; count: number } {
  const rows = PB_FINES.filter((r) => labels.includes(r[0]) && r[1][vehicle] != null)
  return { fine: rows.reduce((s, r) => s + r[1][vehicle]!, 0), points: rows.reduce((s, r) => s + r[2], 0), count: rows.length }
}

/** label, then the repealed amounts for a motorcycle and for a car under 2000cc, as the police sites showed them on PB_READ_ON */
export const PB_OLD: readonly (readonly [string, number | null, number | null])[] = [
  ['Breaking a traffic signal', 2000, 5000],
  ['Line, lane or zebra crossing', 2000, 3000],
  ['Obstructing traffic', 2000, 5000],
  ['Wrong parking', 2000, 5000],
  ['Using a hand-held phone', 2000, 5000],
  ['No seat belt', null, 5000],
  ['Reckless or negligent driving', 3000, 5000],
]
