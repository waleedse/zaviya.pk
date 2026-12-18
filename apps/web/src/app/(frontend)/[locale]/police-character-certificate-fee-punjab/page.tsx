import Link from 'next/link'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { englishOnly } from '@/lib/english-only'
import { localePath } from '@/lib/i18n'
import { parseLocale } from '@/lib/locale'
import { breadcrumbJsonLd, buildPageMetadata, dataPageJsonLd, faqJsonLd } from '@/lib/seo'
import { PKM, REQUIRED_DOCUMENTS, SOURCES, STEPS, UPDATED, rs } from '@/lib/police-character-certificate'
import { ZaviyaTvSlot } from '@/components/marketing/ZaviyaTvSlot'

export const revalidate = 86400

const PATH = '/police-character-certificate-fee-punjab'
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: `Police character certificate fee in Punjab 2026: ${rs(PKM.fee)} (from PKM)`,
    description: `Police character certificate fee in Punjab 2026 is ${rs(PKM.fee)}, paid at a Punjab Khidmat Markaz counter. Documents, how to pay and delivery, copied from the PKM page.`,
    enPath: PATH,
    absoluteTitle: true,
  })
}

const FAQS = [
  { q: 'What is the police character certificate fee in Punjab in 2026?', a: `The Punjab Khidmat Markaz (PKM) page lists a processing fee of ${rs(PKM.fee)} for the Police Character Certificate. We read it on ${longDate(PKM.checked)}.` },
  { q: 'Police character certificate fee in Punjab: how to pay?', a: 'PKM says the fee can be deposited on one of the counters of PKM. The page describes no online payment route.' },
  { q: 'How long does the police character certificate take?', a: `PKM lists a turnaround of "${PKM.turnaround}", with delivery by ${PKM.delivery.toLowerCase()}.` },
  { q: 'Can I apply for a police character certificate in Lahore, or in another city?', a: 'PKM says you can apply from any PKM centre all over Punjab, not only the district the certificate is for. PKM Lahore is therefore a valid place to apply; the page does not list centre addresses or timings.' },
  { q: 'Is the police character certificate fee in Pakistan the same everywhere?', a: 'Our figure is only for Punjab, from the PKM page. We did not read an official fee page for other provinces or for Islamabad, so we show none.' },
]

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  englishOnly(locale, PATH)
  const fee = rs(PKM.fee)
  const checked = longDate(PKM.checked)

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: localePath('en', '/') },
            { name: 'Police character certificate fee Punjab', url: localePath('en', PATH) },
          ]),
          faqJsonLd(FAQS),
          // 18 Dec 2026: same day as the visible "Updated" line (Google: dates on the page and in structured data agree)
          dataPageJsonLd({ title: 'Police character certificate fee in Punjab 2026', intro: `Police character certificate fee in Punjab 2026: ${fee}, from the Punjab Khidmat Markaz page.`, updatedAt: UPDATED }, PATH, 'en'),
        ]}
      />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Police character certificate fee in Punjab 2026</h1>
          <p className="max-w-[720px] text-lg">
            Police character certificate fee in Punjab 2026: {fee}, deposited at a Punjab Khidmat Markaz (PKM) counter. PKM lists {PKM.turnaround} and delivery by {PKM.delivery.toLowerCase()}.
          </p>
          <p className="max-w-[720px] text-sm text-fg-muted">
            Updated <time dateTime={UPDATED}>{longDate(UPDATED)}</time> PKT · Source:{' '}
            <a href={PKM.officialUrl} rel="noopener" className="underline">
              Punjab Khidmat Markaz ({PKM.officialUrl}, checked {checked})
            </a>
          </p>
          <p className="max-w-[720px] text-sm text-fg-muted">
            How we made this: facts read from the official PKM page on {checked} by the Zaviya desk; drafting AI-assisted.{' '}
            <Link href={localePath('en', '/author/zaviya-desk')} className="underline">
              Zaviya Desk
            </Link>
          </p>
          <WhatsAppShare locale="en" fact={`Police character certificate fee in Punjab 2026: ${fee}`} path={localePath('en', PATH)} />
        </div>
      </section>

      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Police character certificate fee in Punjab</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-start">
              <thead>
                <tr className="border-b border-border text-sm text-fg-muted">
                  <th className="py-2 text-start">Item</th>
                  <th className="py-2 text-start">What PKM lists</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="py-2 pe-3">Processing fee</td>
                  <td className="py-2 font-semibold">{fee}</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-2 pe-3">How to pay</td>
                  <td className="py-2">Deposited on one of the counters of PKM</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-2 pe-3">Turnaround time</td>
                  <td className="py-2">{PKM.turnaround}</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-2 pe-3">Mode of delivery</td>
                  <td className="py-2">{PKM.delivery}</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-2 pe-3">Where to apply</td>
                  <td className="py-2">Any PKM centre in Punjab</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fg-muted">
            PKM&apos;s page says &quot;{PKM.feeLine}&quot;. The page shows no date for the last change of the fee and no urgent option, so confirm at your PKM centre before you pay.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Documents needed</h2>
          <ul className="mt-3 list-disc space-y-1 ps-5">
            {REQUIRED_DOCUMENTS.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">How to apply and pay</h2>
          <ol className="mt-3 list-decimal space-y-1 ps-5">
            {STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-fg-muted">
            PKM is the Punjab government&apos;s service-centre network (
            <a href={PKM.hubUrl} rel="noopener" className="underline">
              pkm.punjab.gov.pk
            </a>
            ). Zaviya takes no applications or payments.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Sources</h2>
          <ul className="mt-3 space-y-1">
            {SOURCES.map((s) => (
              <li key={s.url}>
                <a href={s.url} rel="noopener" className="underline">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            Related:{' '}
            <Link href={localePath('en', '/cnic-fee-pakistan')} className="underline">
              NADRA ID card (CNIC) fee 2026
            </Link>
            {' · '}
            <Link href={localePath('en', '/passport-fee-pakistan')} className="underline">
              e-passport fee 2026
            </Link>
            {' · '}
            <Link href={localePath('en', '/driving-licence-fee-punjab')} className="underline">
              Punjab driving licence fee
            </Link>
          </p>
        </section>
        <FAQAccordion faqs={FAQS} locale="en" />
        <ZaviyaTvSlot locale={locale} path={localePath(locale, '/police-character-certificate-fee-punjab')} hints={['police', 'character', 'certificate', 'punjab']} />
      </div>
    </div>
  )
}
