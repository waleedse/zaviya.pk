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
      { path: '/lpg-price-today-pakistan', en: 'LPG price today, per kg and cylinder', ur: 'آج ایل پی جی کی قیمت' },
      { path: '/kerosene-oil-price-in-pakistan', en: 'Kerosene oil price in Pakistan', ur: 'مٹی کے تیل کی قیمت' },
      { path: '/prize-bond-schedule', en: 'Prize bond schedule 2027', ur: 'پرائز بانڈ شیڈول 2027' },
      { path: '/sbp-policy-rate', en: 'SBP policy rate and next meeting', ur: 'اسٹیٹ بینک پالیسی ریٹ' },
      { path: '/aqi-pakistan', en: 'AQI in Lahore and Pakistan today', ur: 'آج لاہور کا AQI' },
      { path: '/fuel-relief-9771-pakistan', en: '9771 petrol subsidy: last token dates', ur: '9771 پیٹرول ریلیف ختم' },
    ],
  },
  {
    en: 'Prices in Pakistan',
    ur: 'پاکستان میں قیمتیں',
    items: [
      { path: '/prices/grocery-price-list', en: 'Price list of grocery items in Pakistan', ur: 'پاکستان میں راشن کی قیمتوں کی فہرست' },
      { path: '/prices/punjab-rate-list', en: 'Punjab rate list today, all districts', ur: 'پنجاب کی سرکاری ریٹ لسٹ' },
      { path: '/prices/roti-naan-price', en: 'Roti and naan price in Lahore and Karachi', ur: 'لاہور اور کراچی میں روٹی اور نان کی قیمت' },
      { path: '/prices/lpg-fuel-household/firewood-price', en: 'Firewood price today', ur: 'لکڑی کی قیمت' },
      { path: '/prices/construction-material-price-list', en: 'Construction material prices in Pakistan', ur: 'تعمیراتی سامان کی قیمتیں' },
      { path: '/prices/cement-price', en: 'Cement price in Pakistan today', ur: 'آج سیمنٹ کی قیمت' },
      { path: '/prices/saria-rate', en: 'Saria rate today in Pakistan', ur: 'آج سریا کا ریٹ' },
      { path: '/prices/bricks-price', en: 'Bricks price in Pakistan', ur: 'اینٹوں کی قیمت' },
      { path: '/prices/urea-dap-price', en: 'Urea and DAP price today', ur: 'یوریا اور ڈی اے پی کی قیمت' },
      { path: '/prices/vegetables-fruits', en: 'Sabzi and fruit rate list today', ur: 'آج سبزی اور پھل کے ریٹ' },
      { path: '/prices/meat-chicken-eggs', en: 'Chicken, meat and egg rates', ur: 'مرغی، گوشت اور انڈے کے ریٹ' },
      { path: '/prices/milk-dairy', en: 'Milk and dahi prices', ur: 'دودھ اور دہی کی قیمتیں' },
      { path: '/prices/milk-dairy/fresh-milk-price/karachi', en: 'Milk price in Karachi today', ur: 'کراچی میں دودھ کی قیمت' },
      { path: '/prices/meat-chicken-eggs/eggs-price/karachi', en: 'Egg rate in Karachi today', ur: 'کراچی میں انڈے کا ریٹ' },
      { path: '/prices/motorcycles/honda-cg-125', en: 'Honda 125 price in Pakistan 2027', ur: 'ہونڈا 125 کی قیمت' },
      { path: '/prices/motorcycles/honda-cd-70', en: 'Honda 70 price in Pakistan 2027', ur: 'ہونڈا 70 کی قیمت' },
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
      { path: '/results/matric-admission-fee-2027', en: '10th class admission fees 2027', ur: 'میٹرک داخلہ فیس 2027' },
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
      { path: '/results/bise-hyderabad/class-11', en: 'BISE Hyderabad 11th class result 2026', ur: 'حیدرآباد بورڈ گیارہویں جماعت رزلٹ' },
      { path: '/results/bise-sukkur/class-12', en: 'BISE Sukkur 12th class result 2026', ur: 'سکھر بورڈ بارہویں جماعت رزلٹ' },
      { path: '/results/bise-sukkur/class-10', en: 'BISE Sukkur matric result 2026', ur: 'سکھر بورڈ میٹرک رزلٹ' },
      { path: '/results/bise-larkana/class-11', en: 'BISE Larkana 11th class result 2026', ur: 'لاڑکانہ بورڈ گیارہویں جماعت رزلٹ' },
      { path: '/results/bise-shaheed-benazirabad/class-12', en: 'BISE Nawabshah 12th class result 2026', ur: 'نواب شاہ بورڈ بارہویں جماعت رزلٹ' },
      { path: '/results/bise-mirpurkhas/class-11', en: 'BISE Mirpurkhas 11th class result 2026', ur: 'میرپورخاص بورڈ گیارہویں جماعت رزلٹ' },
      { path: '/education-jobs', en: 'Jobs and admissions', ur: 'ملازمتیں اور داخلے' },
      { path: '/namaz-timings', en: 'Namaz timings', ur: 'نماز کے اوقات' },
    ],
  },
  {
    en: 'Government fees',
    ur: 'سرکاری فیس',
    items: [
      { path: '/passport-fee-pakistan', en: 'Passport fee 2026', ur: 'پاسپورٹ فیس 2026' },
      { path: '/passport-office-nadra', en: 'Passport at NADRA office: list and timings', ur: 'نادرا دفتر سے پاسپورٹ: پتے اور اوقات' },
      { path: '/cnic-fee-pakistan', en: 'NADRA CNIC fee', ur: 'شناختی کارڈ فیس' },
      { path: '/hec-degree-attestation-fee', en: 'HEC degree attestation fee 2026', ur: 'ایچ ای سی ڈگری تصدیق فیس 2026' },
      { path: '/police-character-certificate-fee-punjab', en: 'Police character certificate fee Punjab 2026', ur: 'پولیس کریکٹر سرٹیفکیٹ فیس پنجاب 2026' },
      { path: '/bisp-8171-pakistan', en: 'BISP 8171 check', ur: 'بی آئی ایس پی 8171 چیک' },
      { path: '/late-filer-fee-pakistan', en: 'Late filer fee 2026 and Form ATL-U', ur: 'لیٹ فائلر فیس 2026' },
      { path: '/income-tax-return-deadline-pakistan', en: 'Tax return last date 2026', ur: 'ٹیکس ریٹرن کی آخری تاریخ' },
      { path: '/driving-licence-fee-punjab', en: 'Driving licence fee Punjab', ur: 'ڈرائیونگ لائسنس فیس پنجاب' },
      { path: '/traffic-challan-fine-list-punjab', en: 'Traffic challan fine list Punjab', ur: 'پنجاب ٹریفک چالان جرمانے' },
      { path: '/e-challan-rate-list-karachi', en: 'E-challan rate list Karachi', ur: 'کراچی ای چالان جرمانے' },
      { path: '/stamp-paper-price-list-pakistan', en: 'Stamp paper price list', ur: 'اسٹامپ پیپر کی قیمت' },
      { path: '/motorway-toll-tax-pakistan', en: 'Motorway toll tax list 2026-27', ur: 'موٹروے ٹول ٹیکس' },
      { path: '/token-tax-punjab', en: 'Token tax Punjab 2026', ur: 'ٹوکن ٹیکس پنجاب 2026' },
    ],
  },
  {
    en: 'Holidays and dates',
    ur: 'چھٹیاں اور تاریخیں',
    items: [
      { path: '/banks-open-today-pakistan', en: 'Are banks open today?', ur: 'کیا آج بینک کھلے ہیں؟' },
      { path: '/school-closed-tomorrow-pakistan', en: 'Is school closed tomorrow?', ur: 'کیا کل اسکول بند ہے؟' },
      { path: '/ramadan-calendar-2027-pakistan', en: 'Ramadan calendar 2027 Pakistan', ur: 'رمضان کیلنڈر 2027' },
      { path: '/shab-e-meraj-shab-e-barat-2027', en: 'Shab e Meraj and Shab e Barat 2027', ur: 'شب معراج اور شب برات 2027' },
      { path: '/basant-2027-lahore', en: 'Basant 2027 Lahore: date and registration', ur: 'بسنت 2027 لاہور: تاریخ اور رجسٹریشن' },
      { path: '/public-holidays-2027-pakistan', en: 'Public holidays 2027 Pakistan', ur: 'سرکاری چھٹیاں 2027' },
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
