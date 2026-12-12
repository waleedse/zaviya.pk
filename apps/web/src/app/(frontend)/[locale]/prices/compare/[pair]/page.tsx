import { notFound, permanentRedirect } from 'next/navigation'
import { ApplianceCompareView } from '@/components/appliances/ApplianceViews'
import { getAppliances } from '@/lib/appliances/queries'
import { findComparePair, fullName, monthYear } from '@/lib/appliances/logic'
import { parseLocale } from '@/lib/locale'
import { buildPageMetadata } from '@/lib/seo'

export const revalidate = 1800

type Params = { params: Promise<{ locale: string; pair: string }> }

export async function generateMetadata({ params }: Params) {
  const { locale: raw, pair } = await params
  const r = findComparePair(pair, await getAppliances())
  if (!r) return { title: 'Not found', robots: { index: false } }
  const label = `${fullName(r.a)} vs ${fullName(r.b)}`
  return buildPageMetadata({
    locale: parseLocale(raw),
    title: `${label}: Price in Pakistan Compared (${monthYear()})`,
    description: `${label}: official prices in Pakistan and details side by side, which is cheaper, and links to the official source.`.slice(0, 300),
    enPath: `/prices/compare/${r.key}`,
    noindex: true, // SEO reset 3: product, compare, mobile and price-item pages stay live for readers but are not indexed
  })
}

export default async function AppliancesComparePage({ params }: Params) {
  const { locale: raw, pair } = await params
  if (parseLocale(raw) === 'ur') notFound()
  const r = findComparePair(pair, await getAppliances())
  if (!r) notFound()
  if (r.key !== pair) permanentRedirect(`/prices/compare/${r.key}`)
  // The pair is sorted by slug; show the cheaper one first
  const [a, b] = (r.a.pricePkr ?? Infinity) <= (r.b.pricePkr ?? Infinity) ? [r.a, r.b] : [r.b, r.a]
  return <ApplianceCompareView a={a} b={b} />
}
