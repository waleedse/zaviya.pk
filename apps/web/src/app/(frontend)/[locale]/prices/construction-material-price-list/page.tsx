import Link from 'next/link'
import { notFound } from 'next/navigation'
import { parseLocale } from '@/lib/locale'
import { getMaterials } from '@/lib/materials-data'
import { buildPageMetadata } from '@/lib/seo'
import { MaterialPage, MaterialTable, Section, Source, day, monthName, rs } from '@/components/materials/MaterialPage'
import { BRICKS_PATH, CEMENT_PATH, CONSTRUCTION_CSV, CONSTRUCTION_PATH, MONTHLY_ITEMS, SARIA_PATH, WAGES, materialsLastmod, monthlyCities, priceRange, type MonthlyKey } from '@/lib/materials'

export const revalidate = 1800

// rendered on the first visit: the build must not depend on the PBS site
export async function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ locale: string }> }

const PAGES: Partial<Record<MonthlyKey, string>> = { cement: CEMENT_PATH, steel: SARIA_PATH, bricks: BRICKS_PATH }

export async function generateMetadata({ params }: Params) {
  const { monthly, weekly } = await getMaterials()
  const mid = (k: MonthlyKey) => rs(priceRange(monthlyCities(monthly, k))?.median)
  return buildPageMetadata({
    locale: parseLocale((await params).locale),
    title: `Construction Material Prices in Pakistan (${monthName(monthly.month, 'short')}): City List`,
    description: `Official construction material rate list for ${monthly.rows.length} cities: cement ${rs(weekly.cement.avg)} a bag, saria ${mid('steel')} a ton, 1,000 bricks ${mid('bricks')}, bajri ${mid('bajri')} and sand ${mid('sand')} per 100 cft, with mason and labour rates.`,
    enPath: CONSTRUCTION_PATH,
    absoluteTitle: true,
  })
}

export default async function ConstructionPricesPage({ params }: Params) {
  const locale = parseLocale((await params).locale)
  if (locale === 'ur') notFound()
  const data = await getMaterials()
  const { weekly, monthly } = data
  const items = MONTHLY_ITEMS.flatMap((i) => {
    const range = priceRange(monthlyCities(monthly, i.key))
    return range ? [{ ...i, range }] : []
  })
  const of = (k: MonthlyKey) => items.find((i) => i.key === k)?.range
  const [steel, bricks, bajri, sand] = [of('steel'), of('bricks'), of('bajri'), of('sand')]
  if (!steel || !bricks || !bajri || !sand) notFound()
  const month = monthName(monthly.month)
  const { mason, labour } = weekly.wages
  const wages = WAGES.flatMap((w) => (weekly.wages[w.key] ? [{ ...w, ...weekly.wages[w.key]! }] : []))
  const wageCities = Object.keys(mason?.cities ?? {})
  const faqs = [
    { q: 'What is the cement and saria rate today?', a: `Cement is ${rs(weekly.cement.avg)} for a 50 kg bag on average (week ended ${day(weekly.date)}). Saria was ${rs(steel.median)} a ton, about Rs ${Math.round(steel.median / 1000)} a kg, in the middle city of the ${month} survey.` },
    ...(mason && labour ? [{ q: 'What is the daily rate of a mistri and a mazdoor in Pakistan?', a: `A mason (raj mistri) gets ${rs(mason.avg)} a day on average and a labourer ${rs(labour.avg)}${mason.cities.Lahore && mason.cities.Karachi ? `. A mason is ${rs(mason.cities.Lahore)} in Lahore and ${rs(mason.cities.Karachi)} in Karachi` : ''}.` }] : []),
    { q: 'What is the bajri rate per foot?', a: `About Rs ${Math.round(bajri.median / 100)} per cubic foot at the middle price of ${rs(bajri.median)} for 100 cubic feet. It runs from ${rs(bajri.low.price)} in ${bajri.low.city} to ${rs(bajri.high.price)} in ${bajri.high.city}.` },
    { q: 'What is the sand (ret) rate?', a: `${rs(sand.median)} for 100 cubic feet in the middle city, about Rs ${Math.round(sand.median / 100)} per cubic foot.` },
    { q: 'How often do these prices change?', a: 'Cement and wages are surveyed every week, the other materials once a month. This page takes the new figures by itself when the Bureau of Statistics puts them out.' },
  ]
  return (
    <MaterialPage
      locale={locale}
      path={CONSTRUCTION_PATH}
      name="Construction material prices"
      h1={`Construction material prices in Pakistan: official rates in ${monthly.rows.length} cities`}
      intro={<>Cement is <strong>{rs(weekly.cement.avg)}</strong> a bag, saria about <strong>Rs {Math.round(steel.median / 1000)} a kg</strong> and 1,000 first class bricks around <strong>{rs(bricks.median)}</strong>. Cement is from the week ended {day(weekly.date)}, the rest from the {month} survey.</>}
      ur="تعمیراتی سامان کے سرکاری ریٹ: سیمنٹ، سریا، اینٹ، بلاک، بجری، ریت اور مستری مزدور کی دیہاڑی، شہر کے حساب سے"
      share={`Tameeri samaan ke sarkari rate: cement ${rs(weekly.cement.avg)} bori, saria Rs ${Math.round(steel.median / 1000)} kilo, 1,000 eent ${rs(bricks.median)}. Apna sheher dekhein:`}
      dateModified={materialsLastmod(data, 'weekly').slice(0, 10)}
      faqs={faqs}
    >
      <Section id="range" title="Lowest and highest price of each material">
        <MaterialTable
          minWidth={560}
          head={['Material', 'Middle price', 'Lowest', 'Highest']}
          rows={items.map((i) => ({
            key: i.key,
            cells: [
              <>{PAGES[i.key] ? <Link href={PAGES[i.key]!} className="underline">{i.name}</Link> : i.name} <span className="font-normal text-fg-muted">({i.unit})</span><span lang="ur" dir="rtl" className="block font-normal text-fg-muted">{i.ur}</span></>,
              <strong key="p">{rs(i.range.median)}</strong>,
              <>{rs(i.range.low.price)}<span className="block text-fg-muted">{i.range.low.city}</span></>,
              <>{rs(i.range.high.price)}<span className="block text-fg-muted">{i.range.high.city}</span></>,
            ],
          }))}
        />
        <Source>urban construction items, {month}. The middle price is worked out by us: half of the cities are above it and half below.</Source>
      </Section>
      <Section id="cities" title="Rates in your city">
        <MaterialTable minWidth={680} head={['City', ...items.map((i) => `${i.name.split(/,| 6x| \(/)[0]} (${i.unit})`)]} rows={monthly.rows.map((r) => ({ key: r.city, cells: [r.city, ...items.map((i) => r.prices[i.key]?.toLocaleString('en-US') ?? '—')] }))} />
        <p className="mt-2 text-sm text-fg-muted">Rupees, {month}. A dash means no rate in the survey. <a href={CONSTRUCTION_CSV} className="underline">Download the list (CSV)</a>, free to use with a link to this page.</p>
      </Section>
      {wages.length && wageCities.length ? (
        <Section id="wages" title="Mistri, mazdoor, plumber and electrician rates">
          <MaterialTable minWidth={560} head={['City', ...wages.map((w) => `${w.name.split(' (')[0]} (${w.unit})`)]} rows={[{ key: 'avg', cells: ['Average', ...wages.map((w) => <strong key={w.key}>{w.avg.toLocaleString('en-US')}</strong>)] }, ...wageCities.map((c) => ({ key: c, cells: [c, ...wages.map((w) => w.cities[c]?.toLocaleString('en-US') ?? '—')] }))]} />
          <Source>wage rates in rupees, week ended {day(weekly.date)}. An electrician is paid per point, not per day.</Source>
        </Section>
      ) : null}
    </MaterialPage>
  )
}
