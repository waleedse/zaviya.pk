import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { ChallanCalculator } from '@/components/data/ChallanCalculator'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { CHALLAN_LIST_CHANGED, CHALLAN_PATH, CHALLAN_READ_ON, CHALLAN_SOURCES, CHALLAN_VEHICLES, fineFor, GROUPS } from '@/lib/karachi-challan'
import { parseLocale } from '@/lib/locale'
import { longDay } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 86400

const num = (n: number) => n.toLocaleString('en-US')
const rs = (n: number) => `Rs${num(n)}`
const [BIKE, CAR] = [0, 1]
const fine = (offence: string, vehicle: number) => rs(fineFor(offence, vehicle)!.fine)

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'E-Challan Rate List Karachi 2027: Bike, Car and Bus Fines',
    description: `Karachi e-challan fines from the Sindh Police list: no helmet ${fine('No helmet', BIKE)}, car overspeeding ${fine('Overspeeding', CAR)}, wrong parking and more. Half if paid within 14 days.`,
    enPath: CHALLAN_PATH,
    absoluteTitle: true,
  })
}

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} rel="noopener nofollow" className="underline">
    {children}
  </a>
)

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), CHALLAN_PATH)
  const faqs = [
    { q: 'What is the e-challan fine for no helmet in Karachi?', a: `${fine('No helmet', BIKE)} and 6 demerit points. It is ${rs(fineFor('No helmet', BIKE)!.half)} if you pay within 14 days.` },
    { q: 'What is the overspeeding fine in Karachi?', a: `${fine('Overspeeding', BIKE)} for a motorcycle, ${fine('Overspeeding', CAR)} for a car, and ${fine('Overspeeding', 3)} for a bus or truck, with 8 demerit points.` },
    { q: 'What is the fine for driving without a licence in Sindh?', a: `${fine('No driving licence', BIKE)} on a motorcycle and ${fine('No driving licence', CAR)} in a car, with 6 demerit points.` },
    { q: 'Has the Karachi e-challan fine been reduced?', a: `Not in the police list we read on ${longDay(CHALLAN_READ_ON)}. The Sindh cabinet approved a new schedule on 3 December 2026, but it needs the Sindh Assembly's approval first.` },
    { q: 'How do I check my e-challan in Karachi?', a: 'Open the TRACS website or the TRACS 4 Citizens app and enter your CNIC, registered mobile number and vehicle number. For a vehicle in the name of a bank or company, use the chassis number.' },
    { q: 'Who pays if someone else was driving my car?', a: 'The ticket is issued against the registered vehicle, so the owner has to settle it, at a Sahulat Centre or by calling 1915.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'E-challan rate list Karachi', url: CHALLAN_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">E-challan rate list Karachi 2027</h1>
          <p className="max-w-[720px] text-lg">
            Most offences cost <strong>Rs5,000</strong> on a motorcycle and <strong>Rs10,000</strong> in a car under the Karachi e-challan system. You pay half if you pay within 14 days.
          </p>
          <ChallanCalculator />
          <DeskLine date={CHALLAN_READ_ON} source="the Sindh Police fine list" />
          <WhatsAppShare fact={`Karachi e-challan: baghair helmet ${fine('No helmet', BIKE)}, car ki overspeeding ${fine('Overspeeding', CAR)}. 14 din mein aadha. Poori list:`} path={CHALLAN_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Are the fines being reduced?</h2>
          <p className="mt-2">
            A cut is planned but not in force. On 3 December 2026 the Sindh cabinet approved a new schedule of 74 offences, and it takes effect only after the Sindh Assembly passes the change in the law, <Out href={CHALLAN_SOURCES.cabinet}>The Thursday Times reported</Out>. Karachi&apos;s traffic police chief said the proposal was Rs1,000 for motorcycles and Rs5,000 for cars. The minister who announced the decision gave no amounts.
          </p>
          <p className="mt-2">
            The plan also gives up to six months to pay old e-challans, and drops the late charge once if you pay the original fine. We found no report of the Assembly passing it by {longDay(CHALLAN_READ_ON)}, and the police list still shows the amounts below.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Karachi traffic fines list: bike, car, van, bus and truck</h2>
          <p className="mt-2">Full fine in rupees. A dash means the offence is not in the list for that vehicle.</p>
          {GROUPS.map((g) => (
            <div key={g.title} className="mt-5">
              <h3 className="font-display text-lg font-bold">{g.title}</h3>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[640px] text-[0.95rem]">
                  <thead>
                    <tr className="border-b border-border text-fg-muted">
                      <th className="w-[34%] py-2 pe-4 text-start">Offence</th>
                      {CHALLAN_VEHICLES.map((v) => (
                        <th key={v} className="py-2 pe-4 text-end">
                          {v}
                        </th>
                      ))}
                      <th className="py-2 text-end">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map(([label, amounts, points]) => (
                      <tr key={label} className="border-b border-border align-top">
                        <td className="py-2 pe-4 font-semibold">{label}</td>
                        {amounts.map((a, i) => (
                          <td key={CHALLAN_VEHICLES[i]} className="py-2 pe-4 text-end tabular-nums">
                            {a == null ? '–' : num(a)}
                          </td>
                        ))}
                        <td className="py-2 text-end tabular-nums">{points || '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          <p className="mt-3 text-sm text-fg-muted">
            Source: <Out href={CHALLAN_SOURCES.list}>Sindh Police TRACS fine list</Out>, whose data was last changed on {longDay(CHALLAN_LIST_CHANGED)}. We read it on {longDay(CHALLAN_READ_ON)} and shortened some of the wording. The list has about a hundred entries for each vehicle; most of those not shown here carry the standard fine of Rs5,000 for a motorcycle, Rs10,000 for a car, Rs15,000 for a van and Rs20,000 for a bus or truck. Using a phone is 5 points on a motorcycle and 4 in other vehicles.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">How many days do you have to pay?</h2>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            <li><strong>10 days</strong> from the date on the ticket to file an appeal.</li>
            <li><strong>14 days</strong> to pay half the fine.</li>
            <li><strong>21 days</strong> to pay the full fine. It doubles on day 22.</li>
            <li><strong>3 months</strong> unpaid: the driving licence can be suspended.</li>
            <li><strong>6 months</strong> unpaid: the police can ask NADRA to block the CNIC.</li>
          </ul>
          <p className="mt-2">
            30 demerit points in a year also suspend the licence. Sources: <Out href={CHALLAN_SOURCES.deadlines}>PakWheels</Out> for the first three periods and <Out href={CHALLAN_SOURCES.dawn}>Dawn</Out> for the rest.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">How to check and pay an e-challan in Karachi</h2>
          <ol className="mt-2 list-decimal space-y-1 ps-5">
            <li>Open the <Out href={CHALLAN_SOURCES.check}>TRACS e-ticket page</Out> or the TRACS 4 Citizens app.</li>
            <li>Enter your CNIC, registered mobile number and vehicle number. If the vehicle is in the name of a bank or company, use its chassis number.</li>
            <li>Pay from your bank app through 1LINK, and keep the receipt.</li>
          </ol>
          <p className="mt-2">
            For a wrong ticket call <strong>1915</strong> or visit one of the <Out href={CHALLAN_SOURCES.centres}>11 Sahulat Centres</Out>. Complaints are usually reviewed within a few working days, the <Out href={CHALLAN_SOURCES.faq}>police say</Out>.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Wrong parking in Saddar: three minutes to move</h2>
          <p className="mt-2">
            Since the end of December 2026 a police vehicle in Saddar photographs cars parked in the wrong place, waits three minutes, and prints a challan on the spot if the car has not moved, according to <Out href={CHALLAN_SOURCES.saddar}>Times of Karachi</Out>. It is a trial. Wrong parking costs {fine('Wrong parking', BIKE)} for a motorcycle and {fine('Wrong parking', CAR)} for a car.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Aasan alfaaz mein</h2>
          <p className="mt-2">
            Karachi mein baghair helmet ka challan {fine('No helmet', BIKE)} hai aur car ki overspeeding ka {fine('Overspeeding', CAR)}. 14 din ke andar aadha jurmana dena hota hai, 21 din ke baad dugna ho jata hai. Sindh cabinet ne jurmane kam karne ki manzoori di hai, lekin yeh Sindh Assembly se pass hone ke baad hi lagu honge.
          </p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/traffic-challan-fine-list-punjab" className="font-bold underline">Traffic challan fine list Punjab</Link>
          {' · '}
          <Link href="/motorway-toll-tax-pakistan" className="font-bold underline">Motorway toll tax list</Link>
          {' · '}
          <Link href="/petrol-price-today-pakistan" className="font-bold underline">Petrol price today in Pakistan</Link>
          {' · '}
          <Link href="/token-tax-punjab" className="font-bold underline">Token tax Punjab</Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
