import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { TollCalculator } from '@/components/data/TollCalculator'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { longDay } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { HIGHWAYS, M2_PER_KM, M2_UNTIL, MOTORWAYS, MTAG_STORY, rate, TOLL_PATH, TOLL_READ_ON, TOLL_SOURCES, type TollRoad, type Vehicle, VEHICLES } from '@/lib/toll-tax'
import { pktDate } from '@/lib/web-stories'

export const revalidate = 86400

const num = (n: number) => n.toLocaleString('en-US')
const rs = (n: number) => `Rs${num(n)}`

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: `Motorway Toll Tax List 2026-27: Lahore to Islamabad ${rs(rate('M-2', 'car')!)}`,
    description: 'Motorway toll tax in Pakistan for car, wagon, bus and truck: M-1, M-2, M-3, M-4, M-5, M-14 and Hazara, with a calculator. Rates from the NHA notifications of July 2026.',
    enPath: TOLL_PATH,
    absoluteTitle: true,
  })
}

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} rel="noopener nofollow" className="underline">
    {children}
  </a>
)

function RateTable({ roads, vehicles, first }: { roads: TollRoad[]; vehicles: Vehicle[]; first: string }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[640px] text-[0.95rem]">
        <thead>
          <tr className="border-b border-border text-fg-muted">
            <th className="py-2 pe-4 text-start">{first}</th>
            {vehicles.map((v) => (
              <th key={v} className="py-2 pe-4 text-end capitalize">
                {v}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {roads.map((r) => (
            <tr key={r.code} className="border-b border-border align-top">
              <td className="py-2 pe-4">
                <span className="font-semibold">{r.code}</span>
                <span className="block text-sm text-fg-muted">{r.name}</span>
              </td>
              {vehicles.map((v) => (
                <td key={v} className="py-2 pe-4 text-end tabular-nums">
                  {num(r.rates[v]!)}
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
  englishOnly(parseLocale((await params).locale), TOLL_PATH)
  const car = (code: string) => rate(code, 'car')!
  const m2Over = pktDate(new Date()) > M2_UNTIL
  const faqs = [
    { q: 'What is the toll tax from Lahore to Islamabad for a car?', a: `${rs(car('M-2'))} one way on the M-2 motorway, and ${rs(car('M-2') * 2)} both ways. The rate runs from 5 July 2026 to 23 April 2027.` },
    { q: 'What is the toll tax from Islamabad to Peshawar?', a: `${rs(car('M-1'))} one way for a car on the M-1 motorway.` },
    { q: 'What is the toll tax from Lahore to Peshawar by motorway?', a: `${rs(car('M-2') + car('M-1'))} for a car, one way: ${rs(car('M-2'))} for the M-2 and ${rs(car('M-1'))} for the M-1.` },
    { q: 'What is the toll tax on GT Road?', a: `A car pays ${rs(rate('National highways', 'car')!)} at each NHA toll plaza on a national highway. The total depends on how many plazas you pass.` },
    { q: 'What is the toll tax from Multan to Sukkur?', a: `${rs(car('M-5'))} one way for a car on the M-5 motorway.` },
    { q: 'Do I need an M-Tag on the motorway?', a: 'The motorways are moving to digital payment, and cash recharge of M-Tag at booths was due to end on 30 June 2026. Top up online before you travel.' },
  ]
  const all = VEHICLES.map((v) => v.id)
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Motorway toll tax', url: TOLL_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Motorway toll tax list 2026-27</h1>
          <p className="max-w-[720px] text-lg">
            A car pays <strong>{rs(car('M-2'))}</strong> one way from Lahore to Islamabad on the M-2, and {rs(car('M-1'))} from Islamabad to Peshawar on the M-1. Pick your road and vehicle for the exact toll.
          </p>
          <TollCalculator />
          <DeskLine date={TOLL_READ_ON} source="the National Highway Authority's toll notifications" />
          <WhatsAppShare fact={`Lahore se Islamabad motorway toll: car ${rs(car('M-2'))}. Baqi motorways ki list:`} path={TOLL_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Motorway toll tax by vehicle, one way</h2>
          <p className="mt-2">Rupees for the full length of each motorway. A wagon has up to 12 seats, a coaster 13 to 24. Truck means 2 or 3 axles, trailer an articulated truck.</p>
          <RateTable roads={MOTORWAYS} vehicles={all} first="Motorway" />
          <p className="mt-3 text-sm text-fg-muted">
            Sources: <Out href={TOLL_SOURCES.m2.url}>{TOLL_SOURCES.m2.name}</Out>, 5 July 2026, and <Out href={TOLL_SOURCES.all.url}>{TOLL_SOURCES.all.name}</Out>, in force from 10 July 2026. We checked the <Out href={TOLL_SOURCES.list.url}>{TOLL_SOURCES.list.name}</Out> on {longDay(TOLL_READ_ON)}: these were the newest notices there.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Lahore to Islamabad toll tax on the M-2</h2>
          <p className="mt-2">
            The M-2 has its own rates, because a company owned by the Frontier Works Organization runs it. NHA&apos;s notice raised them by 7% and fixes them from 5 July 2026 to {longDay(M2_UNTIL)}.
            {m2Over ? ' That period is over, so check the NHA page for the new rate before you travel.' : ''}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">Vehicle</th>
                  <th className="py-2 pe-4 text-end">One way</th>
                  <th className="py-2 pe-4 text-end">Both ways</th>
                  <th className="py-2 text-end">Per km</th>
                </tr>
              </thead>
              <tbody>
                {VEHICLES.map((v) => (
                  <tr key={v.id} className="border-b border-border">
                    <td className="py-2 pe-4 font-semibold">{v.label}</td>
                    <td className="py-2 pe-4 text-end tabular-nums">{rs(rate('M-2', v.id)!)}</td>
                    <td className="py-2 pe-4 text-end tabular-nums">{rs(rate('M-2', v.id)! * 2)}</td>
                    <td className="py-2 text-end tabular-nums">Rs{M2_PER_KM[v.id]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3">
            Leaving the M-2 on the way? Multiply your distance by the per km rate for a close estimate. For 100 km in a car that is about {rs(Math.round((100 * M2_PER_KM.car) / 10) * 10)}. The booth charges the exact amount.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Toll tax on GT Road and other highways</h2>
          <p className="mt-2">On a national highway you pay at each toll plaza you pass. The notification gives no separate coaster rate here.</p>
          <RateTable roads={HIGHWAYS} vehicles={['car', 'wagon', 'bus', 'truck', 'trailer']} first="Road" />
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Karachi to Hyderabad and Lahore to Sialkot</h2>
          <p className="mt-2">The M-9 (Karachi to Hyderabad) and the M-11 (Lahore to Sialkot) are not in these two NHA notices, so we do not print a rate for them.</p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">How to pay: M-Tag</h2>
          <p className="mt-2">
            Keep enough balance in your M-Tag before you leave. You can{' '}
            <Link href={MTAG_STORY} className="font-bold underline">
              recharge M-Tag through Easypaisa, JazzCash and other apps
            </Link>
            . The M-Tag helpline is 1313.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Aasan alfaaz mein</h2>
          <p className="mt-2">
            Lahore se Islamabad motorway (M-2) par car ka toll {rs(car('M-2'))} hai, aana jana {rs(car('M-2') * 2)}. Islamabad se Peshawar (M-1) {rs(car('M-1'))} hai. Yeh poore safar ka toll hai: raste mein utar jayen to kam lagta hai. GT Road par har toll plaza par car ke {rs(rate('National highways', 'car')!)} lagte hain.
          </p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/petrol-price-today-pakistan" className="font-bold underline">
            Petrol price today in Pakistan
          </Link>
          {' · '}
          <Link href="/token-tax-punjab" className="font-bold underline">
            Token tax Punjab
          </Link>
          {' · '}
          <Link href="/driving-licence-fee-punjab" className="font-bold underline">
            Driving licence fee Punjab
          </Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
