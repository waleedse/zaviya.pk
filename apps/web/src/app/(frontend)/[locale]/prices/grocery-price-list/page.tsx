import Link from 'next/link'
import { Fragment } from 'react'
import { notFound } from 'next/navigation'
import { formatPkr } from '@zaviya/shared'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { rateListCities, rateListHref } from '@/lib/appliances/cities'
import { GROCERY_LIST_CSV, GROCERY_LIST_PATH, groceryList, groceryListDay, type GroceryListRow } from '@/lib/appliances/grocery-guide'
import { getAppliances } from '@/lib/appliances/queries'
import { parseLocale } from '@/lib/locale'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 1800

// not rendered at build: the database is not reachable there and an empty list would be cached
export async function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ locale: string }> }

const rs = (n: number) => formatPkr(Math.round(n))
const dayText = (iso: string | undefined, month: 'short' | 'long' = 'long') => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric', timeZone: 'Asia/Karachi' }) : '')
const itemHref = (r: GroceryListRow) => `/prices/${r.item.category.slug}/${r.item.slug}`

async function load() {
  const all = await getAppliances()
  const groups = groceryList(all)
  const rows = groups.flatMap((g) => g.rows)
  return { groups, rows, day: groceryListDay(all), cities: rateListCities(all).sort(), source: rows[0]?.item.officialUrl }
}

export async function generateMetadata({ params }: Params) {
  const locale = parseLocale((await params).locale)
  const { rows, day } = await load()
  const find = (slug: string) => rows.find((r) => r.item.slug === slug)?.price
  const [atta, sugar, milk] = [find('atta-20kg-price'), find('sugar-price'), find('fresh-milk-price')]
  return buildPageMetadata({
    locale,
    title: `Price List of Grocery Items in Pakistan${day ? ` (${dayText(day, 'short')})` : ''}`,
    description: `${rows.length} grocery items with this week's official price${atta && sugar && milk ? `: atta 20 kg ${rs(atta)}, sugar ${rs(sugar)} a kg, milk ${rs(milk)} a litre` : ''}. Average, cheapest and dearest city for each, from the PBS survey of 17 cities.`,
    enPath: GROCERY_LIST_PATH,
    absoluteTitle: true,
    noindex: rows.length < 10,
  })
}

const Change = ({ r }: { r: GroceryListRow }) => {
  const abs = r.week ? Math.round(r.week.abs) : null
  if (abs == null) return <>—</>
  if (abs === 0) return <span className="text-fg-muted">Same</span>
  return <span className="whitespace-nowrap font-semibold">{abs > 0 ? '▲' : '▼'} {rs(Math.abs(abs))}</span>
}

export default async function GroceryPriceListPage({ params }: Params) {
  const locale = parseLocale((await params).locale)
  if (locale === 'ur') notFound()
  const { groups, rows, day, cities, source } = await load()
  if (!rows.length) notFound()
  const moved = rows.filter((r) => r.week && Math.round(r.week.abs) !== 0).sort((x, y) => y.week!.pct - x.week!.pct)
  const up = moved.filter((r) => r.week!.abs > 0).slice(0, 5)
  const down = moved.filter((r) => r.week!.abs < 0).reverse().slice(0, 5)
  const at = (slug: string) => rows.find((r) => r.item.slug === slug)
  const staples = ['atta-20kg-price', 'sugar-price', 'ghee-1kg-price', 'fresh-milk-price', 'eggs-price', 'live-chicken-price'].map(at).filter((r): r is GroceryListRow => !!r)
  const share = `Pakistan grocery price list (${dayText(day, 'short')}): ${staples.map((r) => `${r.item.name} ${rs(r.price)}`).join(', ')}. ${rows.length} cheezon ki list: ${absoluteUrl(GROCERY_LIST_PATH)}?utm_source=whatsapp&utm_medium=share&utm_campaign=price`
  const faqs = [
    { q: 'Where do these grocery prices come from?', a: `From the Pakistan Bureau of Statistics' weekly price survey, which collects prices in 50 markets of 17 cities. This list is from the survey of ${dayText(day)}.` },
    { q: 'How often does this price list change?', a: 'Once a week, when PBS puts out its new survey, usually on Fridays. The page then shows the new prices and the change since the week before.' },
    { q: 'Why does my shop charge a different price?', a: 'The figure is an average of many shops in 17 cities. The cheapest and dearest city are shown beside it, and each item page has the lowest and highest price found in every city.' },
    { q: 'Can I use this list on my own website or in a report?', a: 'Yes. Download the CSV file and name Zaviya.pk with a link to this page as the source; the original figures belong to the Pakistan Bureau of Statistics.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: '/' },
            { name: 'Prices', url: '/prices' },
            { name: 'Grocery price list', url: GROCERY_LIST_PATH },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'Dataset',
            name: 'Grocery prices in Pakistan by city',
            description: `Lowest, average and highest price of ${rows.length} grocery items in 17 cities of Pakistan, from the weekly survey of the Pakistan Bureau of Statistics.`,
            url: absoluteUrl(GROCERY_LIST_PATH),
            isAccessibleForFree: true,
            ...(day ? { dateModified: new Date(day).toISOString().slice(0, 10) } : {}),
            ...(source ? { isBasedOn: source } : {}),
            spatialCoverage: 'Pakistan',
            creator: { '@type': 'Organization', name: 'Zaviya', url: absoluteUrl('/') },
            distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: absoluteUrl(GROCERY_LIST_CSV) }],
          },
          faqJsonLd(faqs),
        ]}
      />
      <section className="border-b border-border bg-surface py-6 md:py-9">
        <div className="container-wide flex max-w-[960px] flex-col gap-3">
          <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
            <Link href="/" className="hover:underline">Home</Link> › <Link href="/prices" className="hover:underline">Prices</Link> › Grocery price list
          </nav>
          <h1 className="font-display text-[clamp(1.7rem,1.3rem+1.8vw,2.6rem)] font-extrabold leading-tight">Price list of grocery items in Pakistan</h1>
          <p>
            {rows.length} everyday items with their official price from the survey of <strong>{dayText(day)}</strong>: {staples.map((r) => `${r.item.name} ${rs(r.price)}`).join(', ')}.
          </p>
          <p lang="ur" dir="rtl">پاکستان میں راشن کی {rows.length} چیزوں کی سرکاری قیمتیں، سستے اور مہنگے شہر کے ساتھ</p>
          <div className="flex flex-wrap gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-xl bg-whatsapp px-4 font-semibold text-white">Share on WhatsApp</a>
            <a href={GROCERY_LIST_CSV} className="inline-flex h-11 items-center rounded-xl border border-border bg-bg px-4 font-semibold">Download CSV</a>
          </div>
        </div>
      </section>

      <div className="container-wide mt-6 max-w-[960px] space-y-9">
        <section aria-labelledby="all-items">
          <h2 id="all-items" className="font-display text-2xl font-bold">All items, average of 17 cities</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full min-w-[560px] border-collapse text-start text-sm">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  {['Item', 'Average price', 'Since last week', 'Cheapest city', 'Dearest city'].map((h) => (
                    <th key={h} scope="col" className="p-3 text-start font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <Fragment key={g.category.slug}>
                    <tr className="border-b border-border bg-surface-2">
                      <th scope="colgroup" colSpan={5} className="p-3 text-start font-bold">
                        <Link href={`/prices/${g.category.slug}`} className="hover:underline">{g.category.name}</Link>
                      </th>
                    </tr>
                    {g.rows.map((r) => (
                      <tr key={r.item.slug} className="border-b border-border">
                        <th scope="row" className="p-3 text-start font-medium">
                          <Link href={itemHref(r)} className="font-semibold hover:underline">{r.item.name}</Link>
                          {r.item.nameUr ? <span lang="ur" dir="rtl" className="block text-fg-muted">{r.item.nameUr}</span> : null}
                        </th>
                        <td className="p-3 font-bold tabular-nums">{rs(r.price)}</td>
                        <td className="p-3 tabular-nums"><Change r={r} /></td>
                        <td className="p-3 tabular-nums">{r.cheapest.city} {rs(r.cheapest.avg)}</td>
                        <td className="p-3 tabular-nums">{r.costliest.city} {rs(r.costliest.avg)}</td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fg-muted">
            Source: Pakistan Bureau of Statistics, weekly Sensitive Price Indicator.{' '}
            {source ? <a href={source} target="_blank" rel="noopener" className="underline">Open the PBS release</a> : null}
          </p>
        </section>

        {up.length || down.length ? (
          <section aria-labelledby="moved" className="grid gap-6 md:grid-cols-2">
            <h2 id="moved" className="font-display text-2xl font-bold md:col-span-2">What changed since last week</h2>
            {([['Dearer', up], ['Cheaper', down]] as const).map(([label, list]) =>
              list.length ? (
                <div key={label}>
                  <h3 className="font-bold">{label}</h3>
                  <ul className="mt-2 divide-y divide-border">
                    {list.map((r) => (
                      <li key={r.item.slug} className="flex justify-between gap-3 py-2">
                        <Link href={itemHref(r)} className="hover:underline">{r.item.name}</Link>
                        <span className="whitespace-nowrap tabular-nums">{rs(r.week!.from)} → {rs(r.price)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
          </section>
        ) : null}

        <section aria-labelledby="by-city">
          <h2 id="by-city" className="font-display text-2xl font-bold">Price list of your city</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {cities.map((c) => (
              <li key={c}><Link href={rateListHref(c)} className="chip">{c} rate list</Link></li>
            ))}
            <li><Link href="/prices/cheapest-city" className="chip">Cheapest city this week</Link></li>
            <li><Link href="/prices/punjab-rate-list" className="chip">Punjab rate list, 41 districts</Link></li>
            <li><Link href="/prices/roti-naan-price" className="chip">Roti and naan price</Link></li>
          </ul>
        </section>
        <FAQAccordion faqs={faqs} locale={locale} />
      </div>
    </div>
  )
}
