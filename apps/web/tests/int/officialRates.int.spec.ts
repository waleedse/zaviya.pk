import { describe, expect, it } from 'vitest'
import { headlineRates, karachiMarginProblems, newestLists, officialPriceText, officialRateProblems, officialRateTitle, officialRowFor, priceKinds, type OfficialRateList } from '@/lib/official-rates'

const list = (listDate: string, over: Partial<OfficialRateList> = {}): OfficialRateList => ({
  city: 'karachi',
  list: 'vegetables',
  listDate,
  issuer: 'Commissioner Karachi',
  sourceUrl: 'https://commissionerkarachi.gos.pk/price-list',
  items: [
    { name: 'Potato (grade 1)', nameUr: 'آلو درجہ اول', mandi: 30, bachat: 34, market: 35 },
    { name: 'Onion, large (grade 1)', mandi: 70, bachat: 80, market: 82 },
    { name: 'Tomato (grade 1)', mandi: 40, bachat: 46, market: 47 },
    { name: 'Lemon (grade 2)', mandi: 150, bachat: 173, market: 176 },
  ],
  ...over,
})

describe('official rate lists', () => {
  it('takes the newest list of each kind for the city, vegetables first, and drops old and future ones', () => {
    const chicken = list('2026-12-21', { list: 'chicken', items: [{ name: 'Live chicken', market: 400 }] })
    const out = newestLists([chicken, list('2026-12-20'), list('2026-12-21'), list('2026-12-23'), list('2026-10-01', { list: 'fruit' }), list('2026-10-09', { list: 'naan' }), list('2026-03-01', { list: 'beef' }), list('2026-12-21', { city: 'lahore' })], 'karachi', '2026-12-22')
    expect(out.map((l) => [l.list, l.listDate])).toEqual([['vegetables', '2026-12-21'], ['chicken', '2026-12-21'], ['naan', '2026-10-09']]) // naan stays in force until the next notice; ten months is too old
    expect(newestLists([list('2026-12-21', { items: [] })], 'karachi', '2026-12-22')).toEqual([])
  })
  it('refuses a list with a missing price, a repeated item or prices in the wrong columns', () => {
    expect(officialRateProblems(list('2026-12-21').items)).toEqual([])
    expect(officialRateProblems([])).toEqual(['no items'])
    expect(officialRateProblems('x')).toEqual(['no items'])
    expect(officialRateProblems([{ name: 'A', market: 0 }, { name: 'a', market: 5 }, { market: 5 }, null])).toEqual(['A: market price missing', 'a: listed twice', 'row 3: no name', 'row 4: no name', 'row 4: market price missing'])
    expect(officialRateProblems([{ name: 'Potato', mandi: 35, bachat: 34, market: 30 }])).toEqual(['Potato: bachat above market', 'Potato: mandi above bachat'])
  })
  it('finds a number read wrong from the picture by the fixed Karachi margins', () => {
    expect(karachiMarginProblems(list('2026-12-21').items)).toEqual([])
    expect(karachiMarginProblems([{ name: 'Okra', mandi: 140, bachat: 161, market: 185 }])).toEqual(['Okra: 140/161/185'])
  })
  it('writes the everyday names and a dated title that fits', () => {
    expect(headlineRates(list('2026-12-21'))).toEqual(['aloo Rs 35', 'pyaz Rs 82', 'tamatar Rs 47'])
    expect(headlineRates(list('2026-12-21', { items: [{ name: 'Live chicken', market: 400 }] }))).toEqual(['Live chicken Rs 400'])
    const day = { date: '21 Dec 2026', today: false }
    expect(officialRateTitle('Karachi', day, 'Commissioner Karachi')).toBe('Sabzi Rate List Karachi (21 Dec 2026): Official Commissioner Rates')
    expect(officialRateTitle('Lahore', day, 'Market Committee Lahore')).toBe('Sabzi Rate List Lahore (21 Dec 2026): Market Committee Rates')
    expect(officialRateTitle('Karachi', { date: '22 Dec 2026', today: true }, 'Commissioner Karachi')).toBe('Sabzi Rate List Today Karachi (22 Dec 2026): Commissioner Rates')
  })
  it('takes lists that print two grades in one row (Lahore)', () => {
    const items = [{ name: 'Onion', market: 75, second: 70 }]
    expect(officialRateProblems(items)).toEqual([])
    expect(officialRateProblems([{ name: 'Onion', market: 70, second: 75 }])).toEqual(['Onion: grade 2 above grade 1'])
    expect(priceKinds({ items })).toBe('shop rates for grade 1 and grade 2')
    expect(priceKinds(list('2026-12-21'))).toBe('shop, bachat bazaar and mandi rates')
  })
  it('says the unit and the kind of atta next to the official price', () => {
    const atta = list('2026-12-15', { list: 'atta', items: [{ name: 'Regular atta (No. 2.5)', market: 145, mandi: 140 }, { name: 'Chakki atta', market: 165 }] })
    const milk = list('2026-12-17', { list: 'milk', items: [{ name: 'Fresh milk, shops', market: 250, unit: 'per litre' }] })
    expect(officialPriceText(officialRowFor('atta-20kg-price', [milk, atta])!)).toBe('Rs 145 per kg for regular atta (No. 2.5)')
    expect(officialPriceText(officialRowFor('fresh-milk-price', [atta, milk])!)).toBe('Rs 250 per litre')
    expect(officialRowFor('atta-20kg-price', [milk])).toBeNull()
    const beef = list('2026-11-04', { list: 'beef', items: [{ name: 'Beef without bone', market: 1350 }, { name: 'Beef with bone', market: 1050 }] })
    expect(officialPriceText(officialRowFor('beef-price', [beef])!)).toBe('Rs 1,050 per kg for beef with bone')
  })
})
