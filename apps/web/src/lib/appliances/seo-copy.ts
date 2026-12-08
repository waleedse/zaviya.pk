import { formatPkr } from '@zaviya/shared'
import { applianceIndexable, fullName, sortByPrice, type ApplianceView, type CategoryDef } from './logic'

/**
 * Titles and intros for /prices/<category>, written for the searches in the category's `keywords`
 * ("atta price today", "bike price in Pakistan", "AC price in Pakistan") and the month, which people add to price searches.
 * Built only from the data we list, so every number on the page is true.
 */
/** `when` = date of the newest price in the list ("4 Dec 2026"); `today` = that date is the current PKT day, the only case where titles say "today" */
export function categoryCopy(cat: CategoryDef, items: ApplianceView[], when: string, today = true) {
  const priced = sortByPrice(items.filter(applianceIndexable))
  const top = [...priced].sort((a, b) => b.hotScore - a.hotScore || b.popularity - a.popularity).slice(0, 3)
  const named = top.map((a) => `${fullName(a)} ${formatPkr(a.pricePkr!)}`).join(', ')
  const brands = [...new Set(items.filter((a) => a.brand.kind !== 'source').map((a) => a.brand.name))]
  const kw = cat.keywords[0]

  if (cat.group === 'groceries') {
    // Pakistanis search grocery prices as a "rate list": "vegetable rate list today lahore", "sabzi rate list today",
    // "fruit rate list today rawalpindi" (Google autocomplete gl=pk, 5 Dec 2026)
    // One query per page: "sabzi rate list today", "chicken / egg rate today"; `when` is the day ("8 Dec 2026")
    const veg = cat.slug === 'vegetables-fruits'
    const meat = cat.slug === 'meat-chicken-eggs'
    const td = today ? ' today' : ''
    const Td = today ? ' Today' : ''
    const lead = veg ? `Sabzi rate list${td}` : meat ? `Chicken, egg and meat rate${td}` : `${cat.name} rate list${td}`
    return {
      metaTitle: veg
        ? `Sabzi Rate List${Td} in Pakistan (${when}): Vegetable and Fruit Prices`
        : meat
          ? `Chicken, Egg and Meat Rate${Td} in Pakistan (${when})`
          : `${cat.name} Rate List${Td} in Pakistan (${when}): Lahore, Karachi, Islamabad`,
      // The snippet opens with the searched phrase, capitalised, and the month (it read "tomato price today and more: ...")
      metaDescription: `${lead.charAt(0).toUpperCase()}${lead.slice(1)} (${when}): ${named ? `${named} on average this week` : `official prices of ${cat.name.toLowerCase()}`}, with prices in Lahore, Karachi, Islamabad and 14 more cities from the Pakistan Bureau of Statistics weekly survey.`.slice(0, 300),
      h1: veg ? `Sabzi rate list${td} in Pakistan` : meat ? `Chicken, egg and meat rate${td} in Pakistan` : `${cat.name} prices${td} in Pakistan`,
      intro: `${lead.charAt(0).toUpperCase()}${lead.slice(1)}: ${named ? `${named} on average this week. ` : ''}Official prices of ${items.length} items (${cat.ur}) in 17 cities from the Pakistan Bureau of Statistics weekly survey; open an item for Lahore, Karachi, Islamabad and every other city.`,
    }
  }
  if (cat.group === 'vehicles') {
    const what = cat.slug === 'cars' ? 'ex-factory prices from the makers\' own price lists' : 'retail prices from the maker\'s own store'
    const year = /\d{4}/.exec(when)?.[0] ?? when
    // brands with the most listed models, e.g. "Honda, Yamaha, Suzuki": only brands that are in the data
    const byCount = [...new Set(items.filter((a) => a.brand.kind !== 'source').map((a) => a.brand.name))].sort((x, y) => items.filter((a) => a.brand.name === y).length - items.filter((a) => a.brand.name === x).length)
    const lead = `${cat.slug === 'motorcycles' ? 'Motorcycle' : cat.singular} prices in Pakistan`
    return {
      // "Car Prices in Pakistan", "Motorcycle Prices in Pakistan 2026: Honda, Yamaha, Suzuki": the phrase people search
      metaTitle: `${lead.charAt(0).toUpperCase()}${lead.slice(1).replace('prices', 'Prices')} ${year}: ${(byCount.length >= 2 ? byCount.slice(0, 3).join(', ') : '') || [...new Set(top.map((a) => a.name))].slice(0, 3).join(', ') || 'Latest Price List'}`,
      metaDescription: `${kw}: ${named || 'latest official prices'}. ${items.length} ${cat.name.toLowerCase()} with ${what}${brands.length ? ` (${brands.join(', ')})` : ''}, checked every day, with price history.`.slice(0, 300),
      h1: cat.slug === 'motorcycles' ? `Motorcycle prices in Pakistan ${year}` : `${cat.name} prices in Pakistan (${when})`,
      intro: `${lead.charAt(0).toUpperCase()}${lead.slice(1)}: ${named ? `${named}. ` : ''}Official ${what} for ${items.length} ${cat.name.toLowerCase()}${brands.length ? ` from ${brands.join(', ')}` : ''}, cheapest first and checked every day.${cat.slug === 'cars' ? ' Registration, taxes and freight are extra.' : ''}`,
    }
  }
  return {
    metaTitle: `${cat.name} Prices in Pakistan ${when}: Latest ${cat.singular} Price List`,
    metaDescription: `${kw}: ${items.length} ${cat.name.toLowerCase()} with official PKR prices${brands.length ? ` from ${brands.join(', ')}` : ''}${named ? `, such as ${named}` : ''}. Price list, specs, price history and a link to buy from the brand's store.`.slice(0, 300),
    h1: `${cat.name} prices in Pakistan (${when})`,
    intro: `Official prices of ${items.length} ${cat.name.toLowerCase()} from the brands' own Pakistan stores, cheapest first, checked every day.`,
  }
}
