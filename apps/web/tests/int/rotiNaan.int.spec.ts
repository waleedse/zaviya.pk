import { describe, expect, it } from 'vitest'
import type { OfficialRateList } from '@/lib/official-rates'
import { cityPageIndexable } from '@/lib/appliances/cities'
import { BREAD_LISTS, currentBreadList, gramsText, parseGrams, per100g } from '@/lib/roti-naan'

const db = (listDate: string, items: OfficialRateList['items']): OfficialRateList => ({ city: 'karachi', list: 'naan', listDate, issuer: 'Commissioner Karachi', sourceUrl: 'https://x', items })

describe('roti and naan price page', () => {
  it('keeps our reading until a newer notice is entered', () => {
    const items = [{ name: 'Chapati (100 g)', nameUr: 'چپاتی', market: 18, unit: 'each, 100 g' }, { name: 'Tandoori naan (140 to 150 g)', market: 27, unit: 'each, 140 to 150 g' }]
    expect(currentBreadList('Karachi', []).rates.map((r) => r.price)).toEqual([16, 21, 25, 30])
    expect(currentBreadList('Karachi', [db('2026-10-09', items)]).rates).toHaveLength(4)
    const next = currentBreadList('Karachi', [db('2027-01-05', items)])
    expect(next.date).toBe('2027-01-05')
    expect(next.rates).toEqual([{ name: 'Chapati', nameUr: 'چپاتی', price: 18, grams: [100, 100] }, { name: 'Tandoori naan', nameUr: '', price: 27, grams: [140, 150] }])
    expect(currentBreadList('Karachi', [db('2027-01-05', [{ name: 'Naan', market: 27 }])]).date).toBe('2026-10-09')
    expect(currentBreadList('Lahore', [db('2027-01-05', items)]).date).toBe('2026-08-03')
  })
  it('works out the price per 100 g, also for a weight range', () => {
    const k = BREAD_LISTS.find((l) => l.city === 'Karachi')!.rates
    expect(k.map(per100g)).toEqual(['Rs 16', 'Rs 17.5', 'Rs 16.7 to 17.9', 'Rs 16.7'])
    expect(k.map((r) => gramsText(r.grams))).toEqual(['100 g', '120 g', '140 to 150 g', '180 g'])
    expect(parseGrams('per kg')).toBeNull()
  })
  it('opens the beef and mutton pages of Karachi and Lahore only', () => {
    expect(['karachi', 'lahore', 'quetta'].map((c) => cityPageIndexable('beef-price', c))).toEqual([true, true, false])
    expect(cityPageIndexable('mutton-price', 'Karachi')).toBe(true)
  })
})
