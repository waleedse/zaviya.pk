import Link from 'next/link'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { englishOnly } from '@/lib/english-only'
import { localePath } from '@/lib/i18n'
import { parseLocale } from '@/lib/locale'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { APPLY_STEPS, DOCUMENT_TYPES, HEC, HEC_STAGES, NOT_ATTESTED, REQUIREMENTS, SOURCES, UPDATED, rs } from '@/lib/hec-attestation'
import { ZaviyaTvSlot } from '@/components/marketing/ZaviyaTvSlot'

export const revalidate = 86400

const PATH = '/hec-degree-attestation-fee'
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: `HEC degree attestation fee 2026: ${rs(HEC.feePerDocument)} per document (from HEC)`,
    description: `HEC degree attestation fee 2026 is ${rs(HEC.feePerDocument)} per document, paid by ${HEC.paymentChannel} consumer number. Fee table, documents needed and steps, copied from HEC's own page.`,
    enPath: PATH,
    absoluteTitle: true,
  })
}

const FAQS = [
  { q: 'What is the HEC degree attestation fee in 2026?', a: `HEC's degree attestation page lists ${rs(HEC.feePerDocument)} per document. It applies to a degree, a transcript, a provisional certificate and an HEC equivalence letter. We read it on ${longDate(HEC.checked)}.` },
  { q: 'What is the HEC degree attestation fee per document?', a: `${rs(HEC.feePerDocument)} for each document. HEC prints one rate for all four document types, so two documents (for example a degree and a transcript) are two fees, ${rs(HEC.feePerDocument * 2)} in total by our arithmetic.` },
  { q: 'Is there an HEC degree attestation fee for urgent or same-day service?', a: 'The HEC page we read lists no urgent or same-day option, no urgent fee and no processing time. For anything beyond the Rs 3,000 fee, check on the HEC portal or call the HEC helpline.' },
  { q: 'Is there an HEC degree attestation fee challan?', a: `The HEC page describes no printed bank challan. You click "Proceed for Payment" on the portal to get a Consumer Number, pay it through your online banking channel or platform (${HEC.paymentChannel}), then click "Verify Payment".` },
  { q: 'Can I get a refund if I pick the wrong document?', a: 'No. HEC says that in case of any incorrect selection the fee will neither be refunded, adjusted nor transferred. Check each selection before you pay.' },
]

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  englishOnly(locale, PATH)
  const fee = rs(HEC.feePerDocument)
  const checked = longDate(HEC.checked)

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: localePath('en', '/') },
            { name: 'HEC degree attestation fee', url: localePath('en', PATH) },
          ]),
          faqJsonLd(FAQS),
        ]}
      />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">HEC degree attestation fee 2026</h1>
          <p className="max-w-[720px] text-lg">
            HEC degree attestation fee 2026: {fee} per document, for a degree, transcript, provisional certificate or HEC equivalence letter, paid online through {HEC.paymentChannel}. HEC lists no urgent or same-day fee.
          </p>
          <p className="max-w-[720px] text-sm text-fg-muted">
            Updated <time dateTime={UPDATED}>{longDate(UPDATED)}</time> PKT · Source:{' '}
            <a href={HEC.officialUrl} rel="noopener" className="underline">
              HEC ({HEC.officialUrl}, checked {checked})
            </a>
          </p>
          <p className="max-w-[720px] text-sm text-fg-muted">
            How we made this: fees copied from HEC&apos;s official pages and checked by the Zaviya editor; drafting AI-assisted.{' '}
            <Link href={localePath('en', '/author/zaviya-desk')} className="underline">
              Zaviya Desk
            </Link>
          </p>
          <WhatsAppShare locale="en" fact={`HEC degree attestation fee 2026: ${fee} per document`} path={localePath('en', PATH)} />
        </div>
      </section>

      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">HEC degree attestation fee per document</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-start">
              <thead>
                <tr className="border-b border-border text-sm text-fg-muted">
                  <th className="py-2 text-start">Document</th>
                  <th className="py-2 text-start">Fee (normal)</th>
                  <th className="py-2 text-start">Urgent / same-day</th>
                </tr>
              </thead>
              <tbody>
                {DOCUMENT_TYPES.map((d) => (
                  <tr key={d.name} className="border-b border-border">
                    <td className="py-2 pe-3">
                      {d.name}
                      {d.note ? <span className="block text-sm text-fg-muted">{d.note}</span> : null}
                    </td>
                    <td className="py-2 font-semibold">{fee}</td>
                    <td className="py-2 text-fg-muted">Not listed by HEC; check on HEC portal</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fg-muted">
            HEC&apos;s page says &quot;The attestation fee is Rs. 3,000 per document&quot;. It shows no date for the last change of the fee and no processing time, so confirm on the{' '}
            <a href={HEC.portalUrl} rel="noopener" className="underline">
              HEC e-services portal
            </a>{' '}
            before you pay. The fee is not refunded, adjusted or transferred if you select the wrong document.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">How to pay the HEC degree attestation fee</h2>
          <p className="mt-3">
            Payment is online through {HEC.paymentChannel}. On the last step of your application click &quot;Proceed for Payment&quot; to generate a Consumer Number, pay it through your preferred online banking channel or platform, then click &quot;Verify Payment&quot;. The application is submitted automatically after verification. The HEC page describes no printed bank challan and no cash counter.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Documents needed</h2>
          <ul className="mt-3 list-disc space-y-1 ps-5">
            {REQUIREMENTS.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <h3 className="mt-5 font-semibold">HEC does not attest</h3>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            {NOT_ATTESTED.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Step by step: apply on the HEC e-portal</h2>
          <ol className="mt-3 list-decimal space-y-1 ps-5">
            {APPLY_STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <h3 className="mt-5 font-semibold">What HEC does next</h3>
          <ol className="mt-2 list-decimal space-y-1 ps-5">
            {HEC_STAGES.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-fg-muted">
            HEC&apos;s page says applications can be submitted 24/7 on the online portal. It describes no walk-in or courier route for new applications; HEC&apos;s older, undated Urdu-section courier page mentions fees paid at the courier centre, so check on HEC portal before using any courier. HEC helpline: {HEC.uan} or {HEC.mobile}; online help at{' '}
            <a href={HEC.helpUrl} rel="noopener" className="underline">
              onlinehelp.hec.gov.pk
            </a>
            . Zaviya takes no applications or payments.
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
            <Link href={localePath('en', '/education-jobs')} className="underline">
              jobs and admissions
            </Link>
          </p>
        </section>
        <FAQAccordion faqs={FAQS} locale="en" />
        <ZaviyaTvSlot locale={locale} path={localePath(locale, '/hec-degree-attestation-fee')} hints={['hec', 'degree', 'attestation']} />
      </div>
    </div>
  )
}
