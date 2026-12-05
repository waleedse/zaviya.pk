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
  return buildPageMetadata({
    locale: 'en',
    // 5 Dec 2026 autocomplete pk: "winter vacation 2026 punjab", "... notification 2026 punjab", "college winter vacation 2026 punjab"
    title: `Winter Vacation 2026 ${r.name}: Notification and Dates for Schools and Colleges`,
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
