import { describe, expect, it } from 'vitest'
import {
  decideRateDay,
  nextReviewFacts,
  nextReviewFirstLine,
  nextReviewTitle,
  nextReviewUpdatedAt,
  NEXT_REVIEW_TEMPLATE_UPDATED,
  pendingReviewDate,
  reviewDateFrom,
} from '../../src/lib/petrol-next-review'
import { formatRs } from '../../src/lib/rate-history'

describe('next price-review date (Pakistan time)', () => {
  it('mid-month days go to the 16th, the 15th included', () => {
    expect(reviewDateFrom('2026-12-02')).toBe('2026-12-16')
    expect(reviewDateFrom('2026-12-10')).toBe('2026-12-16')
    expect(reviewDateFrom('2026-12-15')).toBe('2026-12-16')
  })
  it('the 1st and the 16th are themselves the review date', () => {
    expect(reviewDateFrom('2026-12-16')).toBe('2026-12-16')
    expect(reviewDateFrom('2026-12-01')).toBe('2026-12-01')
  })
  it('after the 16th it is the 1st of next month, across month and year ends', () => {
    expect(reviewDateFrom('2026-11-17')).toBe('2026-12-01')
    expect(reviewDateFrom('2026-11-30')).toBe('2026-12-01')
    expect(reviewDateFrom('2026-12-31')).toBe('2027-01-01')
    expect(reviewDateFrom('2026-02-28')).toBe('2026-03-01')
  })
  it('uses the Pakistan day: 19:00Z on the 15th is already the 16th', () => {
    expect(pendingReviewDate(new Date('2026-12-15T18:59:00Z'), [])).toBe('2026-12-16')
    expect(pendingReviewDate(new Date('2026-12-15T19:00:00Z'), [])).toBe('2026-12-16')
    expect(pendingReviewDate(new Date('2026-12-31T18:59:00Z'), [])).toBe('2027-01-01')
    expect(pendingReviewDate(new Date('2026-12-16T19:00:00Z'), [])).toBe('2027-01-01')
  })
  it('moves on once the date has data (the 16th is recorded, next is the 1st)', () => {
    expect(pendingReviewDate(new Date('2026-12-16T10:00:00Z'), [])).toBe('2026-12-16')
    expect(pendingReviewDate(new Date('2026-12-16T10:00:00Z'), ['2026-12-16'])).toBe('2027-01-01')
  })
})

describe('next review page text', () => {
  it('title for 16 December 2026 is computed, at most 60 characters, and never says a rate is due', () => {
    expect(nextReviewTitle('2026-12-16')).toBe('Petrol Price on 16 December 2026 in Pakistan')
    for (const d of ['2026-12-16', '2027-01-01', '2026-09-16', '2026-12-01', '2027-02-16']) {
      const t = nextReviewTitle(d)
      expect(t.length).toBeLessThanOrEqual(60)
      expect(t).not.toMatch(/due|from/i)
    }
  })
  const days = [
    { date: '2026-12-09', headline: 315 },
    { date: '2026-12-08', headline: 315 },
    { date: '2026-12-07', headline: 315 },
    { date: '2026-12-06', headline: 313 },
    { date: '2026-12-01', headline: 313 },
    { date: '2026-11-16', headline: 311 },
  ]
  const dieselDays = [
    { date: '2026-12-09', headline: 332 },
    { date: '2026-12-10', headline: 332 },
    { date: '2026-12-08', headline: 330 },
    { date: '2026-12-01', headline: 330 },
  ]
  it('first line gives each fuel its own since date and says there is no separate review', () => {
    const f = nextReviewFacts('2026-12-16', days, { days: dieselDays })!
    expect(f.since).toBe('2026-12-07')
    expect(f.dieselSince).toBe('2026-12-09')
    const line = nextReviewFirstLine(f, formatRs)
    expect(line).toBe(
      'Petrol is Rs 315 per litre since 7 December 2026 and diesel Rs 332 per litre since 9 December 2026. Since July 2026 OGRA sets petrol and diesel prices daily, so there is no separate 16 December 2026 review: this page shows the price in force on that date as soon as it applies.',
    )
    expect(line.split(/\s+/).length).toBeLessThanOrEqual(60)
    expect(line).not.toMatch(/announce|due|fortnight|evening/i)
    expect(f.changes.map((c) => c.change)).toEqual([2, 2])
  })
  it('diesel without a change in its history says "as recorded on", and without history drops the date', () => {
    const flat = nextReviewFacts('2026-12-16', days, { days: [{ date: '2026-12-09', headline: 332 }, { date: '2026-12-08', headline: 332 }] })!
    expect(flat.dieselSinceIsChange).toBe(false)
    expect(nextReviewFirstLine(flat, formatRs)).toContain('diesel Rs 332 per litre as recorded on 8 December 2026.')
    const none = nextReviewFacts('2026-12-16', days)!
    expect(nextReviewFirstLine(none, formatRs)).toMatch(/^Petrol is Rs 315 per litre since 7 December 2026\. Since July 2026/)
  })
  it('lastmod is the later of the last real change and the page text edit, never "now"', () => {
    const f = nextReviewFacts('2026-12-16', days)!
    expect(nextReviewUpdatedAt(f)).toBe(NEXT_REVIEW_TEMPLATE_UPDATED)
    const later = nextReviewFacts('2027-01-01', [{ date: '2027-02-01', headline: 320 }, { date: '2027-01-20', headline: 315 }])!
    expect(nextReviewUpdatedAt(later)).toBe('2027-01-31T19:00:00.000Z')
  })
  it('no history means no page', () => {
    expect(nextReviewFacts('2026-12-16', [])).toBeNull()
  })
})

describe('route decision 200 vs 404', () => {
  const now = new Date('2026-12-10T09:00:00Z')
  const base = { familyKey: 'petrol', now, datesWithData: ['2026-12-09'] }
  it('a date with data is always the normal page', () => {
    expect(decideRateDay({ ...base, date: '2026-12-09', hasData: true })).toBe('data')
  })
  it('the next review date without data is the pending page', () => {
    expect(decideRateDay({ ...base, date: '2026-12-16', hasData: false })).toBe('next-review')
  })
  it('any other future date, or a past day without data, is 404', () => {
    expect(decideRateDay({ ...base, date: '2026-12-17', hasData: false })).toBe('not-found')
    expect(decideRateDay({ ...base, date: '2027-01-01', hasData: false })).toBe('not-found')
    expect(decideRateDay({ ...base, date: '2026-12-15', hasData: false })).toBe('not-found')
    expect(decideRateDay({ ...base, date: '2026-12-01', hasData: false })).toBe('not-found')
  })
  it('gold and dollar never get the pending page', () => {
    expect(decideRateDay({ ...base, familyKey: 'gold', date: '2026-12-16', hasData: false })).toBe('not-found')
    expect(decideRateDay({ ...base, familyKey: 'usd-pkr', date: '2026-12-16', hasData: false })).toBe('not-found')
  })
  it('once the 16th has data, the 1st becomes the pending date and the 16th is a data page', () => {
    const later = new Date('2026-12-16T10:00:00Z')
    const have = ['2026-12-16']
    expect(decideRateDay({ familyKey: 'petrol', now: later, datesWithData: have, date: '2026-12-16', hasData: true })).toBe('data')
    expect(decideRateDay({ familyKey: 'petrol', now: later, datesWithData: have, date: '2027-01-01', hasData: false })).toBe('next-review')
  })
})
