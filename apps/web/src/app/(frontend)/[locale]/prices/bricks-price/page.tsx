import { notFound } from 'next/navigation'
import { parseLocale } from '@/lib/locale'
import { getMaterials } from '@/lib/materials-data'
import { buildPageMetadata } from '@/lib/seo'
import { MaterialPage, MaterialTable, Section, Source, monthName, rs } from '@/components/materials/MaterialPage'
import { BRICKS_PATH, materialsLastmod, monthlyCities, priceRange } from '@/lib/materials'

export const revalidate = 1800

// rendered on the first visit: the build must not depend on the PBS site
export async function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Params) {
  const { monthly } = await getMaterials()
  const range = priceRange(monthlyCities(monthly, 'bricks'))
  const of = (c: string) => rs(range?.list.find((x) => x.city === c)?.price)
  return buildPageMetadata({
    locale: parseLocale((await params).locale),
    title: `Bricks Price in Pakistan ${monthly.month.slice(0, 4)}: 1000 Bricks Rate in ${range?.count ?? ''} Cities`,
    description: `Rate of 1,000 first class bricks (awal eent) in the official PBS survey of ${monthName(monthly.month)}: Lahore ${of('Lahore')}, Karachi ${of('Karachi')}, Islamabad ${of('Islamabad')}, Faisalabad ${of('Faisalabad')}, Peshawar ${of('Peshawar')}. Per brick price and block rates too.`,
    enPath: BRICKS_PATH,
    absoluteTitle: true,
  })
}

export default async function BricksPricePage({ params }: Params) {
  const locale = parseLocale((await params).locale)
  if (locale === 'ur') notFound()
  const data = await getMaterials()
  const { monthly } = data
  const range = priceRange(monthlyCities(monthly, 'bricks'))
  if (!range) notFound()
  const blocks = priceRange(monthlyCities(monthly, 'blocks'))
  const of = (c: string) => range.list.find((x) => x.city === c)?.price
  const month = monthName(monthly.month)
  const each = (p: number) => `Rs ${(p / 1000).toFixed(1)}`
  const cityFaq = (c: string) => (of(c) ? [{ q: `What is the price of 1000 bricks in ${c}?`, a: `${rs(of(c))} for new first class bricks, or ${each(of(c)!)} a brick, in the official survey of ${month}.` }] : [])
  const faqs = [
    ...cityFaq('Lahore'),
    ...cityFaq('Peshawar'),
    ...cityFaq('Faisalabad'),
    { q: 'Where are bricks cheapest in Pakistan?', a: `In ${range.list.filter((x) => x.price === range.low.price).map((x) => x.city).join(' and ')}, at ${rs(range.low.price)} for 1,000. The highest rate is ${rs(range.high.price)} in ${range.high.city}.` },
    { q: 'Does this price include delivery?', a: 'The survey table does not say. Kilns usually charge for the trolley by distance, so ask for the delivered rate.' },
  ]
  return (
    <MaterialPage
      locale={locale}
      path={BRICKS_PATH}
      name="Bricks price"
      h1={`Bricks price in Pakistan ${monthly.month.slice(0, 4)}: rate of 1,000 bricks by city`}
      intro={<>In the latest official survey ({month}), 1,000 new first class bricks cost <strong>{rs(range.low.price)} to {rs(range.high.price)}</strong>, depending on the city. The middle price is {rs(range.median)}, or {each(range.median)} a brick.</>}
      ur={`پاکستان میں ایک ہزار اول اینٹ ${range.low.price.toLocaleString('en-US')} سے ${range.high.price.toLocaleString('en-US')} روپے تک ہے۔ نیچے اپنے شہر کا ریٹ دیکھیں۔`}
      share={`1,000 eent ka rate (${monthName(monthly.month, 'short')}, sarkari survey): Lahore ${rs(of('Lahore'))}, Faisalabad ${rs(of('Faisalabad'))}, Multan ${rs(of('Multan'))}. Apna sheher dekhein:`}
      dateModified={materialsLastmod(data, 'monthly').slice(0, 10)}
      faqs={faqs}
    >
      <Section id="cities" title="Rate of bricks in your city">
        <MaterialTable head={['City', '1,000 bricks', 'One brick', '5,000 bricks']} rows={range.list.map(({ city, price }) => ({ key: city, cells: [city, <strong key="p">{rs(price)}</strong>, each(price), rs(price * 5)] }))} />
        <Source>urban construction items, {month}: bricks, new, first class. The survey is monthly. The price of one brick is worked out by us.</Source>
      </Section>
      {blocks ? (
        <Section id="blocks" title="Cement block price (6 x 8 x 12 inch)">
          <MaterialTable minWidth={300} head={['City', '100 blocks', 'One block']} rows={blocks.list.map(({ city, price }) => ({ key: city, cells: [city, rs(price), `Rs ${Math.round(price / 100)}`] }))} />
          <Source>same survey, {month}. Most Punjab cities send no block rate.</Source>
        </Section>
      ) : null}
    </MaterialPage>
  )
}
