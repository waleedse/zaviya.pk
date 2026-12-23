import { ArrowRight, Tag } from 'lucide-react'
import Link from 'next/link'
import type { Locale } from '@zaviya/shared'
import { localePath } from '@/lib/i18n'

interface Item {
  path: string
  en: string
  ur: string
}

/** Plain links to the pages people search for every day (rates, prices, results, jobs): crawlable text links high on the homepage. */
const GROUPS: { en: string; ur: string; items: Item[] }[] = [
  {
    en: 'Daily rates',
    ur: 'روزانہ ریٹس',
    items: [
      { path: '/gold-rate-today-pakistan', en: 'Gold rate today in Pakistan', ur: 'آج سونے کا ریٹ' },
      { path: '/dollar-rate-today-pakistan', en: 'Dollar rate today (USD to PKR)', ur: 'آج ڈالر کا ریٹ' },
      { path: '/petrol-price-today-pakistan', en: 'Petrol price today', ur: 'آج پیٹرول کی قیمت' },
    ],
  },
  {
    en: 'Prices in Pakistan',
    ur: 'پاکستان میں قیمتیں',
    items: [
      { path: '/prices/vegetables-fruits', en: 'Sabzi and fruit rate list today', ur: 'آج سبزی اور پھل کے ریٹ' },
      { path: '/prices/meat-chicken-eggs', en: 'Chicken, meat and egg rates', ur: 'مرغی، گوشت اور انڈے کے ریٹ' },
      { path: '/prices/motorcycles', en: 'Motorcycle prices', ur: 'موٹر سائیکل کی قیمتیں' },
      { path: '/prices/cars', en: 'Car prices', ur: 'گاڑیوں کی قیمتیں' },
      { path: '/prices/atta-rice', en: 'Atta and rice prices', ur: 'آٹا اور چاول کی قیمتیں' },
      { path: '/prices/air-conditioners', en: 'AC prices', ur: 'اے سی کی قیمتیں' },
    ],
  },
  {
    en: 'Results and jobs',
    ur: 'نتائج اور ملازمتیں',
    items: [
      { path: '/results/matric-date-sheet-2027', en: 'Matric date sheet 2027 Punjab board', ur: 'میٹرک ڈیٹ شیٹ 2027' },
      { path: '/results/inter-date-sheet-2027', en: '2nd year date sheet 2027 Punjab board', ur: 'انٹر ڈیٹ شیٹ 2027' },
      { path: '/results/inter-supplementary-result-2026', en: '12th class 2nd annual result 2026 date', ur: 'انٹر سپلیمنٹری رزلٹ 2026' },
      { path: '/results/matric-supplementary-result-2026', en: 'Matric supplementary result 2026 date', ur: 'میٹرک سپلیمنٹری رزلٹ 2026' },
      { path: '/results', en: 'Board results 2026', ur: 'بورڈ کے نتائج' },
      { path: '/results/bise-lahore/class-9', en: 'BISE Lahore 9th class result', ur: 'لاہور بورڈ نویں جماعت رزلٹ' },
      { path: '/results/bise-lahore/class-10', en: 'BISE Lahore matric result', ur: 'لاہور بورڈ میٹرک رزلٹ' },
      { path: '/results/bise-gujranwala/class-9', en: 'BISE Gujranwala 9th class result', ur: 'گوجرانوالہ بورڈ نویں جماعت رزلٹ' },
      { path: '/results/bise-gujranwala/class-10', en: 'BISE Gujranwala matric result', ur: 'گوجرانوالہ بورڈ میٹرک رزلٹ' },
      { path: '/results/bise-sargodha/class-10', en: 'BISE Sargodha matric result', ur: 'سرگودھا بورڈ میٹرک رزلٹ' },
      { path: '/results/bise-sahiwal/class-9', en: 'BISE Sahiwal 9th class result', ur: 'ساہیوال بورڈ نویں جماعت رزلٹ' },
      { path: '/results/bise-dg-khan/class-9', en: 'BISE DG Khan 9th class result', ur: 'ڈی جی خان بورڈ نویں جماعت رزلٹ' },
      { path: '/results/fbise/class-9', en: 'FBISE 9th class result', ur: 'فیڈرل بورڈ نویں جماعت رزلٹ' },
      { path: '/education-jobs', en: 'Jobs and admissions', ur: 'ملازمتیں اور داخلے' },
      { path: '/namaz-timings', en: 'Namaz timings', ur: 'نماز کے اوقات' },
    ],
  },
  {
    en: 'Government fees',
    ur: 'سرکاری فیس',
    items: [
      { path: '/passport-fee-pakistan', en: 'Passport fee 2026', ur: 'پاسپورٹ فیس 2026' },
      { path: '/cnic-fee-pakistan', en: 'NADRA CNIC fee', ur: 'شناختی کارڈ فیس' },
      { path: '/hec-degree-attestation-fee', en: 'HEC degree attestation fee 2026', ur: 'ایچ ای سی ڈگری تصدیق فیس 2026' },
      { path: '/police-character-certificate-fee-punjab', en: 'Police character certificate fee Punjab 2026', ur: 'پولیس کریکٹر سرٹیفکیٹ فیس پنجاب 2026' },
      { path: '/bisp-8171-pakistan', en: 'BISP 8171 check', ur: 'بی آئی ایس پی 8171 چیک' },
      { path: '/driving-licence-fee-punjab', en: 'Driving licence fee Punjab', ur: 'ڈرائیونگ لائسنس فیس پنجاب' },
      { path: '/token-tax-punjab', en: 'Token tax Punjab 2026', ur: 'ٹوکن ٹیکس پنجاب 2026' },
    ],
  },
  {
    en: 'Winter vacations 2026',
    ur: 'سردیوں کی چھٹیاں 2026',
    items: [
      { path: '/winter-vacations-2026-27/punjab', en: 'Winter vacation Punjab 2026', ur: 'پنجاب سردیوں کی چھٹیاں' },
      { path: '/winter-vacations-2026-27/sindh', en: 'Sindh winter vacation 2026', ur: 'سندھ سردیوں کی چھٹیاں' },
      { path: '/winter-vacations-2026-27/islamabad', en: 'Winter vacation Islamabad 2026', ur: 'اسلام آباد سردیوں کی چھٹیاں' },
      { path: '/winter-vacations-2026-27/kp', en: 'Winter vacation KPK 2026', ur: 'خیبر پختونخوا سردیوں کی چھٹیاں' },
      { path: '/winter-vacations-2026-27/balochistan', en: 'Balochistan winter vacation 2026', ur: 'بلوچستان سردیوں کی چھٹیاں' },
    ],
  },
]

export function PricesBand({ locale }: { locale: Locale }) {
  const isUr = locale === 'ur'
  return (
    <section aria-label={isUr ? 'قیمتیں اور ریٹس' : 'Prices and rates'} className="container-wide mt-8">
      <div className="card-surface p-4 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
            <Tag className="h-5 w-5 text-emerald-700 dark:text-emerald-300" aria-hidden />
            {isUr ? 'قیمتیں، ریٹس اور نتائج' : 'Prices, rates and results'}
          </h2>
          <Link href={localePath(locale, '/prices')} className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-300">
            {isUr ? 'تمام قیمتیں' : 'All prices'}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-5">
          {GROUPS.map((g) => (
            <div key={g.en}>
              <p className="eyebrow mb-2">{isUr ? g.ur : g.en}</p>
              <ul className="flex flex-wrap gap-2">
                {g.items.map((it) => (
                  <li key={it.path}>
                    <Link href={localePath(locale, it.path)} className="inline-block rounded-full border border-border px-3 py-1.5 text-sm font-semibold hover:border-emerald-400">
                      {isUr ? it.ur : it.en}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
