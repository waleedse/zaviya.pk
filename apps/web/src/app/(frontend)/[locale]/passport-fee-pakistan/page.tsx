import Link from 'next/link'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { PassportFeePicker } from '@/components/data/PassportFeePicker'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { parseLocale } from '@/lib/locale'
import { localePath } from '@/lib/i18n'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { DELIVERY, FEES, PASSPORT, SOURCES, rs } from '@/lib/passport-fees'
import { ZaviyaTvSlot } from '@/components/marketing/ZaviyaTvSlot'

export const revalidate = 86400

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  return buildPageMetadata({
    locale,
    title: locale === 'ur' ? 'پاسپورٹ فیس اور وقت 2026: ارجنٹ 15,000 روپے (5 دن)، عام 9,000 روپے (14 دن)' : 'Urgent Passport Fee 2026: Rs15,000, 5 Days (Normal Rs9,000)',
    description:
      locale === 'ur'
        ? 'ای پاسپورٹ کی فیس: 36 اور 72 صفحات، 5 اور 10 سال، عام اور ارجنٹ۔ آن لائن ادائیگی اور درخواست کا طریقہ۔'
        : 'Urgent passport fee and time in Pakistan 2026: Rs15,000 and 5 working days (5-year, 36 pages); normal Rs9,000 and 14 working days. Full e-passport chart, 72 pages, 10 years, how to pay online.',
    enPath: '/passport-fee-pakistan',
    urPath: '/ur/passport-fee-pakistan',
    absoluteTitle: true,
  })
}

export default async function PassportFeePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  const isUr = locale === 'ur'
  const asOf = new Date(`${PASSPORT.asOf}T12:00:00Z`).toLocaleDateString(isUr ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const f = (years: number, pages: number) => FEES.find((x) => x.years === years && x.pages === pages)!

  const faqs = isUr
    ? [
        { q: 'ارجنٹ پاسپورٹ کتنے دن میں ملتا ہے؟', a: `DGIP کے مطابق ارجنٹ پاسپورٹ ${DELIVERY.urgentDays} ورکنگ دن اور عام ${DELIVERY.normalDays} ورکنگ دن میں تیار ہوتا ہے۔ کورئیر کا وقت الگ ہے۔` },
        { q: 'ای پاسپورٹ کی فیس کتنی ہے؟', a: `5 سال 36 صفحات ${rs(f(5, 36).normal)} (عام) اور ${rs(f(5, 36).urgent)} (ارجنٹ)؛ 10 سال 36 صفحات ${rs(f(10, 36).normal)} اور ${rs(f(10, 36).urgent)} (DGIP کی ویب سائٹ)۔` },
        { q: 'Passport fee kitni hai?', a: `5 saal 36 pages ki normal fee ${rs(f(5, 36).normal)} aur urgent ${rs(f(5, 36).urgent)} report hui hai. Poora chart upar hai; DGIP se confirm kar lein.` },
        { q: '72 صفحات کے پاسپورٹ کی فیس کتنی ہے؟', a: `5 سال: ${rs(f(5, 72).normal)} عام، ${rs(f(5, 72).urgent)} ارجنٹ۔ 10 سال: ${rs(f(10, 72).normal)} عام، ${rs(f(10, 72).urgent)} ارجنٹ۔` },
        { q: 'کیا پاسپورٹ آفس میں نقد فیس جمع ہو سکتی ہے؟', a: 'اے آر وائی نیوز کی رپورٹ کے مطابق پاسپورٹ دفاتر میں نقد ادائیگی بند ہو چکی ہے اور فیس آن لائن کیش لیس نظام سے ادا ہوتی ہے۔' },
        { q: 'کیا کوئی الگ فاسٹ ٹریک فیس ہے؟', a: 'DGIP کے چارٹ میں ای پاسپورٹ کی صرف عام اور ارجنٹ فیس ہے، اس لیے ہم کوئی فاسٹ ٹریک فیس نہیں دکھاتے۔' },
      ]
    : [
        { q: 'What is the urgent passport fee and time in Pakistan 2026?', a: `Urgent: ${rs(f(5, 36).urgent)} for a 5-year 36-page passport, ready in ${DELIVERY.urgentDays} working days per DGIP. Normal: ${rs(f(5, 36).normal)} in ${DELIVERY.normalDays} working days (cut from 21 days on 30 April 2026). Courier time is extra.` },
        { q: 'How much is the e-passport fee in Pakistan?', a: `5 years, 36 pages is ${rs(f(5, 36).normal)} normal and ${rs(f(5, 36).urgent)} urgent; 10 years, 36 pages is ${rs(f(10, 36).normal)} normal and ${rs(f(10, 36).urgent)} urgent, per the chart on the DGIP website.` },
        { q: 'Passport fee kitni hai?', a: `5 saal 36 pages ki normal fee ${rs(f(5, 36).normal)} aur urgent ${rs(f(5, 36).urgent)} report hui hai. Poora chart upar hai; DGIP se confirm kar lein.` },
        { q: 'What is the fee for a 72-page passport?', a: `5 years: ${rs(f(5, 72).normal)} normal, ${rs(f(5, 72).urgent)} urgent. 10 years: ${rs(f(10, 72).normal)} normal, ${rs(f(10, 72).urgent)} urgent.` },
        { q: 'Can I pay the fee in cash at the passport office?', a: 'No. Passport payments have been cashless since 1 July 2026. You scan a QR code and pay from any banking app or digital wallet.' },
        { q: 'Is there a separate fast-track fee?', a: 'The DGIP fee chart lists only normal and urgent fees for the e-passport, so Zaviya shows no fast-track fee.' },
      ]

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: isUr ? 'ہوم' : 'Home', url: localePath(locale, '/') },
            { name: isUr ? 'ای پاسپورٹ فیس' : 'E-passport fee', url: localePath(locale, '/passport-fee-pakistan') },
          ]),
          faqJsonLd(faqs),
        ]}
      />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col gap-4">
          <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
            <Link href={localePath(locale, '/')} className="hover:underline">
              {isUr ? 'ہوم' : 'Home'}
            </Link>{' '}
            › {isUr ? 'ای پاسپورٹ فیس' : 'E-passport fee'}
          </nav>
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">
            {isUr ? 'پاسپورٹ فیس اور وقت 2026 (ای پاسپورٹ)' : 'Urgent and normal passport fee and time in Pakistan 2026'}
          </h1>
          <p className="max-w-[720px] text-fg-muted">
            {isUr
              ? `فیس DGIP کی سرکاری ویب سائٹ کے چارٹ سے، ${asOf} کو دیکھی گئی۔`
              : `Passport fee in Pakistan 2026, from the fee chart on the website of the Directorate General of Immigration and Passports (DGIP), read on ${asOf}.`}
          </p>
          <DeskLine locale={locale} date={PASSPORT.asOf} source={isUr ? 'DGIP کی سرکاری ویب سائٹ' : 'the fee chart and delivery table on dgip.gov.pk'} />
          <WhatsAppShare locale={locale} fact={isUr ? `پاسپورٹ فیس 2026: 5 سال 36 صفحات ${rs(f(5, 36).normal)} عام، ${rs(f(5, 36).urgent)} ارجنٹ` : `Passport fee 2026: 5 years, 36 pages ${rs(f(5, 36).normal)} normal, ${rs(f(5, 36).urgent)} urgent`} path={localePath(locale, '/passport-fee-pakistan')} />
          <p className="max-w-[720px] text-lg font-semibold">
            {isUr
              ? `ارجنٹ پاسپورٹ (5 سال، 36 صفحات): ${rs(f(5, 36).urgent)}، ${DELIVERY.urgentDays} ورکنگ دن۔ عام: ${rs(f(5, 36).normal)}، ${DELIVERY.normalDays} ورکنگ دن۔`
              : `Urgent passport fee in Pakistan 2026 (5 years, 36 pages): ${rs(f(5, 36).urgent)}, ready in ${DELIVERY.urgentDays} working days. Normal: ${rs(f(5, 36).normal)}, ${DELIVERY.normalDays} working days.`}
          </p>
          <p className="max-w-[720px] rounded-xl bg-accent-soft p-3 text-sm">
            {isUr ? 'خلاصہ (رومن اردو): 5 saal 36 pages ki normal fee Rs9,000, urgent Rs15,000. Cash band, online payment.' : 'In short (Roman Urdu): 5 saal 36 pages ki normal fee Rs9,000, urgent Rs15,000. Cash band, online payment.'}
          </p>
        </div>
      </section>

      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'اپنی فیس چنیں' : 'Pick your passport'}</h2>
          <div className="mt-3">
            <PassportFeePicker isUr={isUr} />
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'پاسپورٹ ملنے کا وقت' : 'Passport delivery time 2026'}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-start">
              <thead>
                <tr className="border-b border-border text-sm text-fg-muted">
                  <th className="py-2 text-start">{isUr ? 'سروس' : 'Service'}</th>
                  <th className="py-2 text-start">{isUr ? 'وقت' : 'Time'}</th>
                  <th className="py-2 text-start">{isUr ? 'فیس (5 سال، 36 صفحات)' : 'Fee (5 years, 36 pages)'}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="py-2">{isUr ? 'ارجنٹ' : 'Urgent'}</td>
                  <td className="py-2 font-semibold">{isUr ? `${DELIVERY.urgentDays} ورکنگ دن` : `${DELIVERY.urgentDays} working days`}</td>
                  <td className="py-2 font-semibold">{rs(f(5, 36).urgent)}</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="py-2">{isUr ? 'عام' : 'Normal'}</td>
                  <td className="py-2 font-semibold">{isUr ? `${DELIVERY.normalDays} ورکنگ دن` : `${DELIVERY.normalDays} working days`}</td>
                  <td className="py-2 font-semibold">{rs(f(5, 36).normal)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            {isUr
              ? 'ماخذ: DGIP کی سرکاری ویب سائٹ کا ٹیبل (26 دسمبر 2026 کو دیکھا)۔ وزیر داخلہ نے 30 اپریل 2026 کو عام پاسپورٹ کا وقت 21 سے 14 دن کیا (ڈان)۔ دور دراز علاقوں اور بیرون ملک مشنز کے لیے کورئیر کا وقت شامل نہیں۔'
              : 'Source: the delivery table on DGIP\'s official ordinary-passport page (checked 26 December 2026). The Interior Minister cut normal delivery from 21 to 14 days on 30 April 2026 (Dawn). Courier time to remote areas and missions abroad is extra; offices with a backlog can take longer.'}{' '}
            <a href={DELIVERY.dgipUrl} rel="noopener" className="underline">DGIP</a>
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'فیس چارٹ' : 'Fee chart'}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-start">
              <thead>
                <tr className="border-b border-border text-sm text-fg-muted">
                  <th className="py-2 text-start">{isUr ? 'مدت' : 'Validity'}</th>
                  <th className="py-2 text-start">{isUr ? 'صفحات' : 'Pages'}</th>
                  <th className="py-2 text-start">{isUr ? 'عام' : 'Normal'}</th>
                  <th className="py-2 text-start">{isUr ? 'ارجنٹ' : 'Urgent'}</th>
                </tr>
              </thead>
              <tbody>
                {FEES.map((x) => (
                  <tr key={`${x.years}-${x.pages}`} className="border-b border-border">
                    <td className="py-2">{isUr ? `${x.years} سال` : `${x.years} years`}</td>
                    <td className="py-2">{x.pages}</td>
                    <td className="py-2 font-semibold">{rs(x.normal)}</td>
                    <td className="py-2 font-semibold">{rs(x.urgent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'ادائیگی اور درخواست' : 'How to pay and apply'}</h2>
          <ol className="mt-3 list-decimal space-y-1 ps-5">
            {(isUr
              ? [
                  'DGIP کی سرکاری ویب سائٹ یا ایپ پر جا کر ای پاسپورٹ کی درخواست شروع کریں۔',
                  'مدت (5 یا 10 سال)، صفحات (36 یا 72) اور عام یا ارجنٹ سروس منتخب کریں۔',
                  'فیس آن لائن ادا کریں؛ رپورٹس کے مطابق پاسپورٹ دفاتر میں نقد ادائیگی بند ہے۔',
                  'اپنا شناختی کارڈ (بچوں کے لیے ب فارم) اور دیگر مطلوبہ دستاویزات ساتھ رکھیں، اور DGIP کی فہرست سے ملا لیں۔',
                ]
              : [
                  'Go to any passport office, or to a NADRA office with a passport counter. The address on your CNIC does not matter. Renewal is also possible online.',
                  'Choose validity (5 or 10 years), pages (36 or 72) and normal or urgent service.',
                  'Pay by QR code from a banking app or digital wallet; cash is not accepted.',
                  'Bring your original CNIC (B-form for children) and the old passport, each with a photocopy, and check the DGIP list for special cases.',
                ]
            ).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-fg-muted">
            {isUr ? 'ہم درخواست یا ادائیگی نہیں لیتے۔ ہر مرحلہ DGIP کی سائٹ پر ہوتا ہے۔' : 'Zaviya does not take applications or payments; every step happens with DGIP or NADRA.'}
          </p>
          {!isUr && (
            <p className="mt-3">
              <Link href="/passport-office-nadra" className="font-semibold underline">
                Passport at a NADRA office: addresses, phones and timings
              </Link>
            </p>
          )}
          <p className="mt-2 text-sm">
            <Link href={localePath(locale, '/cnic-fee-pakistan')} className="underline">
              {isUr ? 'نادرا شناختی کارڈ فیس 2026' : 'NADRA ID card (CNIC) fee 2026'}
            </Link>
            {!isUr && (
              <>
                {' · '}
                <Link href={localePath(locale, '/hec-degree-attestation-fee')} className="underline">
                  HEC degree attestation fee 2026
                </Link>
              </>
            )}
            {!isUr && (
              <>
                {' · '}
                <Link href={localePath(locale, '/police-character-certificate-fee-punjab')} className="underline">
                  Police character certificate fee Punjab 2026
                </Link>
              </>
            )}
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'ذرائع' : 'Sources'}</h2>
          <ul className="mt-3 space-y-1">
            {SOURCES.map((s) => (
              <li key={s.url}>
                <a href={s.url} rel="noopener" className="underline">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <FAQAccordion faqs={faqs} locale={locale} />
        <ZaviyaTvSlot locale={locale} path={localePath(locale, '/passport-fee-pakistan')} hints={['passport']} />
      </div>
    </div>
  )
}
