import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { BankDayAnswer } from '@/components/data/BankDayAnswer'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { bankAnswer, bankDays, BANKS, BANKS_PATH, BANKS_READ_ON, BANKS_UPDATED, nextBankHolidays, SATURDAY_LISTS, SBP_HOURS } from '@/lib/bank-days'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { longDay, NEW_YEAR_STORY } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { pktDate } from '@/lib/web-stories'

export const revalidate = 300

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'Are Banks Open Today in Pakistan? Tomorrow and Bank Timings',
    description: 'Is the bank open today or tomorrow in Pakistan? The next 7 days, State Bank holidays, Saturday branches, and timings of Meezan, Allied, BOP, Bank AL Habib and more.',
    enPath: BANKS_PATH,
    absoluteTitle: true,
  })
}

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} rel="noopener nofollow" className="underline">
    {children}
  </a>
)

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), BANKS_PATH)
  const today = pktDate(new Date())
  const days = bankDays(today)
  const holidays = nextBankHolidays(today)
  const faqs = [
    { q: 'Is the bank open tomorrow in Pakistan?', a: bankAnswer(days[1]!) },
    { q: 'Are banks open on Saturday in Pakistan?', a: 'Only selected branches. The State Bank lets banks open some branches in big cities and business areas on Saturday, and each bank lists them on its website. Hours are shorter, for example 10:00 am to 2:00 pm at Bank of Punjab and 10:30 am to 3:30 pm at Meezan Bank.' },
    { q: 'What is the bank timing on Friday?', a: 'Most banks open at 9:00 am, break for prayers from 1:00 to 2:30 pm, and close between 5:00 and 6:00 pm. Check the table for your bank.' },
    { q: 'Are bank timings the same in Lahore, Karachi and Islamabad?', a: 'The banks in our table print one timetable for the whole country, not one per city. Some branches keep longer hours, so check your own branch.' },
    { q: 'Do ATMs and banking apps work when banks are closed?', a: 'ATMs, mobile apps and internet banking are meant to work on holidays too. Cheques are not cleared on a bank holiday.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Banks open today', url: BANKS_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Are banks open today in Pakistan?</h1>
          <BankDayAnswer days={days} labels={Object.fromEntries(days.map((d) => [d.day, longDay(d.day)]))} />
          <DeskLine date={BANKS_UPDATED} source="State Bank notices and the banks' own websites" />
          <WhatsAppShare fact={`Bank khula hai? ${bankAnswer(days[0]!)}`} path={BANKS_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Banks open or closed: the next days</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">Day</th>
                  <th className="py-2 pe-4 text-start">Banks</th>
                  <th className="py-2 text-start">Why</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.day} className="border-b border-border align-top">
                    <td className="py-2 pe-4 font-semibold">{longDay(d.day)}</td>
                    <td className="py-2 pe-4">{d.word}</td>
                    <td className="py-2 text-fg-muted">
                      {d.why}.{d.source && <> Source: <Out href={d.source.url}>{d.source.name}</Out>.</>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {today <= '2027-01-01' && (
            <p className="mt-3">
              More on the new year:{' '}
              <Link href={NEW_YEAR_STORY} className="font-bold underline">
                1 January 2027 bank holiday and what is open
              </Link>
              .
            </p>
          )}
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Bank timings in Pakistan, bank by bank</h2>
          <p className="mt-2">Hours for customers, as each bank prints them on its own website. We read them on {longDay(BANKS_READ_ON)}.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">Bank</th>
                  <th className="py-2 pe-4 text-start">Monday to Thursday</th>
                  <th className="py-2 pe-4 text-start">Friday</th>
                  <th className="py-2 text-start">Saturday</th>
                </tr>
              </thead>
              <tbody>
                {BANKS.map((b) => (
                  <tr key={b.bank} className="border-b border-border align-top">
                    <td className="py-2 pe-4 font-semibold">
                      <Out href={b.url}>{b.bank}</Out>
                      {b.note && <span className="block text-sm font-normal text-fg-muted">{b.note}</span>}
                    </td>
                    <td className="py-2 pe-4">{b.monThu}</td>
                    <td className="py-2 pe-4">{b.friday}</td>
                    <td className="py-2">{b.saturday}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            The State Bank does not fix one closing time. Banks set their own hours, and must at least match the counters of the State Bank&apos;s field offices (<Out href={SBP_HOURS.url}>{SBP_HOURS.name}</Out>). Hours are shorter in Ramazan.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Which bank branches are open on Saturday?</h2>
          <p className="mt-2">Most branches are closed on Saturday. Find your branch in the bank&apos;s own list before you go:</p>
          <ul className="mt-3 list-disc space-y-1 ps-5">
            {SATURDAY_LISTS.map((s) => (
              <li key={s.bank}>
                <Out href={s.url}>{s.bank} Saturday branches</Out>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Next bank holidays on a weekday</h2>
          <ul className="mt-3 space-y-2">
            {holidays.map((h) => (
              <li key={h.day}>
                <span className="font-bold">{longDay(h.day)}:</span> {h.name}
                {h.sure ? ' (State Bank notice issued)' : ' (expected, no notice yet)'}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Aasan alfaaz mein</h2>
          <p className="mt-2">Bank Peer se Jumme tak khulte hain, subah 9 baje se. Hafte ko sirf kuch branches khulti hain aur Itwar ko bank band hote hain. Jumme ko namaz ka lamba waqfa hota hai, is liye 1 baje se pehle ya 2:30 ke baad jayen.</p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/public-holidays-2027-pakistan" className="font-bold underline">
            Public holidays 2027 Pakistan
          </Link>
          {' · '}
          <Link href="/school-closed-tomorrow-pakistan" className="font-bold underline">
            Is school closed tomorrow?
          </Link>
          {' · '}
          <Link href="/prize-bond-schedule" className="font-bold underline">
            Prize bond schedule 2027
          </Link>
          {' · '}
          <Link href="/sbp-policy-rate" className="font-bold underline">
            State Bank policy rate
          </Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
