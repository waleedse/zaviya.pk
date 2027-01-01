/**
 * Traffic fines in Sindh for /e-challan-rate-list-karachi. Edit this file only.
 * Amounts come from Sindh Police's own list, tracs.sindhpolice.gov.pk/fine-list (its data file /data/violations.csv, last changed 19 March 2026).
 * On 3 December 2026 the Sindh cabinet approved a lower schedule; it needs the Sindh Assembly. Once it is law and the police list
 * changes, read the file again, replace GROUPS, set NEW_LAW_FROM and CHALLAN_READ_ON.
 */
export const CHALLAN_PATH = '/e-challan-rate-list-karachi'
export const CHALLAN_READ_ON = '2027-01-02'
export const CHALLAN_LIST_CHANGED = '2026-03-19'

export const CHALLAN_SOURCES = {
  list: 'https://tracs.sindhpolice.gov.pk/fine-list/',
  check: 'https://tracs.sindhpolice.gov.pk/check-challan/',
  faq: 'https://tracs.sindhpolice.gov.pk/faq/',
  centres: 'https://tracs.sindhpolice.gov.pk/sahulat-centers/',
  deadlines: 'https://www.pakwheels.com/blog/sindh-e-challan-check-online-payment/',
  dawn: 'https://www.dawn.com/news/1951796/what-you-need-to-know-about-karachis-new-e-challan-traffic-system',
  cabinet: 'https://thursdaytimes.com/2026/12/04/news/national/sindh-cabinet-approves-six-months-to-pay-e-challans-and-new-fines/',
  saddar: 'https://timesofkarachi.pk/101260-karachi-instant-e-challan-wrong-parking-saddar/',
}

export const CHALLAN_VEHICLES = ['Motorcycle', 'Car or jeep', 'Pickup or van', 'Bus', 'Truck'] as const

/** label, fines in the order of CHALLAN_VEHICLES (null = not in that vehicle's list), demerit points */
export type FineRow = readonly [string, readonly (number | null)[], number]

export const GROUPS: readonly { title: string; rows: readonly FineRow[] }[] = [
  {
    title: 'Speed, signals and lanes',
    rows: [
      ['Overspeeding', [5000, 10000, 15000, 20000, 20000], 8],
      ['Jumping a red light', [5000, 10000, 15000, 20000, 20000], 4],
      ['Crossing the stop line or zebra crossing', [5000, 10000, 15000, 20000, 20000], 4],
      ['Wrong lane', [5000, 10000, 15000, 20000, 20000], 4],
      ['Driving on the lane line', [5000, 10000, 15000, 20000, 20000], 6],
      ['Wrong U-turn', [5000, 10000, 15000, 20000, 20000], 0],
      ['Overtaking where not allowed', [5000, 10000, 15000, 20000, 20000], 4],
      ['Following too closely or cutting in', [5000, 10000, 15000, 20000, 20000], 8],
    ],
  },
  {
    title: 'Wrong way and dangerous driving',
    rows: [
      ['Wrong way', [5000, 30000, 15000, 100000, 20000], 6],
      ['Wrong way in a one-way street', [25000, 30000, 50000, 100000, 100000], 8],
      ['One-wheeling or drifting', [25000, 30000, 50000, null, null], 8],
      ['Reckless driving', [10000, 15000, 20000, 25000, 25000], 8],
      ['Underage driving', [25000, 30000, 50000, 100000, 100000], 0],
    ],
  },
  {
    title: 'Helmet, seat belt and phone',
    rows: [
      ['No helmet', [5000, null, null, null, null], 6],
      ['No seat belt', [null, 10000, 15000, 20000, 20000], 2],
      ['Using a mobile phone', [5000, 10000, 15000, 20000, 20000], 5],
      ['No side mirrors', [5000, null, null, null, null], 4],
    ],
  },
  {
    title: 'Licence, registration and number plate',
    rows: [
      ['No driving licence', [20000, 25000, 30000, 50000, 50000], 6],
      ['Not showing the licence', [5000, 10000, 15000, 20000, 20000], 0],
      ['Unregistered vehicle', [10000, 50000, 75000, 100000, 100000], 8],
      ['Driving on an open transfer letter', [5000, 10000, 15000, 20000, 20000], 4],
      ['Fancy number plate', [5000, 10000, 15000, 20000, 20000], 4],
      ['Number plate missing on one side', [5000, 10000, 15000, 20000, 20000], 4],
      ['No fitness certificate, or expired', [null, null, 20000, 25000, 25000], 0],
      ['No route permit, or expired', [null, null, 20000, 25000, 25000], 0],
    ],
  },
  {
    title: 'Lights, glass, horn and smoke',
    rows: [
      ['Tinted glass', [null, 25000, 25000, null, null], 6],
      ['No proper lights at night', [5000, 10000, 15000, 20000, 20000], 0],
      ['High-intensity lights', [5000, 10000, 15000, 20000, 20000], 4],
      ['Pressure horn or fancy lights', [10000, 25000, 30000, 100000, 100000], 0],
      ['Noisy silencer', [5000, 10000, 15000, 20000, 20000], 4],
      ['Smoke-emitting vehicle', [5000, 10000, 15000, 20000, 20000], 0],
    ],
  },
  {
    title: 'Parking and towing',
    rows: [
      ['Wrong parking', [2000, 10000, 15000, 20000, 20000], 2],
      ['Parking on a footpath', [2000, 10000, 15000, 20000, 20000], 2],
      ['Parking on a zebra crossing', [2000, 10000, 15000, 20000, 20000], 2],
      ['Parking at a bus stop', [2000, 10000, 15000, 20000, 20000], 2],
      ['Lifting or towing charge', [1000, 2000, 3000, 4000, 4000], 0],
      ['Clamp release charge', [500, 1000, 1000, 1000, 1000], 0],
      ['Impound yard, per day', [500, 1000, 1000, 1000, 1000], 0],
    ],
  },
  {
    title: 'Load and passengers',
    rows: [
      ['Overloading', [null, null, 25000, 50000, 50000], 0],
      ['Passengers on the roof', [null, null, 15000, 20000, 20000], 0],
      ['Charging extra fare', [5000, 10000, 15000, 20000, 20000], 4],
      ['No tracker, cameras or underrun guards', [null, null, 100000, 100000, 100000], 8],
    ],
  },]

/** The police list gives these two a different score for one vehicle. */
const POINTS_BY_VEHICLE: Record<string, readonly number[]> = {
  'Using a mobile phone': [5, 4, 4, 4, 4],
  'Overtaking where not allowed': [4, 4, 0, 4, 4],
}

/** Every offence; towing, clamp and yard charges are not fines and stay out of the calculator. */
export const FINES: readonly FineRow[] = GROUPS.flatMap((g) => [...g.rows]).filter(([label]) => !/charge|per day/.test(label))

export function fineFor(label: string, vehicle: number): { fine: number; half: number; points: number } | null {
  const r = FINES.find((x) => x[0] === label)
  const fine = r?.[1][vehicle]
  return r && fine ? { fine, half: fine / 2, points: POINTS_BY_VEHICLE[label]?.[vehicle] ?? r[2] } : null
}
