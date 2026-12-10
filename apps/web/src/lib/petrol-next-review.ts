import { pktDate } from './web-stories'
import { priceChanges, type PriceChange } from './data-page-seo'
import { rateDateLabel } from './rate-history'
import { newestOf } from './lastmod'

/**
 * The "next review" page of the petrol family (10 Dec 2026). Pakistan revises petrol and diesel on the 1st and the
 * 16th of the month; the government announces it on the evening before (the 15th and the last day of the month).
 * People search "petrol price from 16 December 2026" before the notification, so the dated URL of the NEXT review
 * date renders a real page while we hold no data for it. Any other date without data stays 404, and as soon as data
 * exists the normal dated page answers on the same URL. Pure functions only (no server imports) so they are testable.
 */

/** Bump when the visible text of the pending page changes: part of its sitemap lastmod / dateModified. */
export const NEXT_REVIEW_TEMPLATE_UPDATED = '2026-12-10T12:00:00.000Z'

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
const parts = (date: string) => date.split('-').map(Number) as [number, number, number]

/** First price-review date (the 1st or the 16th, Pakistan calendar) that is today or later. On the 16th itself that is the 16th. */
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

/** The day before the effective date: the 15th, or the last day of the previous month for the 1st. */
export function announcementDate(review: string): string {
  return new Date(Date.parse(`${review}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const dayMonth = (date: string, short = false): string => {
  const [, m, d] = parts(date)
  return `${d} ${short ? MONTHS[m - 1]!.slice(0, 3) : MONTHS[m - 1]}`
}

/** Title and H1: computed from the date, at most 60 characters (the longest wording that fits). */
export function nextReviewTitle(review: string): string {
  const due = dayMonth(announcementDate(review), true)
  const full = rateDateLabel(review)
  const options = [
    `Petrol Price from ${full} in Pakistan: New Rate Due ${due}`,
    `Petrol Price from ${full}: New Rate Due ${due}`,
    `Petrol Price from ${full} in Pakistan`,
    `Petrol Price from ${dayMonth(review)} in Pakistan`,
  ]
  return options.find((t) => t.length <= 60) ?? options[options.length - 1]!
}

export interface NextReviewFacts {
  review: string
  announce: string
  petrol: number
  diesel?: number
  /** Date the current petrol price took effect (last change in our history), or the first day on record */
  since: string
  sinceIsChange: boolean
  /** Last 6 petrol changes, newest first */
  changes: PriceChange[]
}

export function nextReviewFirstLine(f: NextReviewFacts, fmt: (n: number) => string): string {
  const diesel = f.diesel !== undefined ? ` and diesel ${fmt(f.diesel)} per litre` : ''
  const since = f.sinceIsChange ? `since ${rateDateLabel(f.since)}` : `as recorded on ${rateDateLabel(f.since)}`
  return `Petrol is ${fmt(f.petrol)} per litre${diesel} ${since}. The government announces the next price on the evening of ${rateDateLabel(f.announce)}, effective ${rateDateLabel(f.review)}.`
}

export function nextReviewFacts(review: string, days: { date: string; headline: number | null }[], dieselClose?: number): NextReviewFacts | null {
  const withValue = days.filter((d) => d.headline !== null).sort((a, b) => b.date.localeCompare(a.date))
  const latest = withValue[0]
  if (!latest) return null
  const changes = priceChanges(days, 6)
  return {
    review,
    announce: announcementDate(review),
    petrol: latest.headline!,
    diesel: dieselClose,
    since: changes[0]?.date ?? withValue[withValue.length - 1]!.date,
    sinceIsChange: changes.length > 0,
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
