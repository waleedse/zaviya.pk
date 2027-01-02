import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { PunjabChallanCalculator } from '@/components/data/PunjabChallanCalculator'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { longDay } from '@/lib/pk-dates-2027'
import { PB_CHALLAN_PATH, PB_GROUPS, PB_IN_FORCE, PB_OLD, PB_READ_ON, PB_SOURCES, PB_VEHICLES, pbFine } from '@/lib/punjab-challan'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 86400

const num = (n: number | null) => (n == null ? '–' : n.toLocaleString('en-US'))
const [BIKE, RICKSHAW, CAR, BIG] = [0, 1, 2, 3]
const fine = (offence: string, vehicle: number) => `Rs${num(pbFine(offence, vehicle))}`

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'Traffic Challan Fine List Punjab 2026-27: Bike and Car',
    description: `Punjab traffic fines from the gazette: no helmet ${fine('No helmet', BIKE)}, car signal ${fine('Breaking a traffic signal', CAR)}, seat belt ${fine('No seat belt', CAR)}, no licence ${fine('No driving licence', CAR)}. Full list, points and calculator.`,
    enPath: PB_CHALLAN_PATH,
    absoluteTitle: true,
  })
}

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} rel="noopener nofollow" className="underline">
    {children}
  </a>
)

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), PB_CHALLAN_PATH)
  const faqs = [
    { q: 'What is the helmet challan fine in Punjab?', a: `${fine('No helmet', BIKE)} and 2 licence points, for a motorcycle and for a motorcycle rickshaw.` },
    { q: 'What is the traffic signal violation fine in Punjab?', a: `${fine('Breaking a traffic signal', BIKE)} for a motorcycle, ${fine('Breaking a traffic signal', CAR)} for a car up to 2000cc and ${fine('Breaking a traffic signal', BIG)} for a bigger car, with 3 points.` },
    { q: 'What is the fine for driving without a licence in Punjab?', a: `${fine('No driving licence', BIKE)} on a motorcycle or rickshaw and ${fine('No driving licence', CAR)} in any other vehicle, with 4 points.` },
    { q: 'What is the one-way violation fine in Punjab?', a: `${fine('Wrong side of the road (one-way)', BIKE)} for a motorcycle and ${fine('Wrong side of the road (one-way)', CAR)} for a car, with 4 points.` },
    { q: 'How many points cancel a driving licence in Punjab?', a: 'More than 20 points within one year. The licensing authority then bars the driver for six months, and can extend that by another six months.' },
    { q: 'How many days do I have to pay a traffic challan?', a: 'Ten days for a ticket handed to you by a warden, counting the day of issue and holidays, Lahore traffic police say. After that the case goes to the court.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Traffic challan fine list Punjab', url: PB_CHALLAN_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Traffic challan fine list in Punjab 2026-27</h1>
          <p className="max-w-[720px] text-lg">
            A motorcycle challan in Punjab is <strong>Rs1,000 or Rs2,000</strong>, and riding without a helmet costs {fine('No helmet', BIKE)}. For a car up to 2000cc the fine is <strong>Rs2,000 to Rs5,000</strong>. These are the amounts in the law in force since {longDay(PB_IN_FORCE)}.
          </p>
          <PunjabChallanCalculator />
          <DeskLine date={PB_READ_ON} source="the Punjab Gazette" />
          <WhatsAppShare fact={`Punjab traffic challan: baghair helmet ${fine('No helmet', BIKE)}, car ka signal torna ${fine('Breaking a traffic signal', CAR)}, seat belt ${fine('No seat belt', CAR)}. Poori list:`} path={PB_CHALLAN_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[980px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Why the police website shows higher fines</h2>
          <p className="mt-2">
            On {longDay(PB_READ_ON)} the fine tables of the <Out href={PB_SOURCES.police}>Punjab traffic police</Out> and the <Out href={PB_SOURCES.lahore}>Lahore traffic police</Out> still carried older, mostly higher amounts. The <Out href={PB_SOURCES.act}>Provincial Motor Vehicles (Second Amendment) Act 2026</Out> replaced that schedule and repealed the 2025 ordinance. It took effect the day it was gazetted. We found no later change to the fines.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">Offence</th>
                  <th className="py-2 pe-4 text-end">Bike, police site</th>
                  <th className="py-2 pe-4 text-end">Bike, 2026 law</th>
                  <th className="py-2 pe-4 text-end">Car, police site</th>
                  <th className="py-2 text-end">Car, 2026 law</th>
                </tr>
              </thead>
              <tbody>
                {PB_OLD.map(([label, bike, car]) => (
                  <tr key={label} className="border-b border-border">
                    <td className="py-2 pe-4 font-semibold">{label}</td>
                    <td className="py-2 pe-4 text-end tabular-nums text-fg-muted">{num(bike)}</td>
                    <td className="py-2 pe-4 text-end font-semibold tabular-nums">{num(pbFine(label, BIKE))}</td>
                    <td className="py-2 pe-4 text-end tabular-nums text-fg-muted">{num(car)}</td>
                    <td className="py-2 text-end font-semibold tabular-nums">{num(pbFine(label, CAR))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fg-muted">Car means up to 2000cc. If your ticket shows a higher amount than the 2026 law, ask the traffic sector office named on it before you pay.</p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Punjab traffic fines by vehicle</h2>
          <p className="mt-2">All 26 offences, in rupees. A dash means the schedule sets no fine for that vehicle.</p>
          {PB_GROUPS.map((g) => (
            <div key={g.title} className="mt-5">
              <h3 className="font-display text-lg font-bold">{g.title}</h3>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[820px] text-[0.95rem]">
                  <thead>
                    <tr className="border-b border-border align-bottom text-fg-muted">
                      <th className="w-[26%] py-2 pe-3 text-start">Offence</th>
                      {PB_VEHICLES.map((v) => (
                        <th key={v} className="py-2 pe-3 text-end">
                          {v}
                        </th>
                      ))}
                      <th className="py-2 text-end">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map(([label, amounts, points]) => (
                      <tr key={label} className="border-b border-border align-top">
                        <td className="py-2 pe-3 font-semibold">{label}</td>
                        {amounts.map((a, i) => (
                          <td key={PB_VEHICLES[i]} className="py-2 pe-3 text-end tabular-nums">
                            {num(a)}
                          </td>
                        ))}
                        <td className="py-2 text-end tabular-nums">{points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          <p className="mt-3 text-sm text-fg-muted">
            Source: Twelfth Schedule in the <Out href={PB_SOURCES.act}>Punjab Gazette of 7 May 2026</Out>, pages 5852 and 5853, with the wording shortened. The gazette prints &ldquo;2000cc / battery 106.5KW&rdquo; above both car columns without saying which is smaller. We read them as up to and above 2000cc, as in the earlier police table. The last column also covers tractors and trailers.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Licence points and repeat offences</h2>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            <li>Each offence adds 1 to 4 points to your driving licence, on top of the fine.</li>
            <li>More than <strong>20 points in one year</strong>: you are barred from holding a licence for six months, which can be extended by six more.</li>
            <li>A second offence within one month costs 5% more, worked out on the previous fine.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Rules drivers often ask about</h2>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            <li><strong>Seat belt:</strong> the front passenger must wear one too, not only the driver.</li>
            <li><strong>Tinted glass:</strong> glass tinted by the manufacturer is allowed if it meets the visibility standard. Removable sun shades are allowed if they do not block the driver&apos;s view.</li>
            <li><strong>No licence or underage:</strong> the vehicle is impounded and handed back to the owner, or to someone the owner authorises who has a valid licence.</li>
            <li><strong>Jail:</strong> the new law ended jail terms for licence violations and wrong-way driving, <Out href={PB_SOURCES.nation}>The Nation reported</Out>.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">How to pay a traffic challan in Punjab</h2>
          <ol className="mt-2 list-decimal space-y-1 ps-5">
            <li>Do not pay the warden. No officer may take a fine on the spot, the <Out href={PB_SOURCES.police}>traffic police say</Out>.</li>
            <li>Pay from a bank app, an ATM or a mobile wallet with the payment number on the ticket.</li>
            <li>Pay a warden&apos;s ticket within <strong>10 days</strong>. The day of issue and holidays count, according to the <Out href={PB_SOURCES.faq}>Lahore traffic police</Out>. After that the court decides what you pay, which can be double.</li>
            <li>The traffic sector office returns your licence or registration book once it sees the payment online.</li>
          </ol>
          <p className="mt-2">
            For a camera ticket, open the <Out href={PB_SOURCES.check}>Safe Cities e-challan page</Out> and enter the number plate with the owner&apos;s CNIC or the chassis number. The last date to pay is on the challan itself.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Aasan alfaaz mein</h2>
          <p className="mt-2">
            Punjab mein baghair helmet ka challan {fine('No helmet', BIKE)} hai. Rickshaw ka signal torna {fine('Breaking a traffic signal', RICKSHAW)} aur car ka {fine('Breaking a traffic signal', CAR)} hai. Seat belt na lagane par car ka jurmana {fine('No seat belt', CAR)} hai. Yeh rate 7 May 2026 ke qanoon ke hain, jabke police ki website par abhi purane, zyada jurmane likhe hain. Warden ko naqad paise na dein, 10 din ke andar app ya ATM se jama karwayen.
          </p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/e-challan-rate-list-karachi" className="font-bold underline">E-challan rate list Karachi</Link>
          {' · '}
          <Link href="/driving-licence-fee-punjab" className="font-bold underline">Driving licence fee Punjab</Link>
          {' · '}
          <Link href="/token-tax-punjab" className="font-bold underline">Token tax Punjab</Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
