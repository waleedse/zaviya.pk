import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { StampPaperCalculator } from '@/components/data/StampPaperCalculator'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { longDay } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { HOME_RENT, STAMP_GROUPS, STAMP_PATH, STAMP_READ_ON, STAMP_SOURCES, stampFor } from '@/lib/stamp-paper'

export const revalidate = 86400

const num = (n: number) => n.toLocaleString('en-US')
const rs = (n: number) => `Rs${num(n)}`
const AFFIDAVIT = rs(stampFor('Affidavit or declaration')!)
const AGREEMENT = rs(stampFor('General agreement (work, business, settlement)')!)
const SALE = rs(stampFor('Agreement to sell a house, plot or land')!)
const POWER = rs(stampFor('Power of attorney without the right to sell property')!)
const DIVORCE = rs(stampFor('Divorce deed')!)

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'Stamp Paper Price List in Pakistan 2027: Punjab E-Stamp',
    description: `Stamp paper price in Punjab from the Stamp Act: affidavit ${AFFIDAVIT}, agreement ${AGREEMENT}, power of attorney ${POWER}, property sale agreement ${SALE}, rent agreement from ${rs(HOME_RENT[0][1])}.`,
    enPath: STAMP_PATH,
    absoluteTitle: true,
  })
}

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} rel="noopener nofollow" className="underline">
    {children}
  </a>
)

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), STAMP_PATH)
  const faqs = [
    { q: 'What is the stamp paper price for an affidavit in Pakistan?', a: `${AFFIDAVIT} in Punjab. An affidavit made to be filed in a court needs no stamp duty.` },
    { q: 'What is the stamp paper price for a rent agreement?', a: `For a home in Punjab let for up to one year, ${rs(HOME_RENT[0][1])} if the yearly rent is up to Rs300,000, rising to ${rs(HOME_RENT[4][1])} above Rs2,000,000.` },
    { q: 'Is the 100 rupees stamp paper still valid for an affidavit?', a: `Not for an affidavit in Punjab. The duty went from Rs100 to ${AFFIDAVIT} under the Punjab Finance Act 2024.` },
    { q: 'What is the stamp paper price for a property sale agreement?', a: `${SALE} in Punjab, whatever the price of the property. This is for the agreement to sell. The sale deed itself pays a percentage of the value.` },
    { q: 'What is the stamp paper price for divorce?', a: `${DIVORCE} in Punjab.` },
    { q: 'How do I check if an e-stamp is genuine?', a: 'Send eStamp, a space and the 16-digit e-stamp number to 8100, or use the verification option on the Punjab e-Stamping portal.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Stamp paper price list', url: STAMP_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Stamp paper price list in Pakistan 2027</h1>
          <p className="max-w-[720px] text-lg">
            In Punjab an affidavit needs a <strong>{AFFIDAVIT}</strong> stamp paper, a general agreement <strong>{AGREEMENT}</strong>, a power of attorney <strong>{POWER}</strong> and an agreement to sell property <strong>{SALE}</strong>. Typing and the vendor&apos;s fee are extra.
          </p>
          <StampPaperCalculator />
          <DeskLine date={STAMP_READ_ON} source="Schedule I of the Stamp Act on the Punjab Code" />
          <WhatsAppShare fact={`Punjab mein stamp paper: affidavit ${AFFIDAVIT}, aam agreement ${AGREEMENT}, power of attorney ${POWER}. Poori list:`} path={STAMP_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Punjab stamp paper rates by document</h2>
          {STAMP_GROUPS.map((g) => (
            <div key={g.title} className="mt-5">
              <h3 className="font-display text-lg font-bold">{g.title}</h3>
              <table className="mt-2 w-full text-[0.95rem]">
                <thead>
                  <tr className="border-b border-border text-fg-muted">
                    <th className="py-2 pe-4 text-start">Document</th>
                    <th className="py-2 pe-4 text-end">Stamp duty</th>
                    <th className="py-2 text-end">Article</th>
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map(([label, duty, article]) => (
                    <tr key={label} className="border-b border-border align-top">
                      <td className="py-2 pe-4 font-semibold">{label}</td>
                      <td className="whitespace-nowrap py-2 pe-4 text-end tabular-nums">{rs(duty)}</td>
                      <td className="py-2 text-end text-fg-muted">{article}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          <p className="mt-3 text-sm text-fg-muted">
            Source: <Out href={STAMP_SOURCES.act}>Stamp Act 1899, Schedule I, on the Punjab Code</Out>, read on {longDay(STAMP_READ_ON)}. &quot;Article&quot; is the entry in that schedule. If you register the document, a small extra duty is added.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Stamp paper price for a rent agreement</h2>
          <p className="mt-2">
            For a home let for one year or less, Punjab now has fixed amounts based on the yearly rent. They are in the <Out href={STAMP_SOURCES.amendment}>Stamp (Second Amendment) Act 2026</Out> of 7 December 2026.
          </p>
          <table className="mt-3 w-full text-[0.95rem]">
            <thead>
              <tr className="border-b border-border text-fg-muted">
                <th className="py-2 pe-4 text-start">Yearly rent</th>
                <th className="py-2 pe-4 text-start">Monthly rent</th>
                <th className="py-2 text-end">Stamp duty</th>
              </tr>
            </thead>
            <tbody>
              {HOME_RENT.map(([max, duty], i) => {
                const last = max === Infinity
                const top = last ? HOME_RENT[i - 1][0] : max
                return (
                  <tr key={duty} className="border-b border-border">
                    <td className="py-2 pe-4 font-semibold">{last ? 'Above' : 'Up to'} {rs(top)}</td>
                    <td className="py-2 pe-4">{last ? 'above' : 'up to'} {rs(Math.floor(top / 12))}</td>
                    <td className="py-2 text-end tabular-nums">{rs(duty)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="mt-2">
            A shop, office, factory or farm let for up to a year pays 3.25% of the total rent. A lease of more than one year and less than twenty pays 3.25% of the average yearly rent.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Stamp duty on buying or gifting property</h2>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            <li><strong>Sale deed (registry):</strong> 2% of the value in an urban area and 1% elsewhere. The rate outside urban areas came down from 3% in May 2026.</li>
            <li><strong>Gift to close family:</strong> no stamp duty between husband and wife, parents and children, grandparents, or brothers and sisters.</li>
            <li><strong>Any other gift:</strong> 1% of the value.</li>
            <li><strong>Power of attorney to sell property, given free to someone outside close family:</strong> 2% of the official value.</li>
          </ul>
          <p className="mt-2">Registering a sale deed adds Rs500 if the amount is up to Rs500,000 and Rs1,000 above that. The value cannot be lower than the government&apos;s valuation table.</p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">When you do not need a stamp paper</h2>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            <li>An affidavit made to be filed or used in a court.</li>
            <li>An affidavit whose only purpose is to get a pension or a charitable allowance.</li>
            <li>An agreement only about buying or selling goods.</li>
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Why other lists show different prices</h2>
          <p className="mt-2">
            In January 2026 <Out href={STAMP_SOURCES.january}>Dunya News</Out> and others reported Rs1,800 for a power of attorney, Rs6,000 for agreements between Rs500,000 and Rs1 million, Rs500 for a domicile and Rs1,000 for a new electricity or gas connection. The law on the Punjab Code says {POWER} for the first and has no separate entry for the other three. Ask the office which paper it wants before you buy one.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">How to get an e-stamp paper in Punjab</h2>
          <ol className="mt-2 list-decimal space-y-1 ps-5">
            <li>Open the <Out href={STAMP_SOURCES.portal}>Punjab e-Stamping portal</Out> and fill in the challan for your document.</li>
            <li>Pay the amount through a mobile app.</li>
            <li>Download the e-stamp and print it on plain white paper.</li>
          </ol>
          <p className="mt-2">
            Since 10 March 2026 the yellow paper is no longer used, and vendors can issue stamp papers only up to Rs300, <Out href={STAMP_SOURCES.printing}>Dawn reported</Out>. The helpline is (042) 111-22-22-77, Monday to Saturday, 8 am to 5 pm. To check an e-stamp, <Out href={STAMP_SOURCES.faq}>the portal says</Out> to send <strong>eStamp</strong>, a space and its 16-digit number to 8100.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Stamp paper price in Karachi and Sindh</h2>
          <p className="mt-2">
            Each province sets its own rates, so the Punjab amounts do not apply in Karachi. The copy of the law on the <Out href={STAMP_SOURCES.sindh}>Sindh Judicial Academy website</Out>, made in April 2024, shows Rs50 for an affidavit. We have not found an official list with later changes, so confirm the amount with a stamp vendor or the sub-registrar.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Aasan alfaaz mein</h2>
          <p className="mt-2">
            Punjab mein affidavit ka stamp paper {AFFIDAVIT} ka hai, aam agreement ka {AGREEMENT}, talaq ka {DIVORCE} aur makan ya plot ke bayana ka {SALE}. Ghar ke aik saal tak ke kiraya nama par {rs(HOME_RENT[0][1])} se {rs(HOME_RENT[4][1])} lagte hain. E-stamp ab ghar se ban jata hai aur saday kaghaz par print hota hai.
          </p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/police-character-certificate-fee-punjab" className="font-bold underline">Police character certificate fee Punjab</Link>
          {' · '}
          <Link href="/cnic-fee-pakistan" className="font-bold underline">CNIC fee</Link>
          {' · '}
          <Link href="/e-challan-rate-list-karachi" className="font-bold underline">E-challan rate list Karachi</Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
