import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { DATES_UPDATED, longDay, RAJAB_START, SHABAN_MOON_EVENING, SHABAN_START, shabEBarat, shabEMeraj, shortDay, SOURCES, weekday } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 3600

const PATH = '/shab-e-meraj-shab-e-barat-2027'
const nights = shabEBarat()
const baratShort = nights.map((n) => shortDay(n.evening)).join(' or ')
const night = (n: { evening: string; day: string }) => `the night between ${longDay(n.evening)} and ${longDay(n.day)}`

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'Shab e Meraj 2027 and Shab e Barat 2027 Date in Pakistan',
    description: `Shab e Meraj 2027 in Pakistan is on the night of ${longDay(shabEMeraj.evening)}. Shab e Barat 2027 is on the night of ${baratShort}, ${SHABAN_START ? 'after the Shaban moon announcement' : `depending on the Shaban moon of ${shortDay(SHABAN_MOON_EVENING)}`}.`,
    enPath: PATH,
    absoluteTitle: true,
  })
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), PATH)
  const baratAnswer = SHABAN_START
    ? `Shab e Barat 2027 is on ${night(nights[0]!)}. 1 Shaban 1448 was ${longDay(SHABAN_START)}.`
    : `Shab e Barat 2027 is on the night of ${longDay(nights[0]!.evening)} if the Shaban moon is seen on ${shortDay(SHABAN_MOON_EVENING)}, otherwise on ${longDay(nights[1]!.evening)}.`
  const faqs = [
    { q: 'Shab e Meraj 2027 kab hai?', a: `${longDay(shabEMeraj.evening)} ki raat, yani 27 Rajab 1448. Rajab ka chand 10 December 2026 ko nazar aaya tha.` },
    { q: 'Shab e Barat 2027 kab hai?', a: SHABAN_START ? `${longDay(nights[0]!.evening)} ki raat (15 Shaban 1448).` : `${baratShort} ki raat. Faisla ${shortDay(SHABAN_MOON_EVENING)} ko Shaban ke chand se hoga.` },
    { q: 'Is the date of Shab e Meraj 2027 confirmed in Pakistan?', a: 'Yes. The Central Ruet-e-Hilal Committee announced the Rajab moon on 10 December 2026, so 1 Rajab was 11 December and the 27th night follows from it.' },
    { q: 'Is Shab e Meraj or Shab e Barat a public holiday in Pakistan?', a: 'Neither was on the Cabinet Division’s list of national public holidays for 2026. A province or a school can still announce its own day off.' },
    { q: 'Why does the night start on the evening before?', a: 'An Islamic day begins at sunset. The 27th of Rajab begins at sunset on the 5th of January and ends at sunset on the 6th.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Shab e Meraj and Shab e Barat 2027', url: PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Shab e Meraj 2027 and Shab e Barat 2027 date in Pakistan</h1>
          <p className="max-w-[720px] text-lg">
            Shab e Meraj 2027 is on the night of <strong>{longDay(shabEMeraj.evening)}</strong> (27 Rajab 1448). {baratAnswer}
          </p>
          <DeskLine date={DATES_UPDATED} source="the Ruet-e-Hilal Committee's Rajab announcement of 10 December 2026" />
          <WhatsAppShare fact={`Shab e Meraj 2027: ${longDay(shabEMeraj.evening)} ki raat. Shab e Barat 2027: ${baratShort} ki raat`} path={PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Both nights at a glance</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">Night</th>
                  <th className="py-2 pe-4 text-start">Islamic date</th>
                  <th className="py-2 pe-4 text-start">Begins at sunset on</th>
                  <th className="py-2 text-start">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border align-top">
                  <td className="py-2 pe-4 font-semibold">Shab e Meraj</td>
                  <td className="py-2 pe-4">27 Rajab 1448</td>
                  <td className="py-2 pe-4">{longDay(shabEMeraj.evening)}</td>
                  <td className="py-2">Confirmed by the Rajab moon</td>
                </tr>
                {nights.map((n, i) => (
                  <tr key={n.day} className="border-b border-border align-top">
                    <td className="py-2 pe-4 font-semibold">Shab e Barat</td>
                    <td className="py-2 pe-4">15 Shaban 1448</td>
                    <td className="py-2 pe-4">{longDay(n.evening)}</td>
                    <td className="py-2">{SHABAN_START ? 'Confirmed by the Shaban moon' : i === 0 ? `If the moon is seen on ${shortDay(SHABAN_MOON_EVENING)}` : `If the moon is not seen on ${shortDay(SHABAN_MOON_EVENING)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Which day to fast</h2>
          <p className="mt-2">
            People who fast after these nights do so on the day that follows: {longDay(shabEMeraj.day)} after Shab e Meraj, and {nights.map((n) => longDay(n.day)).join(' or ')} after Shab e Barat. Practice differs between schools of thought, so ask your own imam.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">How the dates are worked out</h2>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            <li>
              1 Rajab 1448 was {longDay(RAJAB_START)}, after the moon was announced the evening before (
              {SOURCES.rajab.map((s, i) => (
                <span key={s.url}>
                  {i ? ', ' : ''}
                  <a href={s.url} rel="noopener nofollow" className="underline">
                    {s.name}
                  </a>
                </span>
              ))}
              ). The 27th night therefore falls on {weekday(shabEMeraj.evening)}, {shortDay(shabEMeraj.evening)}.
            </li>
            <li>
              The Shaban moon is looked for on {longDay(SHABAN_MOON_EVENING)}, the 29th of Rajab. {SHABAN_START ? `It gave 1 Shaban on ${longDay(SHABAN_START)}.` : `1 Shaban is then ${shortDay(nights[0]!.starts)} or ${shortDay(nights[1]!.starts)}. We will put the announced date here that evening.`}
            </li>
            <li>Calendars for Saudi Arabia are often a day ahead of Pakistan, which is why some websites show other dates.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Aasan alfaaz mein</h2>
          <p className="mt-2">
            Shab e Meraj {shortDay(shabEMeraj.evening)} ki raat hai, yeh pakki tareekh hai. Shab e Barat {baratShort} ki raat hogi{SHABAN_START ? '.' : `, aur ${shortDay(SHABAN_MOON_EVENING)} ki shaam Shaban ka chand dekh kar pata chalega ke kaunsi.`}
          </p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/ramadan-calendar-2027-pakistan" className="font-bold underline">
            Ramadan calendar 2027 Pakistan
          </Link>
          {' · '}
          <Link href="/public-holidays-2027-pakistan" className="font-bold underline">
            Public holidays 2027 in Pakistan
          </Link>
          {' · '}
          <Link href="/namaz-timings" className="font-bold underline">
            Namaz timings today
          </Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
