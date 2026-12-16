import { notFound } from 'next/navigation'
import { VacationRegionPage } from '@/components/vacations/VacationPages'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { getClosures, getVacations } from '@/lib/results-data'
import { buildPageMetadata } from '@/lib/seo'
import { SEASON, vacationRegionBySlug, vacationRegionPath } from '@/lib/vacations'
import { pktDate } from '@/lib/web-stories'

export const revalidate = 300

export async function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ locale: string; region: string }> }

export async function generateMetadata({ params }: Props) {
  const r = vacationRegionBySlug((await params).region)
  if (!r) return {}
  const v = (await getVacations()).find((x) => x.region === r.slug)
  const short = r.slug === 'kp' ? 'KPK' : r.name
  const day = (d: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(`${d}T12:00:00Z`))
  // 8 Dec 2026 SEO audit: titles were 75-88 chars (cut in Google). Keyword first ("winter vacation islamabad 2026", "winter vacation kpk 2026"),
  // then the answer when notified, all within ~60 chars. 16 Dec: say 'Reported' until the official notice is in (Islamabad title said 'Notified' on a press report).
  const title =
    v && v.status !== 'not_announced' && v.startDate && v.endDate
      ? `Winter Vacation ${short} 2026: ${day(v.startDate)} to ${day(v.endDate)} (${v.status === 'notified' ? 'Notified' : 'Reported'})`
      : `Winter Vacation ${short} 2026: Dates and Notification Status`
  return buildPageMetadata({
    locale: 'en',
    title,
    description: `${r.name} winter vacation 2026-27: start and end date from the notification, schools and colleges, any extension, last year's break and smog closures.`,
    enPath: vacationRegionPath(r.slug),
  })
}

export default async function Page({ params }: Props) {
  const p = await params
  const region = vacationRegionBySlug(p.region)
  if (!region) notFound()
  englishOnly(parseLocale(p.locale), vacationRegionPath(region.slug))
  const [vacations, closures] = await Promise.all([getVacations(), getClosures()])
  const v = vacations.find((x) => x.region === region.slug) ?? { region: region.slug, status: 'not_announced' as const }
  return <VacationRegionPage region={region} v={v} closures={closures} today={pktDate(new Date())} />
}
