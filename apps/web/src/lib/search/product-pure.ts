import { type ProductOffer } from '@zaviya/shared'

/** Pure helpers shared by the server pages and the client components (no Meilisearch import here) */
export const discountPct = (o: ProductOffer) => (o.list_price && o.list_price > o.price ? Math.round((1 - o.price / o.list_price) * 100) : 0)

/** Offers cheapest first, in-stock ones before out-of-stock ones */
export const sortOffers = (offers: ProductOffer[], by: 'price' | 'discount' = 'price') =>
  [...offers].sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || (by === 'discount' ? discountPct(b) - discountPct(a) || a.price - b.price : a.price - b.price))

/** Compare page URL of two products: ids in a fixed order, so A vs B and B vs A are one page */
export const compareHref = (a: string, b: string) => {
  const [x, y] = a < b ? [a, b] : [b, a]
  return `/products/compare?a=${encodeURIComponent(x)}&b=${encodeURIComponent(y)}`
}

export const productHref = (id: string) => `/product/${id}`

/** Short plain-text description for a meta tag */
export const clip = (s: string | null | undefined, n: number) => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim()
  if (t.length <= n) return t
  const cut = t.slice(0, n - 1)
  return `${/\s/.test(t[n - 1]!) ? cut : cut.replace(/\s+\S*$/, '')}…`
}

/** "December 2026" in Pakistan time, for titles of pages whose prices change daily */
export const monthYearPk = (now: Date = new Date()) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', month: 'long', year: 'numeric' }).format(now)

/**
 * The product's name as people search it: the store title up to its first separator ("|", " - ", "(", ","),
 * at most 60 characters on a word boundary. "ST12 High Bass Handsfree Earphones with Mic | Universal ..." -> "ST12 High Bass Handsfree Earphones with Mic"
 */
export function productSearchName(title: string, max = 60): string {
  let t = title.replace(/\s+/g, ' ').trim()
  const cut = t.search(/\s[|–—]\s|\s-\s|\s?\(|,\s/)
  if (cut >= 12) t = t.slice(0, cut).trim()
  if (t.length > max) t = t.slice(0, max).replace(/\s+\S*$/, '')
  return t.replace(/[\s,;:|–—-]+$/, '')
}

/** Budget pages: /prices/c/<category>/under-<rupees>. Only these steps exist, so the number of pages stays small. */
export const BUDGET_STEPS = [15_000, 25_000, 30_000, 40_000, 50_000, 70_000, 100_000, 150_000, 200_000, 300_000, 500_000] as const

export function budgetFromSegment(seg: string | undefined): number | null {
  const m = /^under-(\d{4,6})$/.exec(seg ?? '')
  const n = m ? Number(m[1]) : NaN
  return (BUDGET_STEPS as readonly number[]).includes(n) ? n : null
}

/** 100000 -> "Rs 1 lakh", 150000 -> "Rs 1.5 lakh", 50000 -> "Rs 50,000" (how Pakistanis search it) */
export function budgetLabel(n: number): string {
  return n >= 100_000 ? `Rs ${String(n / 100_000).replace(/\.0$/, '')} lakh` : `Rs ${n.toLocaleString('en-US')}`
}

export const budgetHref = (catPath: string, n: number) => `${catPath}/under-${n}`
