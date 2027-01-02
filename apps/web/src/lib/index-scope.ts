/**
 * SEO reset 3 (13 Dec 2026): which URLs we want Google to rank. One place for the sitemap and for the page metadata.
 * Plan: ~/.zaviya-agents/shared/SEO-RESET-PLAN-2026-12-12.md (steps 3 and 4).
 */
import { BANKS_PATH, BANKS_UPDATED } from './bank-days'
import { KEROSENE_PATH, KEROSENE_READ_ON } from './kerosene-price'
import { CHALLAN_PATH, CHALLAN_READ_ON } from './karachi-challan'
import { PB_CHALLAN_PATH, PB_READ_ON } from './punjab-challan'
import { STAMP_PATH, STAMP_READ_ON } from './stamp-paper'
import { LPG_UPDATED } from './lpg-price'
import { TOLL_PATH, TOLL_READ_ON } from './toll-tax'
import { LATE_FILER_PATH, LATE_READ_ON } from './late-filer'
import { RAMADAN_UPDATED, ramadanSitemapPaths } from './ramadan-2027'

/**
 * Urdu pages with real Urdu search demand. Every other /ur/ page is `noindex, follow` and carries no hreflang
 * (and no English page points at it). First path segment after /ur; '' is the Urdu home page.
 * Note: results, winter vacations and BISP are English-only pages today (/ur/... redirects to the English URL),
 * so they only matter here if an Urdu version is ever built.
 */
export const URDU_INDEXABLE_SEGMENTS: ReadonlySet<string> = new Set([
  '',
  'results',
  'namaz-timings',
  'gold-rate-today-pakistan',
  'petrol-price-today-pakistan',
  'winter-vacations-2026-27',
  'bisp-8171-pakistan',
  'fuel-relief-9771-pakistan',
])

/** Urdu pages that render in Urdu (no redirect to English) and are listed in sitemap.xml, with the English twin. */
export const URDU_SITEMAP_PATHS: readonly string[] = ['/ur', '/ur/gold-rate-today-pakistan', '/ur/petrol-price-today-pakistan', '/ur/namaz-timings']

/** '/ur/namaz-timings/lahore?x=1' -> 'namaz-timings'; '/ur' -> ''; not an Urdu path -> undefined */
export function urduSegment(path: string): string | undefined {
  const p = path.split(/[?#]/)[0]!.replace(/\/+$/, '')
  if (p === '/ur') return ''
  if (!p.startsWith('/ur/')) return undefined
  return p.slice(4).split('/')[0]!.toLowerCase()
}

/** true when this /ur/ URL may be indexed (and may be named in hreflang). Paths that are not /ur/ are not judged here. */
export function urduIndexable(path: string | undefined): boolean {
  if (!path) return false
  const seg = urduSegment(path)
  return seg !== undefined && URDU_INDEXABLE_SEGMENTS.has(seg)
}

/** Namaz timings: the hub (Karachi) plus the nine next-biggest cities. Every other city page stays live but is not listed. */
export const NAMAZ_SITEMAP_CITY_COUNT = 10

/**
 * Own-data categories under /prices listed in the sitemap, besides the hub and the city rate lists. Picked by what people
 * open (page views, 28 days to 22 Dec 2026), not by size: the size order listed fans and air coolers in December and left
 * out motorcycles, vegetables and cars. Change it with ~/.zaviya-agents/shared/tools/visited-not-in-sitemap.sh in hand.
 */
export const PRICES_SITEMAP_CATEGORIES: readonly string[] = [
  'vegetables-fruits',
  'meat-chicken-eggs',
  'atta-rice',
  'milk-dairy',
  'cooking-oil-ghee',
  'motorcycles',
  'cars',
  'room-heaters',
  'water-heaters',
]

/** Biggest store categories (/prices/c/...) listed in the sitemap. */
export const PRICES_SITEMAP_STORE_CATEGORIES = 6

/** Real lastmod (YYYY-MM-DD) for core tool pages whose content date we know; others carry none. Keep in step with the page's own "Updated" date. */
export const CORE_TOOL_LASTMOD: Readonly<Record<string, string>> = {
  '/hec-degree-attestation-fee': '2026-12-13',
  '/police-character-certificate-fee-punjab': '2026-12-14',
  '/token-tax-punjab': '2026-12-15',
  '/prize-bond-schedule': '2026-12-25',
  '/sbp-policy-rate': '2026-12-25',
  '/shab-e-meraj-shab-e-barat-2027': '2026-12-25',
  '/public-holidays-2027-pakistan': '2026-12-29',
  [BANKS_PATH]: BANKS_UPDATED,
  [TOLL_PATH]: TOLL_READ_ON,
  [CHALLAN_PATH]: CHALLAN_READ_ON,
  [PB_CHALLAN_PATH]: PB_READ_ON,
  [STAMP_PATH]: STAMP_READ_ON,
  [KEROSENE_PATH]: KEROSENE_READ_ON,
  '/lpg-price-today-pakistan': LPG_UPDATED,
  '/basant-2027-lahore': '2026-12-26',
  ...Object.fromEntries(ramadanSitemapPaths().map((p) => [p, RAMADAN_UPDATED])),
  '/fuel-relief-9771-pakistan': '2026-12-26',
  [LATE_FILER_PATH]: LATE_READ_ON,
  '/income-tax-return-deadline-pakistan': '2026-12-27',
  '/bisp-8171-pakistan': '2026-12-26',
  '/passport-office-nadra': '2026-12-26',
  '/passport-fee-pakistan': '2026-12-26',
}

/** Daily tools and data pages that are listed in sitemap.xml (English), in addition to DATA_PAGES, the hubs and the articles. */
export const CORE_TOOL_PATHS: readonly string[] = [
  '/riyal-dirham-rate-pakistan',
  '/petrol-price-today-pakistan/history',
  '/lpg-price-today-pakistan',
  '/passport-fee-pakistan',
  '/passport-office-nadra',
  '/cnic-fee-pakistan',
  '/hec-degree-attestation-fee',
  '/police-character-certificate-fee-punjab',
  '/driving-licence-fee-punjab',
  '/token-tax-punjab',
  '/bisp-8171-pakistan',
  '/fuel-relief-9771-pakistan',
  '/sbp-policy-rate',
  '/income-tax-return-deadline-pakistan',
  LATE_FILER_PATH,
  '/loan-emi-calculator-pakistan',
  '/shab-e-meraj-shab-e-barat-2027',
  '/public-holidays-2027-pakistan',
  BANKS_PATH,
  TOLL_PATH,
  CHALLAN_PATH,
  PB_CHALLAN_PATH,
  STAMP_PATH,
  KEROSENE_PATH,
  ...ramadanSitemapPaths(),
  '/basant-2027-lahore',
  '/prize-bond-schedule',
  '/prize-bond-list/rs-100',
  '/prize-bond-list/rs-200',
  '/prize-bond-list/rs-750',
  '/prize-bond-list/rs-1500',
  '/weather',
  '/aqi-pakistan',
]
