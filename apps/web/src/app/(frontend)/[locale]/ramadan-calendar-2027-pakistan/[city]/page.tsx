import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { CityLinks, FastTable, MethodNote } from '@/components/ramadan/RamadanParts'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { longDay, shortDay } from '@/lib/pk-dates-2027'
import { formatClock, PK_CITIES } from '@/lib/prayer-times'
import { fastRows, fastTimes, firstFasts, RAMADAN_CITIES, RAMADAN_INDEXED_CITIES, RAMADAN_MOON_EVENING, RAMADAN_PATH, RAMADAN_START, RAMADAN_UPDATED, ramadanCityName, ramadanCityPath } from '@/lib/ramadan-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 3600

type Props = { params: Promise<{ locale: string; city: string }> }

const starts = firstFasts()
const firstShort = starts.map(shortDay).join(' or ')

export function generateStaticParams() {
  return RAMADAN_CITIES.map((c) => ({ city: c.slug }))
}

export async function generateMetadata({ params }: Props) {
  const { city: slug } = await params
  const city = RAMADAN_CITIES.find((c) => c.slug === slug)
  if (!city) return {}
  const t = fastTimes(city, starts[0]!)
  return buildPageMetadata({
    locale: 'en',
    title: `Ramadan Calendar 2027 ${slug === 'islamabad' ? 'Islamabad, Rawalpindi' : city.en}: Sehri, Iftar Time`,
    description: `Ramadan 2027 timetable for ${ramadanCityName(city)}: on ${shortDay(starts[0]!)} sehri ends at ${formatClock(t.sehri)} and iftar is at ${formatClock(t.iftar)}. All 30 fasts, for a start on ${firstShort}.`,
    enPath: ramadanCityPath(slug),
    absoluteTitle: true,
    noindex: !RAMADAN_INDEXED_CITIES.includes(slug),
  })
}

export default async function Page({ params }: Props) {
  const { locale, city: slug } = await params
  englishOnly(parseLocale(locale), ramadanCityPath(slug))
  if (slug === 'rawalpindi') permanentRedirect(ramadanCityPath(slug))
  const city = RAMADAN_CITIES.find((c) => c.slug === slug)
  if (!city) notFound()
  const name = ramadanCityName(city)
  const rows = fastRows(city)
  const one = rows[0]!
  const last = rows[rows.length - 1]!
  const lengthOf = (r: { sehri: number; iftar: number }) => `${Math.floor((r.iftar - r.sehri) / 60)} hours ${(r.iftar - r.sehri) % 60} minutes`
  // Compare with the biggest other city, so each page says something only it can say
  const other = PK_CITIES.find((c) => c.slug === (slug === 'karachi' ? 'lahore' : 'karachi'))!
  const gap = fastTimes(city, one.date).iftar - fastTimes(other, one.date).iftar
  const gapText = gap === 0 ? `at the same minute as in ${other.en}` : `${Math.abs(gap)} minutes ${gap < 0 ? 'before' : 'after'} ${other.en}`
  const faqs = [
    { q: `${name} mein pehla roza kab hai?`, a: RAMADAN_START ? `${longDay(RAMADAN_START)} ko.` : `${starts.map(shortDay).join(' ya ')} 2027 ko. Faisla ${shortDay(RAMADAN_MOON_EVENING)} ki shaam chand dekh kar hoga.` },
    { q: `What is the first iftar time in ${name} in 2027?`, a: `${formatClock(one.iftar)} on ${longDay(one.date)}. That is ${gapText}.` },
    { q: `How long is the fast in ${name}?`, a: `${lengthOf(one)} on ${shortDay(one.date)}, growing to ${lengthOf(last)} on ${shortDay(last.date)}.` },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Ramadan calendar 2027', url: RAMADAN_PATH }, { name, url: ramadanCityPath(slug) }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Ramadan calendar 2027 {name}</h1>
          <p className="max-w-[720px] text-lg">
            On {longDay(one.date)}, sehri in {name} ends at <strong>{formatClock(one.sehri)}</strong> and iftar is at <strong>{formatClock(one.iftar)}</strong>.{' '}
            {RAMADAN_START ? 'That is the first fast.' : `The first fast is ${firstShort}: the moon is looked for on the evening of ${shortDay(RAMADAN_MOON_EVENING)}.`}
          </p>
          <DeskLine date={RAMADAN_UPDATED} source="a second calculation by AlAdhan with the same Karachi method" />
          <WhatsAppShare fact={`${name} Ramzan 2027 ka calendar: ${shortDay(one.date)} ko sehri ${formatClock(one.sehri)}, iftar ${formatClock(one.iftar)}`} path={ramadanCityPath(slug)} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Sehri and iftar time table, {name}</h2>
          {RAMADAN_START ? null : <p className="mt-1 text-fg-muted">The clock times belong to the date and will not change. Only the number of the fast depends on the moon.</p>}
          <FastTable city={city} />
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">What changes over the month</h2>
          <p className="mt-2">
            Sehri ends {one.sehri - last.sehri} minutes earlier on {shortDay(last.date)} than on {shortDay(one.date)}, and iftar comes {last.iftar - one.iftar} minutes later. The fast grows from {lengthOf(one)} to {lengthOf(last)}. On the first day {name} opens the fast {gapText}.
          </p>
        </section>
        <MethodNote />
        <section>
          <h2 className="font-display text-xl font-bold">Other cities</h2>
          <CityLinks current={slug} />
          <p className="mt-3">
            <Link href={RAMADAN_PATH} className="font-bold underline">
              Ramadan calendar 2027 for all of Pakistan
            </Link>
          </p>
        </section>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
