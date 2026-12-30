import { firstFasts } from './ramadan-2027'
import { addDays, BANK_HOLIDAY_JAN, HOLIDAYS_2027, longDay, publicHolidayOn, weekday } from './pk-dates-2027'

/**
 * "Are banks open today or tomorrow in Pakistan". Edit SPECIAL_DAYS when the State Bank issues a bank holiday or an
 * extended-hours notice, and BANKS when a bank changes its own hours; bump BANKS_UPDATED only then.
 */
export const BANKS_PATH = '/banks-open-today-pakistan'
export const BANKS_UPDATED = '2026-12-30'
/** The day each bank's own page was read */
export const BANKS_READ_ON = '2026-12-30'

export const SBP_HOURS = { name: 'BPRD Circular Letter No. 17 of 2022', url: 'https://www.sbp.org.pk/circulars/bprd-circular-letter-no-17-of-2022' }

export type BankState = 'open' | 'selected' | 'closed' | 'check'
export interface BankDay {
  day: string
  state: BankState
  /** one short answer: "Open", "Closed", ... */
  word: string
  why: string
  source?: { name: string; url: string }
}

/** State Bank notices for one day. These win over weekends and public holidays. */
const SPECIAL_DAYS: Record<string, Omit<BankDay, 'day'>> = {
  '2026-12-31': {
    state: 'open',
    word: 'Open, until 10 pm for tax payments',
    why: 'Normal banking, and branches stay open until 10 pm to take government duties and taxes over the counter',
    source: { name: 'State Bank press release, 30 December 2026', url: 'https://www.sbp.org.pk/assets/documents/press-release/PR-30-December-2026-2.pdf' },
  },
  '2027-01-01': {
    state: 'closed',
    word: 'Closed to customers',
    why: 'Bank holiday declared by the State Bank. Staff work, but there is no public dealing',
    source: { name: BANK_HOLIDAY_JAN.name, url: BANK_HOLIDAY_JAN.url },
  },
}

/** 1 July (half-year closing) and 1 Ramazan (Zakat deduction) are bank holidays by a State Bank notice each year. */
function expectedBankHoliday(day: string): string | null {
  if (day.slice(5) === '07-01') return 'Banks usually close to customers on 1 July'
  if (firstFasts().includes(day)) return 'Banks usually close to customers on 1 Ramazan for Zakat deduction'
  const moon = HOLIDAYS_2027.find((h) => h.kind === 'moon' && h.status === 'expected' && addDays(h.start, -1) <= day && day <= addDays(h.end, 1))
  return moon ? `${moon.name} holidays are expected around this day and depend on the moon` : null
}

export function bankDay(day: string): BankDay {
  const special = SPECIAL_DAYS[day]
  if (special) return { day, ...special }
  const holiday = publicHolidayOn(day)
  if (holiday) return { day, state: 'closed', word: 'Closed', why: `${holiday}, a public holiday` }
  const wd = weekday(day)
  if (wd === 'Sunday') return { day, state: 'closed', word: 'Closed', why: 'Sunday is a weekly holiday. A few branches of some banks open on Sunday' }
  const expected = expectedBankHoliday(day)
  if (expected) return { day, state: 'check', word: 'Not confirmed yet', why: `${expected}. Wait for the State Bank notice` }
  if (wd === 'Saturday') return { day, state: 'selected', word: 'Selected branches only', why: 'Most branches are closed. Each bank opens a list of Saturday branches for shorter hours' }
  return { day, state: 'open', word: 'Open', why: wd === 'Friday' ? 'Normal Friday, with a long break for prayers at most banks' : 'Normal working day' }
}

export const bankDays = (from: string, count = 8): BankDay[] => Array.from({ length: count }, (_, i) => bankDay(addDays(from, i)))
export const bankAnswer = (d: BankDay): string => `${longDay(d.day)}: ${d.word}. ${d.why}.`

export interface BankHours {
  bank: string
  monThu: string
  friday: string
  saturday: string
  note?: string
  url: string
}

/** Public dealing hours as each bank prints them on its own site. A dash means the bank's page we read does not say. */
export const BANKS: BankHours[] = [
  { bank: 'Meezan Bank', monThu: '9:00 am to 5:30 pm', friday: '9:00 am to 1:00 pm, 2:30 to 5:30 pm', saturday: '10:30 am to 3:30 pm, selected branches', url: 'https://www.meezanbank.com/branch-timings/' },
  { bank: 'Allied Bank', monThu: '9:00 am to 5:00 pm', friday: '9:00 am to 5:30 pm, break 1:00 to 2:30', saturday: 'Selected branches', url: 'https://www.abl.com/allied-bank-timings-for-public-dealing/' },
  { bank: 'Bank of Punjab', monThu: '9:00 am to 5:00 pm', friday: '9:00 am to 5:00 pm, break 1:00 to 2:30', saturday: '10:00 am to 2:00 pm, selected branches', url: 'https://www.bop.com.pk/Business-Hours' },
  { bank: 'Bank AL Habib', monThu: '9:00 am to 5:00 pm', friday: '9:00 am to 5:30 pm', saturday: '10:00 am to 2:30 pm, listed branches', note: 'the notice has no date', url: 'https://www.bankalhabib.com/posts/public-service-notice-for-branches' },
  { bank: 'Faysal Bank', monThu: '9:00 am to 7:00 pm at extended-hour branches', friday: '9:00 am to 7:00 pm at extended-hour branches', saturday: '9:00 am to 2:00 pm, selected branches', url: 'https://www.faysalbank.com/saturday-open-branches' },
  { bank: 'Mobilink Bank', monThu: '9:00 am to 5:30 pm, break 1:30 to 2:15', friday: '9:00 am to 6:00 pm, break 1:00 to 2:30', saturday: '9:00 am to 1:00 pm', url: 'https://mobilinkbank.com/mmbl-updates/branch-timings' },
]

/** Lists of Saturday branches on the banks' own sites */
export const SATURDAY_LISTS = [
  { bank: 'HBL', url: 'https://www.hbl.com/assets/documents/Updated_Staurday_Branhces.pdf' },
  { bank: 'Allied Bank', url: 'https://www.abl.com/wp-content/uploads/2026/02/List-of-Saturday-Open-Branches.pdf' },
  { bank: 'Askari Bank', url: 'https://askaribank.com/branches-open-on-saturdays' },
  { bank: 'Faysal Bank', url: 'https://www.faysalbank.com/saturday-open-branches' },
  { bank: 'Meezan Bank', url: 'https://www.meezanbank.com/revised-banking-hours-saturday-branches/' },
]

/** Coming days when banks are shut on a weekday, soonest first */
export function nextBankHolidays(from: string, count = 5): { name: string; day: string; sure: boolean }[] {
  const special = Object.entries(SPECIAL_DAYS).filter(([, v]) => v.state === 'closed').map(([day]) => ({ name: 'Bank holiday', day, sure: true }))
  const ramazan = { name: '1 Ramazan, Zakat deduction', day: firstFasts()[0]!, sure: false }
  const list = HOLIDAYS_2027.map((h) => ({ name: h.name, day: h.start, sure: h.status === 'notified' }))
  return [...special, ramazan, ...list, { name: 'Half-year closing', day: '2027-07-01', sure: false }]
    .filter((h) => h.day >= from && !/^S/.test(weekday(h.day)))
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(0, count)
}
