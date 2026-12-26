import Link from 'next/link'
import type { ReactNode } from 'react'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { BASANT_PATH, basantToday, FORMS, karachiDay, LINKS, NO_FLY, READ_ON, REGISTER } from '@/lib/basant-2027'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { shortDay } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 3600

const rs = (n: number) => `Rs ${n.toLocaleString('en-US')}`
const checked = `${shortDay(READ_ON)} 2026`

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'Basant 2027 Lahore: Date, Registration, Fee and Rules',
    description: `Basant 2027 in Lahore is on 12, 13 and 14 March. Kites go on sale from 10 February. Which registration forms are open, the Rs 1,000 fee, allowed kite sizes and no-fly areas, checked ${checked}.`,
    enPath: BASANT_PATH,
    absoluteTitle: true,
  })
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} rel="noopener" className="underline">
      {children}
    </a>
  )
}

function H({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-xl font-bold">{children}</h2>
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-[0.95rem]">
        <thead>
          <tr className="border-b border-border text-fg-muted">
            {head.map((h) => (
              <th key={h} className="py-2 pe-4 text-start">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border align-top">
              {r.map((c, j) => (
                <td key={j} className={`py-2 pe-4 ${j === 0 ? 'font-semibold' : ''}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), BASANT_PATH)
  const openForms = FORMS.filter((f) => f.open).map((f) => f.who.replace(/ \(.*/, '').toLowerCase())
  const faqs = [
    { q: 'Basant 2027 kab hai?', a: '12, 13 aur 14 March 2027, yani Jumma se Itwar tak, sirf Lahore zila mein. Yeh tareekh Deputy Commissioner Lahore ke 23 October 2026 ke notification mein hai.' },
    { q: 'When can I buy kites for Basant 2027?', a: 'From 10 February to 14 March 2027, and only from a seller registered with the Deputy Commissioner.' },
    { q: 'How much is the Basant registration fee?', a: 'Rs 1,000 each for a manufacturer, trader or seller, and Rs 5,000 for a kite flying association. The fee is not refundable, registration lasts one year, and each category needs its own application and fee.' },
    { q: 'Do I need to register to fly a kite from my own roof?', a: `The portal asks makers, traders, sellers and associations to register, and has a separate form for commercial rooftops. We found no registration form for a private home on ${checked}. The roof must still be safe, and the owner is responsible for any injury there.` },
    { q: 'Is Basant allowed in other cities of Punjab?', a: 'This notification covers Lahore district only. Each Deputy Commissioner has to notify a district separately.' },
    { q: 'Is a safety rod required on a motorcycle?', a: 'Yes. In Lahore during permitted kite flying a motorcycle needs a flexible front rod at least one metre high, with or without a passenger.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Basant 2027 Lahore', url: BASANT_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Basant 2027 Lahore: date, registration and rules</h1>
          <p className="max-w-[720px] text-lg">
            Basant 2027 in Lahore is on <strong>Friday 12, Saturday 13 and Sunday 14 March 2027</strong>. {basantToday(karachiDay())}
          </p>
          <DeskLine date={READ_ON} source="the Deputy Commissioner Lahore's notification of 23 October 2026 and the Basant portal" />
          <WhatsAppShare fact="Basant 2027 Lahore: 12, 13 aur 14 March. Patang aur dor ki farokht 10 February se" path={BASANT_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <H>Basant 2027 dates</H>
          <Table
            head={['What', 'From', 'To']}
            rows={[
              ['Making kites and string (registered makers)', '5 September 2026', '14 March 2027'],
              ['Trade: buying from makers, transport, storage', '1 February 2027', '14 March 2027'],
              ['Sale to the public (registered sellers only)', '10 February 2027', '14 March 2027'],
              ['Kite flying', '12 March 2027', '14 March 2027'],
            ]}
          />
          <p className="mt-3">
            Source: <Out href={LINKS.notification}>notification No. ADC (MS)2026/1017, Deputy Commissioner Lahore</Out>. The portal&apos;s <Out href={LINKS.conduct}>code of conduct</Out> gives 12 to 14 March, marked tentative, for buying and selling too. The two official texts differ, and the signed notification is the one with the full schedule.
          </p>
        </section>
        <section>
          <H>Basant registration: which forms are open</H>
          <p className="mt-2">
            We opened every form on {checked}. The {openForms.slice(0, -1).join(', ')} and {openForms.at(-1)} forms were taking applications. The others answered that applications are closed for now.
          </p>
          <Table
            head={['Who', 'What it is for', 'Fee', `Form on ${shortDay(READ_ON)}`]}
            rows={FORMS.map((f) => [f.who, f.need, f.fee ? rs(f.fee) : 'Not stated on the portal', <Out key={f.url} href={f.url}>{f.open ? 'Open' : 'Closed for now'}</Out>])}
          />
          <ul className="mt-3 list-disc space-y-2 ps-5">
            <li>Applications go through eBiz Punjab, from the links above or from <Out href={LINKS.portal}>basant.punjab.gov.pk</Out>.</li>
            <li>The forms ask for a recent passport-size photograph and both sides of a valid CNIC. The portal also lists proof of the business address and the fee receipt.</li>
            <li>The Deputy Commissioner decides within 10 days, and the certificate must be displayed at the shop (<Out href={LINKS.faqs}>portal FAQ</Out>).</li>
            <li>Helpline: <a href="tel:080002345" className="underline">0800-02345</a>.</li>
          </ul>
        </section>
        <section>
          <H>Who is registered so far</H>
          <p className="mt-2">
            The <Out href={LINKS.register}>public register</Out> had {REGISTER.total.toLocaleString('en-US')} approved businesses on {checked}. All of them were manufacturers. No seller, trader or association was on it yet, so check the register again before you buy in February.
          </p>
          <Table head={['Area', 'Approved kite makers']} rows={REGISTER.areas.map((a) => [a.area, a.makers.toLocaleString('en-US')])} />
          <p className="mt-2 text-sm text-fg-muted">Counted by Zaviya from the register, {checked}.</p>
        </section>
        <section>
          <H>Allowed kites and string</H>
          <Table
            head={['Item', 'Limit']}
            rows={[
              ['Patang', 'Up to 35 inches wide and 30 inches long (4.5 githi)'],
              ['Gudda', 'Up to 40 inches wide and 34 inches long (1.5 tawa)'],
              ['Dor (string)', 'Cotton, at most 9 threads, at least 28 count, wound as a pinna (ball)'],
              ['Maanjha', 'Only laundry starch, rice flour and fine glass powder of 350 mesh or finer'],
              ['Banned', 'Charkhi, metal wire, nylon or plastic cord (tandi), sharp maanjha, chemicals and hardeners'],
            ]}
          />
          <p className="mt-3">Each pinna must carry a QR code, so scan it before you pay.</p>
        </section>
        <section>
          <H>No-fly areas near Lahore airport</H>
          <p className="mt-2">Kite flying is not allowed in these places, even on 12 to 14 March:</p>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            <li>Landing path: {NO_FLY.landing.join(', ')}.</li>
            <li>Take-off path: {NO_FLY.takeOff.join(', ')}.</li>
          </ul>
        </section>
        <section>
          <H>Rooftops and motorcycles</H>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            <li>Roofs used for Basant need safety walls at least 3.5 feet high by 31 December 2026, according to <Out href={LINKS.walls}>Pakistan Today&apos;s report of the Home Department statement</Out>. Unsafe roofs may not be used.</li>
            <li>The owner or manager of the roof is personally responsible for any injury there. Aerial firing and loud music are banned (<Out href={LINKS.conduct}>code of conduct</Out>).</li>
            <li>A motorcycle needs a flexible, non-metallic safety rod at the front, at least one metre high and firmly fixed, without sharp edges (<Out href={LINKS.regulations}>Punjab Kite Flying Regulations 2025</Out>).</li>
          </ul>
        </section>
        <section>
          <H>Fines and jail terms</H>
          <Table
            head={['Offence', 'Reported punishment']}
            rows={[
              ['Flying a kite outside the permission', '3 to 5 years, a fine of up to Rs 2 million, or both'],
              ['Making or selling banned kites or string', '5 to 7 years, a fine of up to Rs 5 million, or both'],
              ['Business without registration', 'Up to 5 years and a fine of up to Rs 500,000'],
              ['Child under 18', 'Rs 50,000 the first time, Rs 100,000 after that; parents pay if the child cannot'],
            ]}
          />
          <p className="mt-3">
            From press reports of the 2025 law: <Out href={LINKS.tribuneAct}>Express Tribune on the Act</Out>, <Out href={LINKS.tribuneOrdinance}>Express Tribune on the ordinance</Out> and <Out href={LINKS.dawn}>Dawn</Out>. We have not compared them with the printed Act.
          </p>
        </section>
        <section>
          <H>Aasan alfaaz mein</H>
          <p className="mt-2">
            Basant 12, 13 aur 14 March 2027 ko sirf Lahore mein hai. Patang aur dor 10 February se milegi, aur sirf registered dukaan se. Dukaan, trader aur banane wale ki registration fee Rs 1,000 hai. Charkhi, nylon aur dhaat ki dor mana hai. Motorcycle par agay safety rod lagwana zaroori hai.
          </p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/public-holidays-2027-pakistan" className="font-bold underline">
            Public holidays 2027 in Pakistan
          </Link>
          {' · '}
          <Link href="/school-closed-tomorrow-pakistan" className="font-bold underline">
            Is school closed tomorrow?
          </Link>
          {' · '}
          <Link href="/weather/lahore" className="font-bold underline">
            Lahore weather
          </Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
