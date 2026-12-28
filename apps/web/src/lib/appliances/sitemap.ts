import type { MetadataRoute } from 'next'
import { PRICES_SITEMAP_CATEGORIES } from '../index-scope'
import { lastPriceChange, newestOf } from '../lastmod'
import { getAppliances } from './queries'
import { getOfficialRates } from '../official-rates-data'
import { INDEXABLE_GROCERY_ITEMS, cityHref, cityPageIndexable, cityPages, citySlug, rateListCities, rateListHref } from './cities'
import { GROCERY_GUIDE_ON, GROCERY_LIST_PATH, hasGroceryGuide } from './grocery-guide'
import { ROTI_NAAN_PATH, ROTI_NAAN_UPDATED } from '../roti-naan'
import { DISTRICT_PAGES, DISTRICT_PAGES_ADDED, districtPageHref, PUNJAB_LIST_ADDED, PUNJAB_LIST_PATH, punjabLeads, punjabRow } from '../punjab-rates'
import { getPunjabRates } from '../punjab-rates-data'
import { materialSitemapPages } from '../materials'
import { getMaterials } from '../materials-data'
import { SPECS_READ_ON, bikePageIndexable } from './honda-bikes'
import { MIN_INDEXABLE_APPLIANCE_LIST, applianceIndexable, categorySummaries, comparePairs, sitemapItems } from './logic'
import type { ApplianceView } from './logic'

type Entry = MetadataRoute.Sitemap[number]

/**
 * lastmod of one item = its last REAL price change (from the price history). `priceUpdatedAt` is the daily "last
 * checked" and `updatedAt` moves on every save, so neither says the content changed. No history: no lastmod.
 */
export const itemLastmod = (a: Pick<ApplianceView, 'priceHistory'>): string | undefined => lastPriceChange(a.priceHistory)

/** Pages that list or compare items take the newest real change among those items */
export const listLastmod = (items: Pick<ApplianceView, 'priceHistory'>[]): string | undefined => newestOf(items.map(itemLastmod))

/** Sitemap entries for /prices: hubs, brand lists, the most searched items and compares; a failure never takes the whole sitemap down. */
export async function applianceSitemapEntries(siteUrl: string): Promise<Entry[]> {
  try {
    const all = await getAppliances()
    if (!all.length) return []
    const newest = listLastmod(all)
    const entries: Entry[] = [
      { url: `${siteUrl}/prices`, lastModified: newest, changeFrequency: 'daily', priority: 0.9 },
      { url: `${siteUrl}/prices/cheapest-city`, lastModified: listLastmod(all.filter((a) => a.category.group === 'groceries')),changeFrequency: 'weekly', priority: 0.9 },
    ]
    for (const s of categorySummaries(all)) {
      if (s.priced < MIN_INDEXABLE_APPLIANCE_LIST) continue
      const inCategory = all.filter((a) => a.category.slug === s.category.slug)
      entries.push({ url: `${siteUrl}/prices/${s.category.slug}`, lastModified: listLastmod(inCategory), changeFrequency: 'daily', priority: 0.8 })
      // brand lists exist for brands, not for a statistics source (PBS)
      for (const brand of new Set(inCategory.filter((a) => a.brand.kind !== 'source').map((a) => a.brand.slug))) {
        const brandItems = inCategory.filter((a) => a.brand.slug === brand)
        if (brandItems.filter(applianceIndexable).length >= MIN_INDEXABLE_APPLIANCE_LIST) entries.push({ url: `${siteUrl}/prices/${s.category.slug}/${brand}`, lastModified: listLastmod(brandItems), changeFrequency: 'daily', priority: 0.7 })
      }
    }
    // only the searched items; every other priced page stays live and linked from its hub
    for (const a of sitemapItems(all)) {
      entries.push({ url: `${siteUrl}/prices/${a.category.slug}/${a.slug}`, lastModified: itemLastmod(a), changeFrequency: a.category.group === 'groceries' ? 'weekly' : 'daily', priority: a.hotScore > 0 ? 0.8 : 0.7 })
    }
    // one page per city for the groceries people search by city (PBS data only)
    for (const { item, city } of cityPages(all)) entries.push({ url: `${siteUrl}${cityHref(item, city)}`, lastModified: itemLastmod(item), changeFrequency: 'weekly', priority: 0.6 })
    // one grocery rate list per city ("sabzi rate list today lahore"), PBS data only
    const pbsNewest = listLastmod(all.filter((a) => a.category.group === 'groceries'))
    for (const city of rateListCities(all)) entries.push({ url: `${siteUrl}${rateListHref(city)}`, lastModified: pbsNewest, changeFrequency: 'weekly', priority: 0.6 })
    const bySlug = new Map(all.map((a) => [a.slug, a]))
    for (const p of comparePairs(all, 30)) {
      const pair = [bySlug.get(p.a), bySlug.get(p.b)].filter((x): x is ApplianceView => !!x)
      entries.push({ url: `${siteUrl}/prices/compare/${p.key}`, lastModified: listLastmod(pair), changeFrequency: 'weekly', priority: 0.5 })
    }
    return entries
  } catch (err) {
    console.error('appliance sitemap failed', err)
    return []
  }
}

/**
 * The own-data /prices pages in sitemap.xml: the categories people open (PRICES_SITEMAP_CATEGORIES, only while they have
 * 3+ priced items) and one grocery rate list per city from PBS data ("sabzi rate list karachi").
 */
export function pricePagesForSitemap(all: ApplianceView[], punjabDay: string = PUNJAB_LIST_ADDED): { path: string; lastmod?: string }[] {
  const indexable = new Set<string>(categorySummaries(all).filter((s) => s.priced >= MIN_INDEXABLE_APPLIANCE_LIST).map((s) => s.category.slug))
  const categories = PRICES_SITEMAP_CATEGORIES.filter((slug) => indexable.has(slug)).map((slug) => ({
    path: `/prices/${slug}`,
    lastmod: listLastmod(all.filter((a) => a.category.slug === slug)),
  }))
  const groceries = listLastmod(all.filter((a) => a.category.group === 'groceries'))
  const cities = cityPages(all).filter(({ item, city }) => cityPageIndexable(item.slug, city)).map(({ item, city }) => ({ path: cityHref(item, city), lastmod: itemLastmod(item) }))
  // the page got its fee and version tables on SPECS_READ_ON; after that only a new price is a change
  const bikes = all
    .filter((a) => bikePageIndexable(a.slug) && applianceIndexable(a))
    .map((a) => ({ path: `/prices/${a.category.slug}/${a.slug}`, lastmod: newestOf([`${SPECS_READ_ON}T00:00:00.000Z`, itemLastmod(a)]) }))
  // the guide section arrived on GROCERY_GUIDE_ON; after that only a new price is a change
  const guideDay = `${GROCERY_GUIDE_ON}T00:00:00.000Z`
  const items = all
    .filter((a) => INDEXABLE_GROCERY_ITEMS.includes(a.slug) && applianceIndexable(a))
    .map((a) => ({ path: `/prices/${a.category.slug}/${a.slug}`, lastmod: hasGroceryGuide(a) ? newestOf([guideDay, itemLastmod(a)]) : itemLastmod(a) }))
  const rateCities = rateListCities(all)
  const list = rateCities.length ? [{ path: GROCERY_LIST_PATH, lastmod: newestOf([guideDay, groceries]) }, { path: ROTI_NAAN_PATH, lastmod: `${ROTI_NAAN_UPDATED}T00:00:00.000Z` }, { path: PUNJAB_LIST_PATH, lastmod: newestOf([`${PUNJAB_LIST_ADDED}T00:00:00.000Z`, `${punjabDay}T00:00:00.000Z`]) }] : []
  return [...categories, ...list, ...bikes, ...items, ...cities, ...rateCities.map((city) => ({ path: rateListHref(city), lastmod: groceries }))]
}

export const applianceSitemapPages = async (): Promise<{ path: string; lastmod?: string }[]> => {
  const all = await getAppliances()
  // a new official list is a real change of that city's page
  const punjab = await getPunjabRates()
  const official = new Map(await Promise.all(rateListCities(all).map(async (c) => [rateListHref(c), (await getOfficialRates(citySlug(c)))[0]?.listDate ?? (punjabLeads(punjabRow(punjab, c)) ? punjab.date : undefined)] as const)))
  const districts = DISTRICT_PAGES.map((d) => ({ path: districtPageHref(d), lastmod: newestOf([`${DISTRICT_PAGES_ADDED}T00:00:00.000Z`, `${punjab.date}T00:00:00.000Z`]) }))
  return [...pricePagesForSitemap(all, punjab.date), ...districts, ...materialSitemapPages(await getMaterials())].map((p) => {
    const day = official.get(p.path)
    return day && (!p.lastmod || `${day}T12:00:00.000Z` > p.lastmod) ? { ...p, lastmod: `${day}T12:00:00.000Z` } : p
  })
}
