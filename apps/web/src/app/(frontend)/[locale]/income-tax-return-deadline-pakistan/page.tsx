import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { parseLocale } from '@/lib/locale'
import { localePath } from '@/lib/i18n'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { DEADLINE, daysToDeadline, SOURCES } from '@/lib/tax-return-deadline'
import { ZaviyaTvSlot } from '@/components/marketing/ZaviyaTvSlot'

export const revalidate = 1800

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  const allPassed = daysToDeadline(new Date(), DEADLINE.companyDate) < 0
  return buildPageMetadata({
    locale,
    title:
      locale === 'ur'
        ? 'انکم ٹیکس ریٹرن کی آخری تاریخ 2026: کمپنیاں 31 دسمبر، افراد 31 اکتوبر'
        : allPassed
          ? 'FBR Tax Return Last Date 2026 Has Passed: How to File Late'
          : 'FBR Tax Return Last Date 2026: 31 December for Companies',
    description:
      locale === 'ur'
        ? 'کمپنیوں کے لیے ٹیکس ریٹرن کی آخری تاریخ 31 دسمبر 2026 ہے۔ افراد اور AOP کی تاریخ 31 اکتوبر کو گزر گئی، وہ اب بھی لیٹ ریٹرن فائل کر سکتے ہیں۔'
        : allPassed
          ? 'The last date was 31 October 2026 for individuals and AOPs and 31 December for companies with a June year end. How to file late, what it costs, and the IRIS steps.'
          : 'Companies with a June year end file the Tax Year 2026 return by 31 December 2026. The last date for individuals and AOPs was 31 October. How to file late, what it costs, and the IRIS steps.',
    enPath: '/income-tax-return-deadline-pakistan',
    urPath: '/ur/income-tax-return-deadline-pakistan',
    absoluteTitle: true,
  })
}

const dateLabel = (iso: string, isUr: boolean) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(isUr ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export default async function TaxReturnDeadlinePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  const isUr = locale === 'ur'
  const days = daysToDeadline()
  const deadline = dateLabel(DEADLINE.date, isUr)
  const companyDays = daysToDeadline(new Date(), DEADLINE.companyDate)
  const companyDeadline = dateLabel(DEADLINE.companyDate, isUr)

  const countdown = isUr
    ? days > 1
      ? `آخری تاریخ میں ${days} دن باقی ہیں۔`
      : days === 1
        ? 'آخری تاریخ کل ہے۔'
        : days === 0
          ? 'آخری تاریخ آج ہے۔'
          : 'یہ تاریخ گزر چکی ہے۔ ریٹرن اب بھی فائل ہو سکتا ہے، مگر لیٹ شمار ہوگا۔'
    : days > 1
      ? `${days} days left.`
      : days === 1
        ? 'The deadline is tomorrow.'
        : days === 0
          ? 'The deadline is today.'
          : 'This date has passed. You can still file, but the return counts as late.'

  const steps = isUr
    ? [
        'iris.fbr.gov.pk پر اپنے یوزر آئی ڈی اور پاس ورڈ سے لاگ اِن کریں۔',
        'ریٹرن جمع کرانے کا آپشن (Submit return) کھولیں اور ٹیکس سال منتخب کریں۔',
        'آمدن کے ذرائع (تنخواہ، کاروبار، جائیداد وغیرہ) کا اندراج کریں۔',
        'ویلتھ اسٹیٹمنٹ بھریں اور اسے ریٹرن کے ساتھ ریکنسائل کریں۔',
        'تمام اندراجات دوبارہ دیکھیں، پھر موبائل پر آنے والے PIN سے ریٹرن جمع کرائیں۔',
        'جمع ہونے کے بعد ریٹرن کی رسید محفوظ کر لیں۔',
      ]
    : [
        'Log in at iris.fbr.gov.pk with your user ID and password.',
        'Open the option to submit a return and select the tax period (Tax Year 2026).',
        'Enter your sources of income (salary, business, property and so on).',
        'Fill in the wealth statement and reconcile it with the return.',
        'Review every entry, then submit using the PIN sent to your registered mobile number.',
        'Save the acknowledgement once the return is submitted.',
      ]

  const faqs = isUr
    ? [
        { q: 'انکم ٹیکس ریٹرن کی آخری تاریخ کب ہے؟', a: `ٹیکس سال ${DEADLINE.taxYear} کے لیے آخری تاریخ ${deadline} ہے (${DEADLINE.circular})۔ پہلے یہ تاریخ ${dateLabel(DEADLINE.previousDate, true)} تھی۔` },
        { q: 'ٹیکس ریٹرن کی last date kab hai؟', a: `Afraad aur AOP ke liye ${deadline} thi, companies ke liye ${companyDeadline} ${companyDays < 0 ? 'thi' : 'hai'}. Jo reh gaye hain woh ab bhi IRIS par late return bhar sakte hain.` },
        { q: 'ریٹرن کہاں فائل کریں؟', a: 'ایف بی آر کے IRIS پورٹل iris.fbr.gov.pk پر۔ ہم آپ کی جانب سے ریٹرن فائل نہیں کرتے۔' },
        { q: 'ویلتھ اسٹیٹمنٹ کیوں ضروری ہے؟', a: 'ویلتھ اسٹیٹمنٹ اور ریٹرن میں فرق ہو تو ریٹرن جمع ہونے میں رکاوٹ آ سکتی ہے، اس لیے جمع کرانے سے پہلے دونوں کا ریکنسائل کریں۔' },
      ]
    : [
        { q: 'What is the last date to file the income tax return?', a: `For Tax Year ${DEADLINE.taxYear} it was ${deadline} for individuals and AOPs, under ${DEADLINE.circular}. A company whose tax year ended between 1 January and 30 June 2026 ${companyDays < 0 ? 'had' : 'has'} until ${companyDeadline}.` },
        { q: 'Can I still file my return after 31 October 2026?', a: 'Yes. IRIS accepts late returns. A penalty can apply, and an individual needs the Rs 25,000 surcharge or Form ATL-U to get on the Active Taxpayers List.' },
        { q: 'Tax return ki last date kab hai?', a: `Afraad aur AOP ke liye ${deadline} thi, companies ke liye ${companyDeadline} ${companyDays < 0 ? 'thi' : 'hai'}. Jo reh gaye hain woh ab bhi IRIS par late return bhar sakte hain, magar Active Taxpayers List mein aane ke liye Rs 25,000 surcharge ya Form ATL-U chahiye.` },
        { q: 'Where do I file my return?', a: 'On the FBR IRIS portal at iris.fbr.gov.pk. Zaviya does not file returns on your behalf.' },
        { q: 'Why does the wealth statement matter?', a: 'If the wealth statement and the return do not reconcile, submission can be blocked, so reconcile both before you submit.' },
        { q: 'I am salaried. Is there anything extra?', a: 'Where salary is more than half of your income, FBR’s guide refers to Declaration Form 114(I). Check the FBR filing guide linked below for the current requirement.' },
      ]

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: isUr ? 'ہوم' : 'Home', url: localePath(locale, '/') },
            { name: isUr ? 'ٹیکس ریٹرن آخری تاریخ' : 'Tax return deadline', url: localePath(locale, '/income-tax-return-deadline-pakistan') },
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
            › {isUr ? 'ٹیکس ریٹرن آخری تاریخ' : 'Tax return deadline'}
          </nav>
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">
            {isUr ? 'انکم ٹیکس ریٹرن کی آخری تاریخ 2026' : 'FBR tax return last date 2026'}
          </h1>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-bg p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-fg-muted">{isUr ? 'کمپنیاں (جون میں ختم ہونے والا سال)' : 'Companies (June year end)'}</p>
              <p className="mt-1 font-display text-3xl font-extrabold">{companyDeadline}</p>
              <p className="mt-2 text-fg-muted">
                {isUr
                  ? companyDays > 1
                    ? `${companyDays} دن باقی ہیں۔`
                    : companyDays === 1
                      ? 'آخری تاریخ کل ہے۔'
                      : companyDays === 0
                        ? 'آخری تاریخ آج ہے۔'
                        : 'یہ تاریخ گزر چکی ہے۔'
                  : companyDays > 1
                    ? `${companyDays} days left.`
                    : companyDays === 1
                      ? 'The last date is tomorrow.'
                      : companyDays === 0
                        ? 'The last date is today.'
                        : 'This date has passed.'}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-bg p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-fg-muted">{isUr ? 'افراد اور AOP' : 'Individuals and AOPs'}</p>
              <p className="mt-1 font-display text-3xl font-extrabold">{deadline}</p>
              <p className="mt-2 text-fg-muted">{countdown}</p>
              <p className="mt-2">
                <Link href="/late-filer-fee-pakistan" className="font-semibold underline">
                  {isUr ? 'لیٹ فائلر فیس اور Form ATL-U' : 'Late filer fee and how to avoid Rs 25,000'}
                </Link>
              </p>
            </div>
          </div>
          <DeskLine date={DEADLINE.asOf} source={isUr ? 'ایف بی آر' : `FBR's due dates page and ${DEADLINE.circular}`} locale={locale} />
        </div>
      </section>

      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'کون شامل ہے' : 'Who is covered'}</h2>
          <p className="mt-2 text-fg-muted">
            {isUr
              ? `یہ توسیع ان افراد اور AOP کے لیے ہے جن کی تاریخ پہلے ${dateLabel(DEADLINE.previousDate, true)} تک بڑھائی گئی تھی۔ اپنی صورتِ حال کے لیے سرکاری سرکلر دیکھیں۔`
              : `The extension applies to individuals and associations of persons whose date had earlier been moved to ${dateLabel(DEADLINE.previousDate, false)}. Companies follow section 118 of the Income Tax Ordinance: a tax year ending between 1 January and 30 June is due by 31 December, any other by 30 September.`}
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'IRIS پر ریٹرن کیسے فائل کریں' : 'How to file on IRIS'}</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-fg-muted">
            {isUr ? 'پورٹل کی اسکرینیں بدل سکتی ہیں۔ تازہ ہدایات کے لیے ایف بی آر کی گائیڈ دیکھیں۔ ہم آپ کی جانب سے ریٹرن فائل نہیں کرتے۔' : 'Portal screens can change; follow FBR’s own guide for the current layout. Zaviya does not file returns for you.'}
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-display text-xl font-bold">{isUr ? 'ویلتھ اسٹیٹمنٹ کی وارننگ' : 'Wealth statement warning'}</h2>
          <p className="mt-2 text-fg-muted">
            {isUr
              ? 'ویلتھ اسٹیٹمنٹ اور ریٹرن کا ریکنسائل نہ ہو تو جمع کرانا رک سکتا ہے۔ آخری دن کا انتظار نہ کریں، پورٹل پر رش ہو سکتا ہے۔'
              : 'If the wealth statement and the return do not reconcile, submission can fail. Do not wait for the last day: the portal can be busy near deadlines.'}
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'سرکاری ذرائع' : 'Official sources'}</h2>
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
        <ZaviyaTvSlot locale={locale} path={localePath(locale, '/income-tax-return-deadline-pakistan')} hints={['income', 'tax', 'return', 'deadline']} />
      </div>
    </div>
  )
}
