import { ClosuresPage } from '@/components/vacations/VacationPages'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { getClosures, getVacations } from '@/lib/results-data'
import { buildPageMetadata } from '@/lib/seo'
import { closuresPath } from '@/lib/vacations'
import { pktDate } from '@/lib/web-stories'

export const revalidate = 300

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'Is School Closed Tomorrow? Punjab, Sindh, KP Holiday Notification',
    description: 'Tomorrow holiday for schools in Punjab, Sindh, KP, Balochistan and Islamabad: winter vacation, smog closure or public holiday, with the date schools reopen.',
    enPath: closuresPath(),
  })
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), closuresPath())
  const [closures, vacations] = await Promise.all([getClosures(), getVacations()])
  return <ClosuresPage closures={closures} vacations={vacations} today={pktDate(new Date())} />
}
