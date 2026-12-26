import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { CityLinks, MethodNote } from '@/components/ramadan/RamadanParts'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { longDay, shortDay, weekday } from '@/lib/pk-dates-2027'
import { formatClock } from '@/lib/prayer-times'
import { eidDays, fastTimes, firstFasts, night27, RAMADAN_CITIES, RAMADAN_MOON_EVENING, RAMADAN_PATH, RAMADAN_SOURCE, RAMADAN_START, RAMADAN_UPDATED, ramadanCityName, ramadanCityPath } from '@/lib/ramadan-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 3600

const starts = firstFasts()
const first = starts[0]!
const firstShort = starts.map(shortDay).join(' or ')
const either = (days: string[]) => days.map(longDay).join(' or ')

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'Ramadan Calendar 2027 Pakistan: Sehri and Iftar Times',
    description: `Ramadan 2027 in Pakistan starts on ${firstShort}${RAMADAN_START ? '' : ', depending on the moon'}. Sehri and iftar times for the first fast in ${RAMADAN_CITIES.length + 1} cities, with a full 30-day table for each.`,
    enPath: RAMADAN_PATH,
    absoluteTitle: true,
  })
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), RAMADAN_PATH)
  const answer = RAMADAN_START
    ? `The first fast of Ramadan 2027 in Pakistan is ${longDay(RAMADAN_START)}.`
    : `The first fast of Ramadan 2027 in Pakistan will be ${longDay(first)} if the moon is seen on the evening of ${shortDay(RAMADAN_MOON_EVENING)}, otherwise ${longDay(starts[1]!)}.`
  const faqs = [
    { q: 'Pehla roza kab hai 2027 mein?', a: RAMADAN_START ? `Pakistan mein pehla roza ${longDay(RAMADAN_START)} ko hai.` : `Pakistan mein pehla roza ${starts.map(shortDay).join(' ya ')} 2027 ko hoga. Faisla ${shortDay(RAMADAN_MOON_EVENING)} ki shaam chand dekh kar Ruet-e-Hilal Committee karegi.` },
    { q: 'When is Eid ul-Fitr 2027 in Pakistan?', a: `Between ${shortDay(eidDays()[0]!)} and ${shortDay(eidDays().at(-1)!)} 2027. It depends on the first fast and on whether the month has 29 or 30 days.` },
    { q: 'Which night is Shab e Qadr in 2027?', a: `The 27th night, which many people in Pakistan keep, begins at sunset on ${either(night27())}. The odd nights of the last ten days are all looked for.` },
    { q: 'Why do sehri and iftar times differ between cities?', a: 'Sunrise and sunset move from east to west, and the length of the day changes from south to north. Lahore opens its fast well before Karachi.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Ramadan calendar 2027', url: RAMADAN_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Ramadan calendar 2027 Pakistan: sehri and iftar times</h1>
          <p className="max-w-[720px] text-lg">{answer} Pick your city for the full 30-day table.</p>
          <DeskLine date={RAMADAN_UPDATED} source="a second calculation by AlAdhan with the same Karachi method" />
          <WhatsAppShare fact={`Ramzan 2027: pehla roza ${starts.map(shortDay).join(' ya ')}. Har shehar ke sehri aur iftar ke auqaat`} path={RAMADAN_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Full calendar for your city</h2>
          <CityLinks />
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">
            Sehri and iftar on {weekday(first)}, {shortDay(first)}
          </h2>
          <p className="mt-1 text-fg-muted">{RAMADAN_START ? 'The first fast.' : `The expected first fast. On ${shortDay(starts[1]!)} the times are within a minute of these.`}</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">City</th>
                  <th className="py-2 pe-4 text-start">Sehri ends</th>
                  <th className="py-2 pe-4 text-start">Iftar</th>
                  <th className="py-2 text-start">Length</th>
                </tr>
              </thead>
              <tbody>
                {RAMADAN_CITIES.map((c) => {
                  const t = fastTimes(c, first)
                  return (
                    <tr key={c.slug} className="border-b border-border">
                      <td className="py-2 pe-4">
                        <Link href={ramadanCityPath(c.slug)} className="font-semibold underline">
                          {ramadanCityName(c)}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap py-2 pe-4">{formatClock(t.sehri)}</td>
                      <td className="whitespace-nowrap py-2 pe-4">{formatClock(t.iftar)}</td>
                      <td className="whitespace-nowrap py-2">
                        {Math.floor(t.length / 60)} h {t.length % 60} min
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Dates to know</h2>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            <li>
              Moon sighting: {longDay(RAMADAN_MOON_EVENING)}.
              {RAMADAN_START ? '' : (
                <>
                  {' '}
                  The new moon is born at 8:56 pm the evening before, so the crescent would be about 21 hours old at sunset (
                  <a href={RAMADAN_SOURCE.url} rel="noopener nofollow" className="underline">
                    {RAMADAN_SOURCE.name}
                  </a>
                  , citing Pakistan Meteorological Department data). The Ruet-e-Hilal Committee makes the announcement.
                </>
              )}
            </li>
            <li>First fast: {either(starts)}.</li>
            <li>27th night: begins at sunset on {either(night27())}.</li>
            <li>
              Eid ul-Fitr: between {shortDay(eidDays()[0]!)} and {shortDay(eidDays().at(-1)!)}. See the{' '}
              <Link href="/public-holidays-2027-pakistan" className="font-semibold underline">
                public holidays 2027 in Pakistan
              </Link>
              .
            </li>
            <li>
              Before Ramadan:{' '}
              <Link href="/shab-e-meraj-shab-e-barat-2027" className="font-semibold underline">
                Shab e Meraj and Shab e Barat 2027 dates
              </Link>
              .
            </li>
          </ul>
        </section>
        <MethodNote />
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
