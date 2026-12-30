import { revalidatePath, revalidateTag } from 'next/cache'

function safeRevalidate(fn: () => void) {
  try {
    fn()
  } catch {
    // Outside Next.js request context (e.g. payload run)
  }
}

/**
 * 'max' only marks a page stale: the next visitor still gets the old copy, and Cloudflare then keeps that old copy.
 * For event facts the old copy expires, so the next request renders the new one.
 */
const EXPIRE_NOW = { expire: 0 }

export async function revalidateHome() {
  safeRevalidate(() => revalidateTag('home', 'max'))
}

export async function revalidateCategory(slug: string) {
  safeRevalidate(() => revalidateTag(`category:${slug}`, 'max'))
}

/**
 * A story was published or corrected: its page is rendered again on the next visit, in both languages.
 * Until 31 Dec 2026 this refreshed the tag `article:<id>`, which no page carries, so a correction waited for the page's
 * own 5 minutes and one more stale visit. Paths carry the locale because proxy.ts rewrites /x to /en/x.
 */
export async function revalidateArticle(category: string, slugs: string[]) {
  for (const slug of new Set(slugs)) {
    for (const locale of ['en', 'ur']) safeRevalidate(() => revalidatePath(`/${locale}/${category}/${slug}`))
  }
}

export async function revalidateDataTag(key: string) {
  safeRevalidate(() => revalidateTag(`data:${key}`, key === 'petrol' ? EXPIRE_NOW : 'max'))
}

export async function revalidatePathSafe(path: string) {
  safeRevalidate(() => revalidatePath(path))
}

/** Mobile prices (zaviya.pk/mobile-prices): hub, brand and under-X lists, phone and compare pages. Marks them stale; they rebuild on the next visit. */
export async function revalidatePhonePages() {
  safeRevalidate(() => revalidatePath('/[locale]/mobile-prices', 'layout'))
  safeRevalidate(() => revalidatePath('/[locale]/mobile/[slug]', 'page'))
  safeRevalidate(() => revalidatePath('/[locale]/compare/[pair]', 'page'))
}

/** Home appliance prices (zaviya.pk/prices): hub, category, brand, product and compare pages */
export async function revalidateAppliancePages() {
  safeRevalidate(() => revalidatePath('/[locale]/prices', 'layout'))
}

export const OFFICIAL_RATES_TAG = 'official-rates'

/** A new official city list: the city page and the sitemap read it */
export async function revalidateOfficialRatesTag() {
  safeRevalidate(() => revalidateTag(OFFICIAL_RATES_TAG, EXPIRE_NOW))
  safeRevalidate(() => revalidatePath('/[locale]/prices/rate-list/[city]', 'page'))
}

export const RESULTS_TAG = 'results-data'

export async function revalidateResultsTag() {
  safeRevalidate(() => revalidateTag(RESULTS_TAG, EXPIRE_NOW))
}
