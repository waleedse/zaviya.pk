import { describe, expect, it } from 'vitest'
import { districtHeadline, districtListTitle, districtsText, parsePunjabRates, PUNJAB_ITEMS, punjabLeads, punjabRow, punjabSummary, type PunjabRates } from '@/lib/punjab-rates'
import snapshot from '@/lib/punjab-rates.snapshot.json'
import { rotiByDistrict } from '@/lib/roti-naan'

const heads = ['Sr#', 'Division', 'District', ...PUNJAB_ITEMS.map((i) => i.head)]
const page = (rows: (string | number)[][], head = heads, day = '27-12-2026') =>
  `<h5>📋 Notified Rates ${day}</h5><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td> ${c} </td>`).join('')}</tr>`).join('')}</tbody></table>`
const row = (n: number, over: Record<number, string | number> = {}) => [n, 'Lahore', n === 1 ? 'KotAddu' : `D${n}`, ...PUNJAB_ITEMS.map((i, k) => over[k] ?? i.min + 10)]
const saved = snapshot as PunjabRates

describe('Punjab rate list', () => {
  it('reads the date, tidies names and leaves out zeros and impossible prices', () => {
    const r = parsePunjabRates(page(Array.from({ length: 35 }, (_, i) => row(i + 1, i === 0 ? { 0: '2,200', 1: 0, 2: 18 } : {}))))!
    expect(r.date).toBe('2026-12-27')
    expect(r.rows).toHaveLength(35)
    expect(r.rows[0]!.district).toBe('Kot Addu')
    expect(r.rows[0]!.prices).toMatchObject({ atta: 2200, beef: 410 })
    expect(r.rows[0]!.prices.milk).toBeUndefined()
    expect(r.rows[0]!.prices.mutton).toBeUndefined()
  })
  it('refuses a page with renamed columns, few rows or no date', () => {
    const rows = Array.from({ length: 35 }, (_, i) => row(i + 1))
    expect(parsePunjabRates(page(rows, heads.map((h) => (h === 'Milk' ? 'Milk (Mann)' : h))))).toBeNull()
    expect(parsePunjabRates(page(rows.slice(0, 5)))).toBeNull()
    expect(parsePunjabRates(page(rows, heads, 'today'))).toBeNull()
    expect(parsePunjabRates('<html>maintenance</html>')).toBeNull()
  })
  it('keeps a whole table in the saved copy and sums it up', () => {
    expect(saved.rows).toHaveLength(41)
    expect(punjabRow(saved, 'lahore')?.prices).toMatchObject({ atta: 2200, milk: 190, mutton: 1800, beef: 900, roti: 14 })
    const beef = punjabSummary(saved).find((s) => s.item.key === 'beef')!
    expect([beef.low.price, beef.low.districts, beef.median, beef.high.price]).toEqual([800, ['Okara', 'Sahiwal'], 1000, 1200])
    expect([['Okara'], ['Okara', 'Sahiwal'], ['A', 'B', 'C']].map(districtsText)).toEqual(['Okara', 'Okara and Sahiwal', 'A and 2 more'])
  })
  it('finds the usual roti price and the districts that differ', () => {
    const r = rotiByDistrict(saved.rows)
    expect([r.usual, r.usualCount, r.total]).toEqual([14, 37, 41])
    expect(r.other.map((o) => `${o.district} ${o.price}`)).toEqual(['Dera Ghazi Khan 20', 'Khushab 20', 'Taunsa 20', 'Rajanpur 15'])
  })
  it('names a city page after its own notified list', () => {
    const r = punjabRow(saved, 'Sialkot')!
    expect(punjabLeads(r)).toBe(true)
    expect(punjabLeads(undefined)).toBe(false)
    expect(punjabLeads({ ...r, prices: { atta: 2200 } })).toBe(false)
    const h = districtHeadline(r)
    expect(h).toHaveLength(5)
    expect(h[0]).toBe(`Chicken meat Rs ${r.prices.chicken} a kg`)
    expect(h[2]).toBe(`Atta Rs ${r.prices.atta!.toLocaleString('en-US')} for 20 kg`)
    expect(districtListTitle('Bahawalpur', '27 Dec 2026')).toBe('Rate List Bahawalpur (27 Dec 2026): Chicken, Atta, Sabzi')
    expect(districtListTitle('Bahawalpur', '28 Dec 2026', true).length).toBeLessThanOrEqual(65)
  })
})
