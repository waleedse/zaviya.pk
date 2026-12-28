import { notFound } from 'next/navigation'
import { parseLocale } from '@/lib/locale'
import { getMaterials } from '@/lib/materials-data'
import { buildPageMetadata } from '@/lib/seo'
import { MaterialPage, MaterialTable, Section, Source, day, monthName, rs } from '@/components/materials/MaterialPage'
import { CEMENT_PATH, changeText, materialsLastmod, monthlyCities, priceRange } from '@/lib/materials'

export const revalidate = 1800

// rendered on the first visit: the build must not depend on the PBS site
export async function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Params) {
  const { weekly } = await getMaterials()
  const { cities, avg } = weekly.cement
  return buildPageMetadata({
    locale: parseLocale((await params).locale),
    title: `Cement Price in Pakistan Today (${day(weekly.date, 'short')}): City Rates`,
    description: `Cement price per 50 kg bag, week ended ${day(weekly.date)}: Pakistan average ${rs(avg)}, Lahore ${rs(cities.Lahore)}, Karachi ${rs(cities.Karachi)}, Islamabad ${rs(cities.Islamabad)}, Peshawar ${rs(cities.Peshawar)}. Official PBS survey, all cities and last year's price.`,
    enPath: CEMENT_PATH,
    absoluteTitle: true,
  })
}

export default async function CementPricePage({ params }: Params) {
  const locale = parseLocale((await params).locale)
  if (locale === 'ur') notFound()
  const data = await getMaterials()
  const { weekly, monthly } = data
  const { avg, weekAgo, yearAgo, cities } = weekly.cement
  const range = priceRange(cities)
  if (!range) notFound()
  const others = Object.entries(monthlyCities(monthly, 'cement')).filter(([c]) => !cities[c]).sort((a, b) => a[1] - b[1])
  const week = day(weekly.date)
  const faqs = [
    ...(cities.Lahore ? [{ q: 'What is the cement price in Lahore today?', a: `${rs(cities.Lahore)} for a 50 kg bag on average, in the official survey of the week ended ${week}.` }] : []),
    ...(cities.Karachi ? [{ q: 'What is the cement price in Karachi today?', a: `${rs(cities.Karachi)} for a 50 kg bag on average, in the same survey.` }] : []),
    { q: 'What is the price of cement per kg?', a: `About Rs ${(avg / 50).toFixed(1)} a kg, at the national average of ${rs(avg)} for 50 kg.` },
    { q: 'How many bags of cement are in one ton?', a: `20 bags of 50 kg. At the national average that costs ${rs(avg * 20)}.` },
    { q: 'Which cement brand is this price for?', a: 'The Bureau of Statistics publishes one average for local cement and does not name brands. A dealer\'s price for DG, Lucky, Bestway, Maple Leaf or Fauji can be higher or lower.' },
  ]
  return (
    <MaterialPage
      locale={locale}
      path={CEMENT_PATH}
      name="Cement price"
      h1="Cement price in Pakistan today, per 50 kg bag"
      intro={<>A 50 kg bag of cement costs <strong>{rs(avg)}</strong> on average in Pakistan (week ended {week}). It is cheapest in {range.low.city} at {rs(range.low.price)} and dearest in {range.high.city} at {rs(range.high.price)}.</>}
      ur={`پاکستان میں سیمنٹ کی 50 کلو بوری کی اوسط قیمت ${avg.toLocaleString('en-US')} روپے ہے۔ نیچے اپنے شہر کا ریٹ دیکھیں۔`}
      share={`Cement ki qeemat (${day(weekly.date, 'short')}): Lahore ${rs(cities.Lahore)}, Karachi ${rs(cities.Karachi)}, Islamabad ${rs(cities.Islamabad)}. Apna sheher dekhein:`}
      dateModified={materialsLastmod(data, 'weekly').slice(0, 10)}
      faqs={faqs}
    >
      <Section id="cities" title="Cement price in your city">
        <MaterialTable head={['City', '50 kg bag', '20 bags (1 ton)', 'Against the average']} rows={range.list.map(({ city, price }) => ({ key: city, cells: [city, <strong key="p">{rs(price)}</strong>, rs(price * 20), price === avg ? 'same' : `Rs ${Math.abs(price - avg)} ${price < avg ? 'less' : 'more'}`] }))} />
        <Source>average shop price in {range.count} cities, week ended {week}. New figures come every week.</Source>
      </Section>
      <Section id="change" title="Is cement getting cheaper?">
        <MaterialTable
          minWidth={300}
          head={['', 'Average bag', 'Change since then']}
          rows={[
            { key: 'now', cells: [`Week ended ${day(weekly.date, 'short')}`, <strong key="p">{rs(avg)}</strong>, ''] },
            ...(weekAgo ? [{ key: 'week', cells: ['One week earlier', rs(weekAgo), changeText(avg, weekAgo)] }] : []),
            ...(yearAgo ? [{ key: 'year', cells: ['One year earlier', rs(yearAgo), changeText(avg, yearAgo)] }] : []),
          ]}
        />
      </Section>
      <Section id="cost" title="What a larger order costs">
        <MaterialTable minWidth={300} head={['Bags', 'At the average price', `In ${range.low.city} (lowest)`, `In ${range.high.city} (highest)`]} rows={[10, 50, 100, 400].map((n) => ({ key: String(n), cells: [`${n} bags`, rs(n * avg), rs(n * range.low.price), rs(n * range.high.price)] }))} />
        <p className="mt-2 text-sm text-fg-muted">Delivery and unloading are extra. The totals are worked out by us from the prices above.</p>
      </Section>
      {others.length ? (
        <Section id="other-cities" title="Other cities, from the monthly survey">
          <MaterialTable minWidth={280} head={['City', '50 kg bag']} rows={others.map(([city, p]) => ({ key: city, cells: [city, rs(p)] }))} />
          <Source>urban construction items, {monthName(monthly.month)}. These cities are surveyed once a month.</Source>
        </Section>
      ) : null}
    </MaterialPage>
  )
}
