import { notFound } from 'next/navigation'
import { RateDayPage, RateHistoryPage } from '@/components/data/RateDayPage'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { dayDescription, dayTitle, isRateDate, rateDayPath, rateFamilyBySlug, rateHistoryPath } from '@/lib/rate-history'
import { getRateDay, getRateDays } from '@/lib/rate-history-data'
import { buildPageMetadata } from '@/lib/seo'
import { formatRs } from '@/lib/rate-history'
import { NextReviewPage } from '@/components/data/NextReviewPage'
import { decideRateDay, nextReviewFacts, nextReviewFirstLine, nextReviewTitle, nextReviewUpdatedAt, type NextReviewFacts } from '@/lib/petrol-next-review'

/** Facts of the pending next-review page when this family/date is the one served without data, else null (404). */
async function pendingFacts(family: NonNullable<ReturnType<typeof rateFamilyBySlug>>, date: string): Promise<NextReviewFacts | null> {
  const days = await getRateDays(family)
  const decision = decideRateDay({ familyKey: family.key, date, hasData: false, now: new Date(), datesWithData: days.map((d) => d.date) })
  if (decision !== 'next-review') return null
  const latest = days.find((d) => d.headline !== null)
  const diesel = latest ? (await getRateDay(family, latest.date)).find((r) => r.series === 'hsd')?.close : undefined
  return nextReviewFacts(date, days, diesel)
}

/** Shared by the three /<rate page>/<date> routes. Unknown dates and days without data are 404, except the petrol family's next review date. */
export async function rateDayMetadata(slug: string, p: { locale: string; date: string }) {
  const family = rateFamilyBySlug(slug)
  if (!family || !isRateDate(p.date)) return {}
  const rows = await getRateDay(family, p.date)
  if (!rows.length) {
    const facts = await pendingFacts(family, p.date)
    if (!facts) return {}
    return buildPageMetadata({
      locale: 'en',
      title: nextReviewTitle(p.date),
      description: nextReviewFirstLine(facts, formatRs).slice(0, 300),
      enPath: rateDayPath(family, p.date),
      absoluteTitle: true,
      type: 'article',
      modifiedTime: nextReviewUpdatedAt(facts),
    })
  }
  return buildPageMetadata({
    locale: 'en',
    title: dayTitle(family, p.date, rows),
    description: dayDescription(family, p.date, rows),
    enPath: rateDayPath(family, p.date),
  })
}

export async function renderRateDayPage(slug: string, p: { locale: string; date: string }) {
  const family = rateFamilyBySlug(slug)
  if (!family || !isRateDate(p.date)) notFound()
  englishOnly(parseLocale(p.locale), rateDayPath(family, p.date))
  const [rows, days] = await Promise.all([getRateDay(family, p.date), getRateDays(family)])
  if (!rows.length) {
    const facts = await pendingFacts(family, p.date)
    if (!facts) notFound()
    return <NextReviewPage family={family} facts={facts} />
  }
  const prev = days.map((d) => d.date).find((d) => d < p.date)
  const previousRows = prev ? await getRateDay(family, prev) : []
  return <RateDayPage family={family} date={p.date} rows={rows} days={days} previousRows={previousRows} />
}

export async function rateHistoryMetadata(slug: string, p: { locale: string }) {
  const family = rateFamilyBySlug(slug)
  if (!family) return {}
  return buildPageMetadata({
    locale: 'en',
    title: `${family.noun} history in Pakistan: day by day`,
    description: `Every day Zaviya has recorded the ${family.noun.toLowerCase()} in Pakistan, newest first.`,
    enPath: rateHistoryPath(family),
  })
}

export async function renderRateHistoryPage(slug: string, p: { locale: string }) {
  const family = rateFamilyBySlug(slug)
  if (!family) notFound()
  englishOnly(parseLocale(p.locale), rateHistoryPath(family))
  return <RateHistoryPage family={family} days={await getRateDays(family)} />
}
