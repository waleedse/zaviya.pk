import type { CollectionAfterChangeHook, PayloadRequest } from 'payload'
import { revalidateArticle, revalidateCategory, revalidateHome, revalidateDataTag, revalidateOfficialRatesTag, revalidateResultsTag } from '../lib/revalidate'

const SERIES_TO_DATA_KEY: Record<string, string> = {
  gold_24k_tola: 'gold',
  gold_22k_tola: 'gold',
  usd_interbank: 'usd-pkr',
  usd_open_buy: 'usd-pkr',
  usd_open_sell: 'usd-pkr',
  petrol_super: 'petrol',
  hsd: 'petrol',
  kerosene: 'petrol',
}

/** A localized slug arrives as text (one locale) or as { en, ur } (locale=all) */
const slugsOf = (slug: unknown): string[] =>
  (typeof slug === 'string' ? [slug] : slug && typeof slug === 'object' ? Object.values(slug) : []).filter((s): s is string => typeof s === 'string' && s !== '')

const categorySlug = async (category: unknown, req: PayloadRequest): Promise<string | undefined> => {
  if (!category) return undefined
  if (typeof category === 'object') return (category as { slug?: string }).slug
  const doc = await req.payload.findByID({ collection: 'categories', id: category as number, depth: 0, req, overrideAccess: true, disableErrors: true })
  return doc?.slug ?? undefined
}
const categoryId = (category: unknown) => (category && typeof category === 'object' ? (category as { id?: unknown }).id : category)

export const revalidateArticleHook: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  await revalidateHome()
  const slug = await categorySlug(doc.category, req)
  const moved = previousDoc?.category && categoryId(previousDoc.category) !== categoryId(doc.category)
  const prevSlug = moved ? await categorySlug(previousDoc.category, req) : undefined
  // A draft has no public page; a story just taken down does
  const isPublic = doc._status === 'published' || previousDoc?._status === 'published'
  const slugs = [...slugsOf(doc.slug), ...slugsOf(previousDoc?.slug)]
  for (const cat of [slug, prevSlug]) {
    if (!cat) continue
    await revalidateCategory(cat)
    if (isPublic) await revalidateArticle(cat, slugs)
  }
  return doc
}

export const revalidateDataPoint: CollectionAfterChangeHook = async ({ doc }) => {
  const series = doc.series as string | undefined
  if (series) {
    const key = SERIES_TO_DATA_KEY[series]
    if (key) await revalidateDataTag(key)
  }
  return doc
}

/** A city's official rate list was added or corrected */
export const revalidateOfficialRates: CollectionAfterChangeHook = async ({ doc }) => {
  await revalidateOfficialRatesTag()
  return doc
}

/** Result boards / exams / vacation notices / school closures changed: refresh the pages that read them. */
export const revalidateResults: CollectionAfterChangeHook = async ({ doc }) => {
  await revalidateResultsTag()
  return doc
}
