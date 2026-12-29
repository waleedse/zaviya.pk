import { Fragment } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Plug } from 'lucide-react'
import { formatPkr } from '@zaviya/shared'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { applianceHref, PRICES_HUB } from '@/components/appliances/ApplianceViews'
import { DistrictHistory } from '@/components/appliances/DistrictHistory'
import { DistrictRatePage } from '@/components/appliances/DistrictRatePage'
import { PunjabDistrictRates } from '@/components/appliances/PunjabDistrictRates'
import { getAppliances } from '@/lib/appliances/queries'
import { cityHref, hasCityPages, rateListCities, rateListHref, rateListRows, rateListTitle, type RateListRow } from '@/lib/appliances/cities'
import { dataDay } from '@/lib/appliances/logic'
import { headlineRates, OFFICIAL_LIST_NAMES, OFFICIAL_LIST_NOTES, officialRateTitle, priceKinds, type OfficialRateList } from '@/lib/official-rates'
import { getOfficialRates } from '@/lib/official-rates-data'
import { DISTRICT_PAGES, districtDays, districtHeadline, districtListTitle, districtPageHref, districtView, PUNJAB_ISSUER, punjabLeads, punjabRow } from '@/lib/punjab-rates'
import { getPunjabDays, getPunjabRates, savedPunjabRates } from '@/lib/punjab-rates-data'
import { ROTI_NAAN_PATH } from '@/lib/roti-naan'
import { parseLocale } from '@/lib/locale'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 1800

type Params = { params: Promise<{ locale: string; city: string }> }

const rs = (n: number | null | undefined) => (n ? formatPkr(Math.round(n)) : '—')
const dateText = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' }) : '')
const withUnit = (r: RateListRow) => `${r.item.name} ${rs(r.row.avg)}${r.item.unit ? ` (${r.item.unit})` : ''}`

const surveyIso = (item: RateListRow['item']) => item.specs.find((x) => /collected on/i.test(x.label))?.value ?? item.priceUpdatedAt

async function load(city: string) {
  const [all, official, punjab] = await Promise.all([getAppliances(), getOfficialRates(city), getPunjabRates()])
  const list = rateListRows(all, city)
  const row = list && punjabRow(punjab, list.city)
  return list ? { all, official, punjab: row ? { row, date: punjab.date } : null, ...list } : null
}

/** A district without a PBS survey: its page is the notified list alone */
const loadDistrict = async (city: string) => districtView(await getPunjabRates(), savedPunjabRates, city)

/** One official list as a table: shop price first, then bachat bazaar and mandi when the list has them */
function OfficialTable({ l, issuer }: { l: OfficialRateList; issuer: string }) {
  const bachat = l.items.some((i) => i.bachat)
  const mandi = l.items.some((i) => i.mandi)
  const second = l.items.some((i) => i.second)
  return (
    <div className="mt-5">
      <h3 className="font-display text-lg font-bold">
        {OFFICIAL_LIST_NAMES[l.list]}: list of {dateText(l.listDate)}
      </h3>
      {l.issuer !== issuer ? (
        <p className="text-sm text-fg-muted">
          Issued by the{' '}
          <a href={l.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
            {l.issuer}
          </a>
        </p>
      ) : null}
      <table className="mt-2 w-full min-w-[520px] border-collapse text-start text-sm">
        <thead>
          <tr className="border-b border-border text-fg-muted">
            <th className="py-2 text-start">Item</th>
            <th className="py-2 text-start">{second ? 'Shop rate, grade 1' : 'Market (shop) rate'}</th>
            {second ? <th className="py-2 text-start">Grade 2</th> : null}
            {bachat ? <th className="py-2 text-start">Bachat bazaar</th> : null}
            {mandi ? <th className="py-2 text-start">Mandi (wholesale)</th> : null}
          </tr>
        </thead>
        <tbody>
          {l.items.map((i) => (
            <tr key={i.name} className="border-b border-border">
              <td className="py-2">
                {i.name}
                {i.nameUr ? (
                  <span className="ms-1 text-fg-muted" lang="ur">
                    ({i.nameUr})
                  </span>
                ) : null}
                <span className="block text-xs text-fg-muted">{i.unit ?? 'per kg'}</span>
              </td>
              <td className="py-2 font-semibold">{rs(i.market)}</td>
              {second ? <td className="py-2">{rs(i.second)}</td> : null}
              {bachat ? <td className="py-2">{rs(i.bachat)}</td> : null}
              {mandi ? <td className="py-2">{rs(i.mandi)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export async function generateMetadata({ params }: Params) {
  const { locale: raw, city } = await params
  const d = await load(city)
  if (!d) {
    const v = await loadDistrict(city)
    if (!v) return { title: 'Not found', robots: { index: false } }
    const day = dataDay(`${v.date}T07:00:00.000Z`)
    return buildPageMetadata({
      locale: parseLocale(raw),
      title: districtListTitle(v.row.district, day.date, day.today),
      description: `${v.row.district} government rate list of ${day.date}: ${districtHeadline(v.row).join(', ')}. ${v.items.length} items, compared with the rest of Punjab.`.slice(0, 300),
      enPath: districtPageHref(v.row.district),
      absoluteTitle: true,
    })
  }
  const top = d.official[0]
  if (top) {
    const day = dataDay(top.listDate)
    return buildPageMetadata({
      locale: parseLocale(raw),
      title: officialRateTitle(d.city, day, top.issuer),
      description: `${top.issuer} rate list of ${day.date}: ${headlineRates(top).join(', ')} per kg. ${top.items.length} items with ${priceKinds(top)}, plus atta, sugar, ghee and chicken.`.slice(0, 300),
      enPath: rateListHref(d.city),
      absoluteTitle: true,
    })
  }
  if (punjabLeads(d.punjab?.row)) {
    // the district's own notified list is newer than the weekly survey, so it names the page
    const day = dataDay(`${d.punjab!.date}T07:00:00.000Z`)
    return buildPageMetadata({
      locale: parseLocale(raw),
      title: districtListTitle(d.city, day.date, day.today),
      description: `${d.city} government rate list of ${day.date}: ${districtHeadline(d.punjab!.row).join(', ')}. Plus milk, meat, daal, rice, sugar and ghee, and weekly market averages.`.slice(0, 300),
      enPath: rateListHref(d.city),
      absoluteTitle: true,
    })
  }
  const veg = d.rows.filter((r) => r.item.category.slug === 'vegetables-fruits')
  const sample = [...veg.slice(0, 3), ...d.rows.filter((r) => r.item.category.slug !== 'vegetables-fruits').slice(0, 2)]
  return buildPageMetadata({
    locale: parseLocale(raw),
    title: rateListTitle(d.city, dataDay(surveyIso(d.rows[0]!.item)).date, dataDay(surveyIso(d.rows[0]!.item)).today),
    description: `Sabzi and grocery rates in ${d.city} this week: ${sample.map((r) => `${r.item.name} ${rs(r.row.avg)}`).join(', ')} and ${Math.max(d.rows.length - sample.length, 0)} more items, with the lowest and highest market price. Official PBS weekly survey.`.slice(0, 300),
    enPath: rateListHref(d.city),
    absoluteTitle: true,
  })
}

export default async function CityRateListPage({ params }: Params) {
  const { locale: raw, city } = await params
  if (parseLocale(raw) === 'ur') notFound()
  const d = await load(city)
  if (!d) {
    const view = await loadDistrict(city)
    if (!view) notFound()
    return <DistrictRatePage view={view} days={districtDays(await getPunjabDays(), view.row.district, view.date)} />
  }
  const { rows, all, official, punjab } = d
  const days = punjab ? districtDays(await getPunjabDays(), d.city, punjab.date) : []
  const top = official[0]
  const topDay = top ? dataDay(top.listDate) : null
  const place = d.city
  const lead = !top && punjab && punjabLeads(punjab.row) ? { rates: districtHeadline(punjab.row), ...dataDay(`${punjab.date}T07:00:00.000Z`) } : null
  const first = rows[0]!.item
  const collected = first.specs.find((s) => /collected on/i.test(s.label))?.value
  const when = collected ? dateText(collected) : dateText(first.priceUpdatedAt)
  const day = dataDay(surveyIso(first))
  const veg = rows.filter((r) => r.item.category.slug === 'vegetables-fruits')
  const cheaper = rows.filter((r) => r.row.avg < r.national)
  const others = rateListCities(all).filter((c) => c !== place)
  const groups = [...new Set(rows.map((r) => r.item.category.name))].map((name) => ({ name, rows: rows.filter((r) => r.item.category.name === name) }))
  const pick = (re: RegExp) => rows.find((r) => re.test(r.item.slug))
  const staples = [pick(/^atta-20kg/), pick(/^sugar/), pick(/^ghee-1kg/), pick(/^live-chicken/), pick(/^eggs/)].filter((r): r is RateListRow => !!r)
  const faqs = [
    ...(top && topDay
      ? [
          { q: `What is the official vegetable rate in ${place} today?`, a: `${headlineRates(top).join(', ')} per kg in shops. This is the ${top.issuer} list of ${topDay.date}${topDay.today ? '' : ', the newest one we have'}.` },
          { q: `Who sets the rate list in ${place}?`, a: `${top.issuer} issues it. ${OFFICIAL_LIST_NOTES[top.city] ?? ''}`.trim() },
        ]
      : []),
    ...(lead ? [{ q: `What is the government rate list in ${place} today?`, a: `${lead.rates.join(', ')}. This is the ${PUNJAB_ISSUER} list of ${lead.date}${lead.today ? '' : ', the newest one we have'}.` }] : []),
    ...(veg.length ? [{ q: `What is the sabzi rate list in ${place} today?`, a: `${veg.map(withUnit).join(', ')}, on average in ${place}${when ? ` in the PBS survey of ${when}` : ''}.` }] : []),
    ...(staples.length ? [{ q: `What are atta, sugar, ghee and chicken rates in ${place}?`, a: `${staples.map(withUnit).join(', ')}, this week's averages in ${place}.` }] : []),
    { q: `Is ${place} cheaper than the rest of Pakistan?`, a: `${cheaper.length} of ${rows.length} items cost less in ${place} than the national average this week.` },
    { q: top || lead ? 'Where do the weekly averages come from?' : 'Where do these rates come from?', a: "The Pakistan Bureau of Statistics' Weekly Sensitive Price Indicator, collected in 50 markets of 17 cities. These are market averages, not the district price control list, and are updated when PBS publishes, usually on Fridays." },
  ]
  const share = `Sabzi rate list ${place}${topDay ? ` (${topDay.date})` : lead ? ` (${lead.date})` : ''}: ${(top ? headlineRates(top) : lead ? lead.rates : veg.slice(0, 5).map((r) => `${r.item.name} ${rs(r.row.avg)}`)).join(', ')}. Poori list: ${absoluteUrl(rateListHref(place))}?utm_source=whatsapp&utm_medium=share&utm_campaign=price`
  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: '/' },
            { name: 'Prices', url: PRICES_HUB },
            { name: `Rate list ${place}`, url: rateListHref(place) },
          ]),
          faqJsonLd(faqs),
        ]}
      />
      <PageHero
        title={topDay ? `Sabzi rate list${topDay.today ? ' today' : ''} ${place}, ${topDay.date}` : lead ? `Rate list ${place}${lead.today ? ' today' : ''}, ${lead.date}` : `Sabzi rate list${day.today ? ' today' : ''} ${place}`}
        description={top && topDay ? `${headlineRates(top).join(', ')} per kg in ${place} shops, from the ${top.issuer} list of ${topDay.date}. Below: all ${top.items.length} items with ${priceKinds(top)}, then this week's averages for ${rows.length} groceries.` : lead ? `${lead.rates.join(', ')} in ${place}, from the government list of ${lead.date}. Below: every item on that list, then this week's market averages for ${rows.length} groceries.` : `Sabzi rate list${day.today ? ' today' : ''} in ${place}: ${veg.slice(0, 3).map(withUnit).join(', ')}${veg.length ? ' on average' : ''}${when ? `, Pakistan Bureau of Statistics survey of ${when}` : ''}. ${rows.length} items with the lowest and highest price: vegetables, fruit, atta, sugar, ghee, chicken, milk.`}
        icon={Plug}
        color="#0f766e"
        eyebrow={top ? `${top.issuer} official rates` : lead ? `Government rate list · ${place} district` : `Weekly official rates · ${place}`}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Prices', href: PRICES_HUB }, { label: `Rate list ${place}` }]}
        stats={[
          { label: 'Items', value: rows.length },
          { label: 'Cheaper than national', value: cheaper.length },
        ]}
      />
      <div className="container-wide mt-8 max-w-[960px] space-y-8">
        {top ? (
          <section aria-labelledby="official-list" className="card-surface overflow-x-auto p-4 md:p-5">
            <h2 id="official-list" className="font-display text-xl font-bold">
              {top.issuer} rate list
            </h2>
            {official.map((l) => (
              <OfficialTable key={l.list} l={l} issuer={top.issuer} />
            ))}
            <p className="mt-3 text-sm text-fg-muted">
              Source:{' '}
              <a href={top.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
                {top.issuer}, official price lists
              </a>
              . We read the numbers from the printed list. A list stays in force until the next one is issued.
              {official.some((l) => l.list === 'naan') ? (
                <>
                  {' '}
                  See also <Link href={ROTI_NAAN_PATH} className="font-semibold underline">roti and naan price in Lahore and Karachi</Link>.
                </>
              ) : null}
            </p>
          </section>
        ) : null}
        {punjab ? <PunjabDistrictRates {...punjab} /> : null}
        <DistrictHistory place={place} days={days} />
        <section aria-labelledby="rate-list" className="card-surface overflow-x-auto p-4 md:p-5">
          <h2 id="rate-list" className="font-display text-xl font-bold">
            {top || lead ? `Weekly average prices in ${place}` : `Rate list in ${place}`}
          </h2>
          <table className="mt-3 w-full min-w-[520px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-border text-fg-muted">
                <th className="py-2 text-start">Item</th>
                <th className="py-2 text-start">Average in {place}</th>
                <th className="py-2 text-start">Lowest</th>
                <th className="py-2 text-start">Highest</th>
                <th className="py-2 text-start">Pakistan average</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <Fragment key={g.name}>
                  <tr className="border-b border-border bg-surface-2">
                    <th colSpan={5} scope="colgroup" className="py-2 text-start font-display font-bold">
                      {g.name}
                    </th>
                  </tr>
                  {g.rows.map((r) => (
                    <tr key={r.item.slug} className="border-b border-border">
                      <td className="py-2">
                        <Link href={hasCityPages(r.item) ? cityHref(r.item, place) : applianceHref(r.item)} className="underline-offset-2 hover:underline">
                          {r.item.name}
                        </Link>
                        {r.item.nameUr ? <span className="ms-1 text-fg-muted">({r.item.nameUr})</span> : null}
                        {r.item.unit ? <span className="block text-xs text-fg-muted">{r.item.unit}</span> : null}
                      </td>
                      <td className="py-2 font-semibold">{rs(r.row.avg)}</td>
                      <td className="py-2">{rs(r.row.min)}</td>
                      <td className="py-2">{rs(r.row.max)}</td>
                      <td className="py-2 text-fg-muted">{rs(r.national)}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-fg-muted">
            Updated {day.date}. {when ? `Collected on ${when}. ` : ''}Source:{' '}
            <a href={first.officialUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
              Pakistan Bureau of Statistics weekly price survey
            </a>
            .
          </p>
          <div className="mt-4">
            <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-xl bg-[#25D366] px-4 font-semibold text-white">
              Share on WhatsApp
            </a>
          </div>
        </section>
        {others.length ? (
          <section aria-labelledby="other-cities">
            <h2 id="other-cities" className="font-display text-xl font-bold">
              Rate list in other cities
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {others.map((c) => (
                <li key={c}>
                  <Link href={rateListHref(c)} className="chip">
                    {c}
                  </Link>
                </li>
              ))}
              {DISTRICT_PAGES.map((c) => (
                <li key={c}>
                  <Link href={districtPageHref(c)} className="chip">
                    {c}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
