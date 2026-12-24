/**
 * Prize bond draw schedule (National Savings, https://savings.gov.pk/prize-bonds/).
 * Edit this list only: the page and the sitemap read it. Draw numbers are listed only when confirmed;
 * no results are stored here (ZAV-58). The 10 Dec 2026 Rs25,000 draw is Karachi per the full-year list.
 * 2027: copied from the Central Directorate's notice No. F.3 (12) Sch-2/PB-15 of 22 October 2026 (picture on the page above).
 */
export interface PrizeBondDraw {
  /** ISO date of the draw */
  date: string
  denomination: number
  city: string
  /** Draw number, only when confirmed */
  drawNo?: number
}

export const PRIZE_BOND_YEAR = 2027
export const SCHEDULE_NOTICE = { date: '2026-10-22', url: 'https://savings.gov.pk/prize-bonds/' }

export const PRIZE_BOND_DRAWS_2026: PrizeBondDraw[] = [
  { date: '2026-10-15', denomination: 750, city: 'Rawalpindi', drawNo: 108 },
  { date: '2026-11-16', denomination: 1500, city: 'Hyderabad' },
  { date: '2026-11-16', denomination: 100, city: 'Faisalabad' },
  { date: '2026-12-10', denomination: 40000, city: 'Lahore' },
  { date: '2026-12-10', denomination: 25000, city: 'Karachi' },
  { date: '2026-12-15', denomination: 200, city: 'Peshawar' },
]

export const PRIZE_BOND_DRAWS_2027: PrizeBondDraw[] = [
  { date: '2027-01-15', denomination: 750, city: 'Faisalabad' },
  { date: '2027-02-15', denomination: 1500, city: 'Rawalpindi' },
  { date: '2027-02-15', denomination: 100, city: 'Lahore' },
  { date: '2027-03-10', denomination: 40000, city: 'Karachi' },
  { date: '2027-03-10', denomination: 25000, city: 'Muzaffarabad' },
  { date: '2027-03-15', denomination: 200, city: 'Multan' },
  { date: '2027-04-15', denomination: 750, city: 'Hyderabad' },
  { date: '2027-05-17', denomination: 1500, city: 'Peshawar' },
  { date: '2027-05-17', denomination: 100, city: 'Sialkot' },
  { date: '2027-06-10', denomination: 40000, city: 'Faisalabad' },
  { date: '2027-06-10', denomination: 25000, city: 'Quetta' },
  { date: '2027-06-15', denomination: 200, city: 'Rawalpindi' },
  { date: '2027-07-15', denomination: 750, city: 'Karachi' },
  { date: '2027-08-16', denomination: 1500, city: 'Multan' },
  { date: '2027-08-16', denomination: 100, city: 'Peshawar' },
  { date: '2027-09-10', denomination: 40000, city: 'Hyderabad' },
  { date: '2027-09-10', denomination: 25000, city: 'Rawalpindi' },
  { date: '2027-09-15', denomination: 200, city: 'Lahore' },
  { date: '2027-10-15', denomination: 750, city: 'Quetta' },
  { date: '2027-11-15', denomination: 1500, city: 'Karachi' },
  { date: '2027-11-15', denomination: 100, city: 'Faisalabad' },
  { date: '2027-12-10', denomination: 40000, city: 'Peshawar' },
  { date: '2027-12-10', denomination: 25000, city: 'Lahore' },
  { date: '2027-12-15', denomination: 200, city: 'Sialkot' },
]

export const ALL_DRAWS: PrizeBondDraw[] = [...PRIZE_BOND_DRAWS_2026, ...PRIZE_BOND_DRAWS_2027]

/**
 * Draw days that are also an expected moon holiday. The notice says a draw on a public holiday moves to the next
 * working day, so the page warns people instead of repeating the printed date as certain.
 */
export const MAY_MOVE: Readonly<Record<string, string>> = {
  '2027-03-10': 'Eid ul-Fitr is expected around this day',
  '2027-05-17': 'Eid ul-Azha is expected around this day',
  '2027-06-15': 'Ashura is expected around this day',
  '2027-08-16': 'Eid Milad-un-Nabi is expected around this day',
}

/** Draws on or after `now` (date only, Pakistan time), soonest first. */
export function upcomingDraws(now: Date = new Date(), draws: PrizeBondDraw[] = ALL_DRAWS): PrizeBondDraw[] {
  const today = new Date(now.getTime() + 5 * 3_600_000).toISOString().slice(0, 10)
  return draws.filter((d) => d.date >= today).sort((a, b) => a.date.localeCompare(b.date) || b.denomination - a.denomination)
}

export function formatRs(n: number): string {
  return `Rs${n.toLocaleString('en-US')}`
}
