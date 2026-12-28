import { notFound } from 'next/navigation'
import { parseLocale } from '@/lib/locale'
import { getMaterials } from '@/lib/materials-data'
import { buildPageMetadata } from '@/lib/seo'
import { MaterialPage, MaterialTable, Section, Source, monthName, rs } from '@/components/materials/MaterialPage'
import { BAR_SIZES, FEET_PER_BAR, SARIA_PATH, barKg, materialsLastmod, monthlyCities, priceRange } from '@/lib/materials'

export const revalidate = 1800

// rendered on the first visit: the build must not depend on the PBS site
export async function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ locale: string }> }

const perKg = (tonne: number) => Math.round(tonne / 1000)

export async function generateMetadata({ params }: Params) {
  const { monthly } = await getMaterials()
  const range = priceRange(monthlyCities(monthly, 'steel'))
  const of = (c: string) => rs(range?.list.find((x) => x.city === c)?.price)
  return buildPageMetadata({
    locale: parseLocale((await params).locale),
    title: `Saria Rate in Pakistan Today: Per Kg and Per Ton (${monthName(monthly.month, 'short')})`,
    description: `Saria (steel bar) rate per ton in the official PBS survey of ${monthName(monthly.month)}: Lahore ${of('Lahore')}, Karachi ${of('Karachi')}, Islamabad ${of('Islamabad')}, Peshawar ${of('Peshawar')}. Per kg, per maund and per 40 ft bar, ${range?.count ?? ''} cities.`,
    enPath: SARIA_PATH,
    absoluteTitle: true,
  })
}

export default async function SariaRatePage({ params }: Params) {
  const locale = parseLocale((await params).locale)
  if (locale === 'ur') notFound()
  const data = await getMaterials()
  const { monthly } = data
  const range = priceRange(monthlyCities(monthly, 'steel'))
  if (!range) notFound()
  const of = (c: string) => range.list.find((x) => x.city === c)?.price
  const month = monthName(monthly.month)
  const cityFaq = (c: string) => (of(c) ? [{ q: `What is the saria rate in ${c}?`, a: `${rs(of(c))} a ton, which is about Rs ${perKg(of(c)!)} a kg, in the official survey of ${month}.` }] : [])
  const faqs = [
    ...cityFaq('Lahore'),
    ...cityFaq('Karachi'),
    { q: 'What is the rate of saria per kg?', a: `About Rs ${perKg(range.median)} a kg in the middle city of the survey, and Rs ${perKg(range.low.price)} to Rs ${perKg(range.high.price)} across ${range.count} cities.` },
    { q: 'Is this the rate of 60 grade saria?', a: 'No. The Bureau of Statistics surveys half inch mild steel bars of 40 grade. Branded 60 grade bars (Amreli, Mughal, Ittehad and others) are sold at a different rate, so ask the dealer for the grade as well as the price.' },
    { q: 'How much does one 4 sutar saria weigh?', a: `A half inch bar of ${FEET_PER_BAR} feet weighs about ${barKg(12.7).toFixed(1)} kg.` },
  ]
  return (
    <MaterialPage
      locale={locale}
      path={SARIA_PATH}
      name="Saria rate"
      h1="Saria rate in Pakistan today: per kg, per ton and by city"
      intro={<>Saria costs about <strong>Rs {perKg(range.median)} a kg</strong> or {rs(range.median)} a ton in the latest official survey ({month}). The lowest city is {range.low.city} at {rs(range.low.price)} a ton and the highest is {range.high.city} at {rs(range.high.price)}.</>}
      ur={`پاکستان میں سریا تقریباً ${perKg(range.median)} روپے کلو اور ${range.median.toLocaleString('en-US')} روپے فی ٹن ہے (سرکاری سروے، 40 گریڈ)۔`}
      share={`Saria ka rate (${monthName(monthly.month, 'short')}, sarkari survey): Lahore ${rs(of('Lahore'))}, Karachi ${rs(of('Karachi'))}, Islamabad ${rs(of('Islamabad'))} fi ton. Apna sheher dekhein:`}
      dateModified={materialsLastmod(data, 'monthly').slice(0, 10)}
      faqs={faqs}
    >
      <Section id="cities" title="Saria rate in your city">
        <MaterialTable head={['City', 'Per ton', 'Per kg', 'Per maund (40 kg)']} rows={range.list.map(({ city, price }) => ({ key: city, cells: [city, <strong key="p">{rs(price)}</strong>, `Rs ${perKg(price)}`, rs(Math.round(price / 25))] }))} />
        <Source>urban construction items, {month}: iron bars, half inch, 40 grade. The survey is monthly, so a dealer&apos;s rate today can differ. Per kg and per maund are worked out by us.</Source>
      </Section>
      <Section id="bars" title="Weight and cost of one bar">
        <p className="mt-1">Dealers sell by weight. This is what one {FEET_PER_BAR} foot bar weighs and costs at Rs {perKg(range.median)} a kg.</p>
        <MaterialTable minWidth={360} head={['Size', 'Weight', 'Cost', 'Bars in one ton']} rows={BAR_SIZES.map((b) => ({ key: b.name, cells: [b.name, `${barKg(b.mm).toFixed(1)} kg`, rs(Math.round((barKg(b.mm) * range.median) / 1000)), String(Math.floor(1000 / barKg(b.mm)))] }))} />
        <p className="mt-2 text-sm text-fg-muted">Weight is worked out from the full bar size and the density of steel, 7,850 kg per cubic metre. An underweight bar is thinner than its name: weigh one before you buy a ton.</p>
      </Section>
    </MaterialPage>
  )
}
