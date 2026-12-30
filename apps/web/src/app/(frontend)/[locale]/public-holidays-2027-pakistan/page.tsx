import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { BANK_HOLIDAY_JAN, HOLIDAY_LIST, HOLIDAYS_2027, HOLIDAYS_UPDATED, longDay, longWeekends, NEW_YEAR_STORY, shortDay, SOURCES, weekday, type Holiday } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 3600

const PATH = '/public-holidays-2027-pakistan'
const range = (h: Pick<Holiday, 'start' | 'end'>) => (h.start === h.end ? longDay(h.start) : `${weekday(h.start)}, ${shortDay(h.start)} to ${longDay(h.end)}`)
const status = (h: Holiday) => (h.status === 'notified' ? 'Notified' : h.kind === 'moon' ? 'Expected, depends on the moon' : 'Expected, same date every year')

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: `Public Holidays 2027 Pakistan: ${HOLIDAY_LIST ? 'Official' : 'Expected'} List and Long Weekends`,
    description: `Public holidays 2027 in Pakistan with day and date: Kashmir Day, Eid ul-Fitr, Pakistan Day, Eid ul-Azha, Ashura and more, plus every long weekend. ${HOLIDAY_LIST ? 'From the Cabinet Division list.' : 'The Cabinet Division list for 2027 is not out yet.'}`,
    enPath: PATH,
    absoluteTitle: true,
  })
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), PATH)
  const weekends = longWeekends()
  const onWeekend = HOLIDAYS_2027.filter((h) => h.start === h.end && /^S/.test(weekday(h.start)))
  const faqs = [
    { q: 'Has the government announced the public holidays for 2027?', a: HOLIDAY_LIST ? `Yes, the Cabinet Division list is dated ${longDay(HOLIDAY_LIST.date)}.` : 'Not yet, as of 29 December 2026. The 2026 list was issued on 19 January 2026, so the 2027 list is likely in January 2027. Until then the dates here are expected dates.' },
    { q: 'When is Eid ul-Fitr 2027 in Pakistan?', a: 'Expected on Wednesday 10 March 2027. The moon decides, so it can be a day earlier or later.' },
    { q: 'When is Eid ul-Azha 2027 in Pakistan?', a: 'Expected on Monday 17 May 2027, with holidays likely to Wednesday 19 May. The moon decides, so it can be a day earlier or later.' },
    { q: 'Is 9 November 2027 a public holiday?', a: 'Iqbal Day was a public holiday on the 2026 list. In 2027 it falls on a Tuesday; the new list will confirm it.' },
    { q: 'Which 2027 holidays fall on a weekend?', a: `${onWeekend.map((h) => `${h.name} (${longDay(h.start)})`).join(', ')}.` },
    { q: 'Is 1 January 2027 a public holiday in Pakistan?', a: 'No. It was not on the 2026 list, and offices normally work. Banks are closed to customers that day: the State Bank declared it a bank holiday on 29 December 2026.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Public holidays 2027', url: PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Public holidays 2027 in Pakistan</h1>
          <p className="max-w-[720px] text-lg">
            {HOLIDAY_LIST ? 'This is the Cabinet Division list for 2027.' : 'The Cabinet Division has not issued the 2027 list yet. These are the expected dates, based on the 2026 list.'} The first is Kashmir Solidarity Day on Friday 5 February 2027, a three-day weekend for offices closed on Saturday.
          </p>
          <DeskLine date={HOLIDAYS_UPDATED} source="the government's 2026 holiday list" />
          <WhatsAppShare fact="Pakistan public holidays 2027: poori list aur long weekends" path={PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Public holidays 2027: list with days and dates</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">Holiday</th>
                  <th className="py-2 pe-4 text-start">Day and date</th>
                  <th className="py-2 text-start">Status</th>
                </tr>
              </thead>
              <tbody>
                {HOLIDAYS_2027.map((h) => (
                  <tr key={h.name} className="border-b border-border align-top">
                    <td className="py-2 pe-4 font-semibold">{h.name}</td>
                    <td className="py-2 pe-4">{range(h)}</td>
                    <td className="py-2 text-fg-muted">{status(h)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            26 December was a holiday for Christian employees only on the 2026 list. Source for the 2026 list:{' '}
            <a href={SOURCES.holidays2026.url} rel="noopener nofollow" className="underline">
              {SOURCES.holidays2026.name}
            </a>
            . Islamic dates are calendar estimates for Pakistan; the Ruet-e-Hilal Committee decides.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Is 1 January 2027 a holiday?</h2>
          <p className="mt-2">
            No, 1 January is not a public holiday in Pakistan. It is a Friday and offices normally work. Banks are closed to customers that day, because the State Bank declared a bank holiday in{' '}
            <a href={BANK_HOLIDAY_JAN.url} rel="noopener nofollow" className="underline">
              {BANK_HOLIDAY_JAN.name}
            </a>
            . See{' '}
            <Link href={NEW_YEAR_STORY} className="font-bold underline">
              1 January 2027: banks, schools and offices
            </Link>
            .
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Long weekends in 2027</h2>
          <p className="mt-2">For offices and schools closed on Saturday and Sunday.</p>
          <ul className="mt-3 space-y-2">
            {weekends.map((w) => (
              <li key={w.h.name}>
                <span className="font-bold">{w.days} days:</span> {w.h.name}, {weekday(w.start)} {shortDay(w.start)} to {weekday(w.end)} {shortDay(w.end)}
                {w.h.kind === 'moon' ? ' (if the moon keeps to the calendar)' : ''}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Holidays lost to a weekend</h2>
          <p className="mt-2">{onWeekend.map((h) => `${h.name} (${weekday(h.start)})`).join(', ')}. No extra day off is given unless the government announces one.</p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Aasan alfaaz mein</h2>
          <p className="mt-2">2027 ki sarkari chuttiyon ki list abhi jari nahi hui. Kashmir Day Jumma 5 February ko hai, Choti Eid 10 March ke qareeb, aur Bari Eid 17 May ke qareeb. Eid ki tareekhein chand par hain.</p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/school-closed-tomorrow-pakistan" className="font-bold underline">
            Is school closed tomorrow?
          </Link>
          {' · '}
          <Link href="/banks-open-today-pakistan" className="font-bold underline">
            Are banks open today or tomorrow?
          </Link>
          {' · '}
          <Link href="/basant-2027-lahore" className="font-bold underline">
            Basant 2027 Lahore date and rules
          </Link>
          {' · '}
          <Link href="/ramadan-calendar-2027-pakistan" className="font-bold underline">
            Ramadan calendar 2027 Pakistan
          </Link>
          {' · '}
          <Link href="/shab-e-meraj-shab-e-barat-2027" className="font-bold underline">
            Shab e Meraj and Shab e Barat 2027
          </Link>
          {' · '}
          <Link href="/prize-bond-schedule" className="font-bold underline">
            Prize bond schedule 2027
          </Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
