import { offersFor } from '@/lib/offers/queries'
import { notFound } from 'next/navigation'
import { HondaBikeSections } from '@/components/appliances/HondaBikeSections'
import { ApplianceListView, AppliancePageView } from '@/components/appliances/ApplianceViews'
import { GroceryGuide } from '@/components/appliances/GroceryGuide'
import { INDEXABLE_GROCERY_ITEMS } from '@/lib/appliances/cities'
import { INDEXABLE_BIKES, bikeFaqs, bikePageIndexable, onRoadPunjab } from '@/lib/appliances/honda-bikes'
import { getAppliances } from '@/lib/appliances/queries'
import {
  categoryBySlug,
  categoryFaqs,
  categorySummaries,
  fullName,
  monthYear,
  productFaqs,
  sourceText,
  similarAppliances,
  sortByPrice,
} from '@/lib/appliances/logic'
import { itemTitle, searchName } from '@/lib/appliances/searchNames'
import { parseLocale } from '@/lib/locale'
import { buildPageMetadata } from '@/lib/seo'

export const revalidate = 1800

type Params = { params: Promise<{ locale: string; category: string; slug: string }> }

/** /prices/<category>/<brand> is a brand list (a brand with items in this category); anything else is a product slug */
const isBrandIn = (all: { brand: { slug: string; kind: string }; category: { slug: string } }[], category: string, slug: string) =>
  all.some((a) => a.category.slug === category && a.brand.slug === slug && a.brand.kind !== 'source')

export async function generateMetadata({ params }: Params) {
  const { locale: raw, category, slug } = await params
  const locale = parseLocale(raw)
  const cat = categoryBySlug(category)
  if (!cat) return { title: 'Not found', robots: { index: false } }
  const all = await getAppliances()
  const when = monthYear()
  if (isBrandIn(all, category, slug)) {
    const items = all.filter((a) => a.category.slug === category && a.brand.slug === slug)
    const name = items[0]!.brand.name
    return buildPageMetadata({
      locale,
      title: `${name} ${cat.name} Prices in Pakistan ${when}`,
      description: `${items.length} ${name} ${cat.name.toLowerCase()} with official PKR prices from ${sourceText(items[0]!)}, specs, price history and comparisons.`,
      enPath: `/prices/${category}/${slug}`,
      absoluteTitle: true,
      noindex: true, // SEO reset 3: product, compare, mobile and price-item pages stay live for readers but are not indexed
    })
  }
  const a = all.find((x) => x.slug === slug && x.category.slug === category)
  if (!a) return { title: 'Not found', robots: { index: false } }
  const full = fullName(a)
  const grocery = a.brand.kind === 'source'
  const rs = a.pricePkr ? `Rs ${a.pricePkr.toLocaleString('en-US')}` : null
  const title = itemTitle(a, when)
  const road = bikePageIndexable(a.slug) ? onRoadPunjab(a.slug, a.pricePkr) : null
  const description = road
    ? `${searchName(a)} price in Pakistan: ${rs} on the official Honda store, about Rs ${road.total.toLocaleString('en-US')} with registration, token and smart card in Punjab. Versions compared, price changes since 2025.`
    : grocery
    ? `${searchName(a)} today: ${rs ? `${rs}${a.unit ? ` for ${a.unit}` : ''} on average this week` : `${a.name}, no average this week`}, with the lowest and highest price in ${a.cityPrices.length || 17} cities from the PBS weekly survey, and the price history.`
    : `${full} price in Pakistan: ${rs ? `${rs} on ${sourceText(a)}` : 'not shown by the maker yet'}. ${a.category.group === 'vehicles' ? 'Variants, ex-factory price, price history and comparisons.' : `Specs, price history, similar ${cat.name.toLowerCase()} and where to buy.`}`
  return buildPageMetadata({
    locale,
    title,
    description: description.slice(0, 300),
    enPath: `/prices/${category}/${slug}`,
    ogImage: a.imageUrl,
    absoluteTitle: false,
    noindex: !road && !(INDEXABLE_GROCERY_ITEMS.includes(a.slug) && a.pricePkr), // SEO reset 3 hid item pages; the hand-picked bikes (INDEXABLE_BIKES) are open while they have a price
  })
}

export default async function ApplianceOrBrandPage({ params }: Params) {
  const { locale: raw, category, slug } = await params
  if (parseLocale(raw) === 'ur') notFound()
  const cat = categoryBySlug(category)
  if (!cat) notFound()
  const all = await getAppliances()
  if (isBrandIn(all, category, slug)) {
    const inCat = sortByPrice(all.filter((a) => a.category.slug === category))
    const items = inCat.filter((a) => a.brand.slug === slug)
    if (!items.length) notFound()
    const name = items[0]!.brand.name
    const brands = [...new Set(inCat.map((a) => a.brand.slug))].map((b) => ({ slug: b, name: inCat.find((a) => a.brand.slug === b)!.brand.name, count: inCat.filter((a) => a.brand.slug === b).length }))
    return (
      <ApplianceListView
        title={`${name} ${cat.name.toLowerCase()} prices in Pakistan`}
        description={`Official prices of ${items.length} ${name} ${cat.name.toLowerCase()} from ${sourceText(items[0]!)}, cheapest first.`}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Prices', href: '/prices' }, { label: cat.name, href: `/prices/${category}` }, { label: name }]}
        items={items}
        summaries={categorySummaries(all)}
        category={cat}
        brands={brands}
        activeBrand={slug}
        faqs={categoryFaqs(cat, items, name)}
      />
    )
  }
  const a = all.find((x) => x.slug === slug && x.category.slug === category)
  if (!a) notFound()
  const offers = await offersFor('appliance', a.slug)
  const models = (INDEXABLE_BIKES[a.slug] ?? []).map((s) => all.find((x) => x.slug === s)).filter((x) => !!x)
  return (
    <AppliancePageView
      a={a}
      similar={similarAppliances(a, all, 6)}
      faqs={[...productFaqs(a), ...bikeFaqs(a, models)]}
      offers={offers}
      extra={models.length ? <HondaBikeSections a={a} models={models} /> : <GroceryGuide a={a} />}
    />
  )
}
