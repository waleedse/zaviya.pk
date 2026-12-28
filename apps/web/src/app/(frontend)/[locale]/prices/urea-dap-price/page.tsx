import { notFound } from 'next/navigation'
import { parseLocale } from '@/lib/locale'
import { getMaterials } from '@/lib/materials-data'
import { buildPageMetadata } from '@/lib/seo'
import { MaterialPage, MaterialTable, Section, Source, day, rs } from '@/components/materials/MaterialPage'
import { FERTILIZERS, FERTILIZER_PATH, changeText, materialsLastmod, priceRange } from '@/lib/materials'

export const revalidate = 1800

// rendered on the first visit: the build must not depend on the PBS site
export async function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Params) {
  const { weekly } = await getMaterials()
  const { sona, dap, can } = weekly.fertilizer
  return buildPageMetadata({
    locale: parseLocale((await params).locale),
    title: `Urea and DAP Price in Pakistan Today (${day(weekly.date, 'short')}), 50 kg`,
    description: `Fertilizer price per 50 kg bag, week ended ${day(weekly.date)}: Sona urea ${rs(sona?.avg)}, DAP ${rs(dap?.avg)}, CAN ${rs(can?.avg)}. City rates for Lahore, Multan, Bahawalpur, Hyderabad, Sukkur and Peshawar from the official PBS survey.`,
    enPath: FERTILIZER_PATH,
    absoluteTitle: true,
  })
}

export default async function UreaDapPricePage({ params }: Params) {
  const locale = parseLocale((await params).locale)
  if (locale === 'ur') notFound()
  const data = await getMaterials()
  const { weekly } = data
  const { sona, urea, dap, can } = weekly.fertilizer
  const range = sona && priceRange(sona.cities)
  const dapRange = dap && priceRange(dap.cities)
  if (!sona || !dap || !range || !dapRange) notFound()
  const week = day(weekly.date)
  const listed = FERTILIZERS.flatMap((f) => (weekly.fertilizer[f.key] ? [{ ...f, ...weekly.fertilizer[f.key]! }] : []))
  const cities = Object.keys({ ...sona.cities, ...dap.cities })
  // nitrogen by weight: urea 46%, CAN 26%
  const perKgN = (bag: number, share: number) => `Rs ${Math.round(bag / (50 * share))}`
  const faqs = [
    { q: 'What is the price of a 50 kg bag of urea in Pakistan today?', a: `Sona urea is ${rs(sona.avg)} on average${urea ? ` and other urea brands ${rs(urea.avg)}` : ''}, in the official survey of the week ended ${week}.` },
    { q: 'What is the DAP price in Pakistan today?', a: `${rs(dap.avg)} for 50 kg on average. It is lowest in ${dapRange.low.city} at ${rs(dapRange.low.price)} and highest in ${dapRange.high.city} at ${rs(dapRange.high.price)}.` },
    { q: 'Where is urea cheapest?', a: `In ${range.low.city}, at ${rs(range.low.price)} for a bag of Sona urea. ${range.high.city} pays the most, ${rs(range.high.price)}.` },
    ...(can ? [{ q: 'Is CAN cheaper than urea?', a: `The bag is cheaper (${rs(can.avg)}), but it holds 26% nitrogen against 46% in urea. One kg of nitrogen costs about ${perKgN(can.avg, 0.26)} in CAN and ${perKgN(sona.avg, 0.46)} in urea.` }] : []),
    { q: 'Is this the company price?', a: 'No. It is what shops charged in the survey. The price printed by the company can be lower than the shop price.' },
  ]
  return (
    <MaterialPage
      locale={locale}
      path={FERTILIZER_PATH}
      name="Urea and DAP price"
      h1="Urea and DAP price in Pakistan today, 50 kg bag"
      intro={<>A 50 kg bag of <strong>Sona urea costs {rs(sona.avg)}</strong> and <strong>DAP {rs(dap.avg)}</strong> on average in Pakistan (week ended {week}). Urea is cheapest in {range.low.city} at {rs(range.low.price)}.</>}
      ur={`سونا یوریا کی 50 کلو بوری اوسطاً ${sona.avg.toLocaleString('en-US')} روپے اور ڈی اے پی ${dap.avg.toLocaleString('en-US')} روپے ہے۔`}
      share={`Khaad ki qeemat (${day(weekly.date, 'short')}): Sona urea ${rs(sona.avg)}, DAP ${rs(dap.avg)} fi bori. Apna sheher dekhein:`}
      dateModified={materialsLastmod(data, 'weekly').slice(0, 10)}
      faqs={faqs}
    >
      <Section id="all" title="Fertilizer prices this week">
        <MaterialTable
          minWidth={560}
          head={['Fertilizer', '50 kg bag', 'Since last week', 'Since last year']}
          rows={listed.map((f) => ({ key: f.key, cells: [<>{f.name}<span lang="ur" dir="rtl" className="block font-normal text-fg-muted">{f.ur}</span></>, <strong key="p">{rs(f.avg)}</strong>, changeText(f.avg, f.weekAgo) ?? '—', changeText(f.avg, f.yearAgo) ?? '—'] }))}
        />
        <Source>average shop price, week ended {week}. New figures come every week.</Source>
      </Section>
      <Section id="cities" title="Urea and DAP rate in your city">
        <MaterialTable minWidth={460} head={['City', 'Sona urea', 'Other urea', 'DAP', 'CAN']} rows={cities.map((c) => ({ key: c, cells: [c, <strong key="p">{rs(sona.cities[c])}</strong>, rs(urea?.cities[c]), rs(dap.cities[c]), rs(can?.cities[c])] }))} />
        <p className="mt-2 text-sm text-fg-muted">A dash means the survey had no rate for that city.</p>
      </Section>
      {can ? (
        <Section id="nitrogen" title="Which bag gives cheaper nitrogen?">
          <MaterialTable
            minWidth={360}
            head={['Fertilizer', 'Nitrogen in the bag', 'One kg of nitrogen costs']}
            rows={[
              { key: 'urea', cells: ['Sona urea (46%)', '23 kg', <strong key="p">{perKgN(sona.avg, 0.46)}</strong>] },
              { key: 'can', cells: ['CAN (26%)', '13 kg', perKgN(can.avg, 0.26)] },
            ]}
          />
          <p className="mt-2 text-sm text-fg-muted">Worked out by us from the average prices above. DAP is bought for phosphorus, so it is not compared here.</p>
        </Section>
      ) : null}
    </MaterialPage>
  )
}
