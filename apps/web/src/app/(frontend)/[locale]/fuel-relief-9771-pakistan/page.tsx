import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { ZaviyaTvSlot } from '@/components/marketing/ZaviyaTvSlot'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { karachiDay } from '@/lib/basant-2027'
import { RELIEF, SOURCES, tokenState } from '@/lib/fuel-relief'
import { localePath } from '@/lib/i18n'
import { parseLocale } from '@/lib/locale'
import { getRatesTicker } from '@/lib/queries'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 3600

const PATH = '/fuel-relief-9771-pakistan'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  return buildPageMetadata({
    locale,
    title: locale === 'ur' ? '9771 پیٹرول ریلیف اسکیم 20 دسمبر کو ختم: ٹوکن کی آخری تاریخ' : '9771 Petrol Subsidy Ended on 20 December 2026: Token Last Dates',
    description:
      locale === 'ur'
        ? 'پی ایم فیول ریلیف اسکیم 20 دسمبر 2026 کو ختم ہوگئی۔ نیا ٹوکن نہیں ملتا۔ پہلے سے جاری ٹوکن موٹر سائیکل کے لیے 27 اور گاڑی کے لیے 30 دسمبر تک۔'
        : 'The Rs100 per litre PM fuel relief ended on 20 December 2026 and 9771 issues no new tokens. Tokens already issued work until 27 December for bikes and 30 December for cars.',
    enPath: PATH,
    urPath: `/ur${PATH}`,
    absoluteTitle: true,
  })
}

const NOW = {
  en: {
    both: 'A token you already have still works: until 27 December for a motorcycle or rickshaw, and until 30 December for a car up to 800cc.',
    cars: 'Motorcycle and rickshaw tokens expired on 27 December. A car token issued before the end still works until 30 December.',
    none: 'The last tokens expired on 30 December 2026, so nobody gets this discount any more.',
  },
  ur: {
    both: 'جو ٹوکن پہلے سے آپ کے پاس ہے وہ موٹر سائیکل یا رکشے کے لیے 27 دسمبر اور 800cc تک کی گاڑی کے لیے 30 دسمبر تک چلے گا۔',
    cars: 'موٹر سائیکل اور رکشے کے ٹوکن 27 دسمبر کو ختم ہوگئے۔ گاڑی کا پہلے سے جاری ٹوکن 30 دسمبر تک چلے گا۔',
    none: 'آخری ٹوکن 30 دسمبر 2026 کو ختم ہوگئے، اس لیے اب یہ رعایت کسی کو نہیں ملتی۔',
  },
}

export default async function FuelReliefPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  const isUr = locale === 'ur'
  const petrol = (await getRatesTicker('en').catch(() => [])).find((t) => t.series === 'petrol_super')
  const now = NOW[locale][tokenState(karachiDay())]
  const h2 = 'font-display text-xl font-bold'

  const faqs = isUr
    ? [
        { q: 'کیا 9771 پیٹرول سبسڈی ابھی چل رہی ہے؟', a: `نہیں۔ اسکیم 20 دسمبر 2026 کو ختم ہوگئی اور نیا ٹوکن جاری نہیں ہوتا۔ ${now}` },
        { q: 'کیا اب 9771 پر رجسٹریشن کا فائدہ ہے؟', a: 'نہیں۔ نئے ٹوکن بند ہیں، اس لیے رجسٹریشن سے رعایت نہیں ملے گی۔ کوئی پیسے لے کر رجسٹر کرنے کا کہے تو وہ دھوکہ ہے۔' },
        { q: 'کیا نئی پیٹرول سبسڈی آ رہی ہے؟', a: '26 دسمبر 2026 تک ہمیں کسی متبادل اسکیم کا اعلان نہیں ملا۔' },
      ]
    : [
        { q: 'Is the 9771 petrol subsidy still available?', a: `No. The scheme ended on 20 December 2026 and no new token is issued. ${now}` },
        { q: 'Kya 9771 par ab registration ho sakti hai?', a: 'Naye token 20 December 2026 ke baad band hain, is liye ab registration ka koi faida nahi. Koi paise le kar register karne ka kahe to woh dhoka hai.' },
        { q: 'Is there a new petrol subsidy in 2027?', a: 'We found no announced replacement as of 26 December 2026. The IT ministry only said that targeted help would continue in future, without naming a scheme.' },
        { q: 'How much relief did the scheme give?', a: 'Rs100 a litre on petrol: up to 20 litres a month for motorcycles and rickshaws, and up to 30 litres a month for cars up to 800cc.' },
      ]

  const facts: [string, string][] = isUr
    ? [
        ['اسکیم کب چلی', '13 ستمبر سے 20 دسمبر 2026'],
        ['رعایت', 'پیٹرول پر Rs100 فی لیٹر'],
        ['موٹر سائیکل، رکشہ', 'ماہانہ 20 لیٹر تک، ٹوکن 27 دسمبر تک'],
        ['800cc تک کی گاڑی', 'ماہانہ 30 لیٹر تک، ٹوکن 30 دسمبر تک'],
        ['کل خرچ', 'تقریباً Rs80 ارب (وزارت آئی ٹی)'],
        ['استعمال شدہ ٹوکن', '14 کروڑ (وزارت آئی ٹی)'],
      ]
    : [
        ['When it ran', '13 September to 20 December 2026'],
        ['Discount', 'Rs100 per litre of petrol'],
        ['Motorcycles and rickshaws', 'Up to 20 litres a month; issued tokens usable until 27 December'],
        ['Cars up to 800cc', 'Up to 30 litres a month; issued tokens usable until 30 December'],
        ['Total cost', 'About Rs80 billion, says the IT ministry'],
        ['Tokens used', '140 million, says the IT ministry'],
      ]

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: isUr ? 'ہوم' : 'Home', url: localePath(locale, '/') },
            { name: isUr ? 'پیٹرول ریلیف 9771' : 'Fuel relief 9771', url: localePath(locale, PATH) },
          ]),
          faqJsonLd(faqs),
        ]}
      />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">
            {isUr ? '9771 پیٹرول ریلیف اسکیم 20 دسمبر 2026 کو ختم ہوگئی' : 'The 9771 petrol subsidy ended on 20 December 2026'}
          </h1>
          <p className="max-w-[720px] text-lg">{isUr ? `9771 سے اب نیا ٹوکن نہیں ملتا۔ ${now}` : `9771 no longer issues new tokens for the PM Fuel Relief Scheme. ${now}`}</p>
          <DeskLine date={RELIEF.asOf} source={isUr ? '19 اور 20 دسمبر کی رپورٹس' : 'reports of 19 and 20 December quoting the IT ministry and officials'} locale={locale} />
        </div>
      </section>

      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className={h2}>{isUr ? 'اگر آپ کے پاس ٹوکن ہے' : 'If you still have a token'}</h2>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            {(isUr
              ? [
                  'پمپ کے عملے کو ٹوکن نمبر دکھائیں اور بل پر رعایت دیکھ لیں۔',
                  'پمپ انکار کرے تو 9771 پر، پمپ کی دوسری شکایت 9772 پر بتائیں۔',
                  'یہ تاریخیں اخبارات نے حکام کے حوالے سے دیں، اس لیے آخری دن کا انتظار نہ کریں۔',
                ]
              : [
                  'Show the token number to the pump attendant and check that the discount is on the bill.',
                  `If a pump refuses, report it to ${RELIEF.shortcode}. Other pump complaints go to ${RELIEF.complaintsCode}.`,
                  'Three newspapers gave these last dates from officials. PakWheels said the ministry statement itself did not cover unused tokens, so do not wait for the last day.',
                ]
            ).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className={h2}>{isUr ? 'آج پیٹرول کتنے کا ہے' : 'What petrol costs now'}</h2>
          {petrol ? (
            <p className="mt-2">
              {isUr
                ? `پیٹرول آج Rs${petrol.value.toLocaleString('en-US')} فی لیٹر ہے، اور ٹوکن کے بغیر سب یہی قیمت دیتے ہیں۔`
                : `Petrol is Rs${petrol.value.toLocaleString('en-US')} per litre, and everyone without a valid token pays that price.`}
            </p>
          ) : null}
          <p className="mt-2">
            <Link href={localePath(locale, '/petrol-price-today-pakistan')} className="font-semibold underline">
              {isUr ? 'آج کا پیٹرول اور ڈیزل ریٹ' : 'Petrol and diesel price today'}
            </Link>
            {isUr ? null : (
              <>
                {' · '}
                <Link href="/petrol-price-today-pakistan/history" className="font-semibold underline">
                  Petrol price history since 2016
                </Link>
              </>
            )}
          </p>
        </section>

        <section>
          <h2 className={h2}>{isUr ? 'اسکیم ایک نظر میں' : 'The scheme in numbers'}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-start">
              <tbody>
                {facts.map(([a, b]) => (
                  <tr key={a} className="border-b border-border align-top">
                    <td className="py-2 pe-4">{a}</td>
                    <td className="py-2 font-semibold">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className={h2}>{isUr ? 'دھوکے سے بچیں' : 'Beware of fake registration'}</h2>
          <p className="mt-2">
            {isUr
              ? 'اسکیم ختم ہو چکی ہے۔ جو شخص یا ویب سائٹ 9771 سبسڈی کے نام پر پیسے، OTP یا شناختی کارڈ مانگے، اسے کچھ نہ دیں۔'
              : 'The scheme is over. Give nothing to a person or website that asks for money, an OTP or your CNIC in the name of the 9771 subsidy.'}
          </p>
        </section>

        {isUr ? null : (
          <section>
            <h2 className={h2}>Aasan alfaaz mein</h2>
            <p className="mt-2">9771 wali petrol subsidy 20 December 2026 ko khatam ho gayi. Naya token nahi milta. Jis ke paas purana token hai woh bike ke liye 27 December aur gaari ke liye 30 December tak chalta hai.</p>
          </section>
        )}

        <section>
          <h2 className={h2}>{isUr ? 'ذرائع' : 'Sources'}</h2>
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
        <ZaviyaTvSlot locale={locale} path={localePath(locale, PATH)} hints={['fuel', 'relief', '9771']} />
      </div>
    </div>
  )
}
