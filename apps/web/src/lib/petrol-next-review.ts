import { pktDate } from './web-stories'
import { priceChanges, type PriceChange } from './data-page-seo'
import { rateDateLabel } from './rate-history'
import { newestOf } from './lastmod'

/**
 * The pending-date page of the petrol family (10 Dec 2026, reworded 11 Dec 2026). Since July 2026 OGRA sets petrol and
 * diesel prices DAILY under the government's new mechanism (Dawn, 17 Jul 2026; Mettis Global, 18 and 20 Jul 2026), so
 * there is no fortnightly review and no announcement evening. People still search "petrol price from 16 December 2026",
 * so the dated URL of the next 1st/16th date renders a real page while we hold no data for it: it says plainly that no
 * separate review exists and shows the price in force. Any other date without data stays 404, and as soon as data
 * exists the normal dated page answers on the same URL. Pure functions only (no server imports) so they are testable.
 */

/** Bump when the visible text of the pending page changes: part of its sitemap lastmod / dateModified. */
export const NEXT_REVIEW_TEMPLATE_UPDATED = '2026-12-11T12:00:00.000Z'

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
const parts = (date: string) => date.split('-').map(Number) as [number, number, number]

/** First URL date (the 1st or the 16th, Pakistan calendar: the dates people search for) that is today or later. On the 16th itself that is the 16th. */
export function reviewDateFrom(today: string): string {
  const [y, m, d] = parts(today)
  if (d === 1 || d === 16) return today
  if (d < 16) return iso(y, m, 16)
  return m === 12 ? iso(y + 1, 1, 1) : iso(y, m + 1, 1)
}

/** The review date after a given review date. */
function following(review: string): string {
  const [y, m, d] = parts(review)
  if (d === 1) return iso(y, m, 16)
  return m === 12 ? iso(y + 1, 1, 1) : iso(y, m + 1, 1)
}

/**
 * The review date the pending page is for: the first review date, today or later (Pakistan time), for which we hold
 * no petrol data yet. On the 16th with the new price already recorded, it moves on to the 1st.
 */
export function pendingReviewDate(now: Date, datesWithData: Iterable<string>): string {
  const have = new Set(datesWithData)
  let r = reviewDateFrom(pktDate(now))
  for (let i = 0; i < 2 && have.has(r); i++) r = following(r)
  return r
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const dayMonth = (date: string, short = false): string => {
  const [, m, d] = parts(date)
  return `${d} ${short ? MONTHS[m - 1]!.slice(0, 3) : MONTHS[m - 1]}`
}

/** Title and H1: computed from the date, at most 60 characters (the longest wording that fits). */
export function nextReviewTitle(review: string): string {
  const options = [
    `Petrol Price on ${rateDateLabel(review)} in Pakistan`,
    `Petrol Price on ${rateDateLabel(review)}`,
    `Petrol Price on ${dayMonth(review)} in Pakistan`,
  ]
  return options.find((t) => t.length <= 60) ?? options[options.length - 1]!
}

export interface NextReviewFacts {
  review: string
  petrol: number
  diesel?: number
  /** Date the current petrol price took effect (last change in our history), or the first day on record */
  since: string
  sinceIsChange: boolean
  /** Date the current diesel price took effect (diesel's own last change); undefined when we have no diesel history */
  dieselSince?: string
  dieselSinceIsChange?: boolean
  /** Last 6 petrol changes, newest first */
  changes: PriceChange[]
}

/** Sources of the daily-pricing mechanism, shown as visible links on the page. */
export const DAILY_PRICING_SOURCES = [
  { label: 'Dawn, 17 Jul 2026', url: 'https://www.dawn.com/news/2016227' },
  { label: 'Mettis Global, 18 Jul 2026', url: 'https://mettisglobal.news/OGRA-to-set-petroleum-prices-daily-under-new-pricing-mechanism-61947' },
  { label: 'Mettis Global, 20 Jul 2026', url: 'https://mettisglobal.news/Govt-approves-new-petroleum-pricing-mechanism-61980' },
] as const

/** "Rs 315 per litre since 7 December 2026" with each fuel's own date. */
function priced(name: string, value: number, since: string | undefined, isChange: boolean | undefined, fmt: (n: number) => string): string {
  const base = `${name} ${fmt(value)} per litre`
  if (!since) return base
  return `${base} ${isChange ? 'since' : 'as recorded on'} ${rateDateLabel(since)}`
}

/** The no-review sentence: one source of truth for the page text, the meta description and the structured data. */
export function noSeparateReviewSentence(review: string): string {
  return `Since July 2026 OGRA sets petrol and diesel prices daily, so there is no separate ${rateDateLabel(review)} review: this page shows the price in force on that date as soon as it applies.`
}

export function nextReviewFirstLine(f: NextReviewFacts, fmt: (n: number) => string): string {
  const petrol = priced('Petrol is', f.petrol, f.since, f.sinceIsChange, fmt)
  const diesel = f.diesel !== undefined ? ` and ${priced('diesel', f.diesel, f.dieselSince, f.dieselSinceIsChange, fmt)}` : ''
  return `${petrol}${diesel}. ${noSeparateReviewSentence(f.review)}`
}

export interface DieselHistory {
  /** Newest first, like getRateDays; headline is the diesel close of the day */
  days: { date: string; headline: number | null }[]
}

export function nextReviewFacts(review: string, days: { date: string; headline: number | null }[], diesel?: DieselHistory): NextReviewFacts | null {
  const withValue = days.filter((d) => d.headline !== null).sort((a, b) => b.date.localeCompare(a.date))
  const latest = withValue[0]
  if (!latest) return null
  const changes = priceChanges(days, 6)
  const dWith = (diesel?.days ?? []).filter((d) => d.headline !== null).sort((a, b) => b.date.localeCompare(a.date))
  const dChange = diesel ? priceChanges(diesel.days, 1)[0] : undefined
  return {
    review,
    petrol: latest.headline!,
    diesel: dWith[0]?.headline ?? undefined,
    since: changes[0]?.date ?? withValue[withValue.length - 1]!.date,
    sinceIsChange: changes.length > 0,
    dieselSince: dChange?.date ?? dWith[dWith.length - 1]?.date,
    dieselSinceIsChange: dWith.length > 0 ? dChange !== undefined : undefined,
    changes,
  }
}

/** True lastmod / dateModified: the later of the last real price change and the last edit of the page text. */
export function nextReviewUpdatedAt(f: Pick<NextReviewFacts, 'changes'>): string {
  const last = f.changes[0]?.date
  // The new price is first recorded on that Pakistan day; the start of that day (UTC+5) is the earliest honest time
  const changed = last ? new Date(Date.parse(`${last}T00:00:00Z`) - 5 * 3_600_000).toISOString() : undefined
  return newestOf([NEXT_REVIEW_TEMPLATE_UPDATED, changed])!
}

export type RateDayDecision = 'data' | 'next-review' | 'not-found'

/** 200 vs 404 for /<family>/<date>: data wins; without data only the petrol family's pending review date is served. */
export function decideRateDay(opts: { familyKey: string; date: string; hasData: boolean; now: Date; datesWithData: Iterable<string> }): RateDayDecision {
  if (opts.hasData) return 'data'
  if (opts.familyKey === 'petrol' && opts.date === pendingReviewDate(opts.now, opts.datesWithData)) return 'next-review'
  return 'not-found'
}
