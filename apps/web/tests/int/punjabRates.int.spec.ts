import { describe, expect, it } from 'vitest'
import { DISTRICT_PAGES, districtChanges, districtDays, districtHeadline, districtPageHref, districtView, districtListTitle, districtsText, parsePunjabRates, PUNJAB_ITEMS, punjabCsv, punjabDaysOnce, punjabLeads, punjabRow, punjabRowsProblems, punjabSummary, type PunjabRates } from '@/lib/punjab-rates'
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
  it('gives hand-picked districts a page of their own', () => {
    for (const d of DISTRICT_PAGES) expect(districtView(saved, saved, districtPageHref(d).split('/').pop()!)!.row.district).toBe(d)
    expect(districtPageHref('Rahim Yar Khan')).toBe('/prices/rate-list/rahim-yar-khan')
    expect(districtPageHref('Toba Tek Singh')).toBe('/prices/rate-list/toba-tek-singh')
    expect(new Set(DISTRICT_PAGES).size).toBe(DISTRICT_PAGES.length)
    // the page title promises chicken, atta and sabzi, so every district page needs those rates
    for (const d of DISTRICT_PAGES) for (const k of ['chicken', 'atta', 'onion'] as const) expect(punjabRow(saved, d)!.prices[k], `${d} ${k}`).toBeGreaterThan(0)
    const v = districtView(saved, saved, 'okara')!
    expect(v.near.map((r) => r.district).sort()).toEqual(['Pakpattan', 'Sahiwal'])
    expect(v.cheaper.map((i) => i.item.key)).toContain('beef')
    expect(v.cheaper.every((i) => i.price < i.median!) && v.dearer.every((i) => i.price > i.median!)).toBe(true)
    expect([districtView(saved, saved, 'jhang'), districtView(saved, saved, 'nowhere')]).toEqual([null, null])
  })
  it('falls back to the saved list, with its date, when a district sends nothing', () => {
    const live = { date: '2026-12-30', rows: saved.rows.map((r) => (r.district === 'Okara' ? { ...r, prices: {} } : r)) }
    expect(districtView(live, saved, 'okara')!.date).toBe(saved.date)
    expect(districtView(live, saved, 'gujrat')!.date).toBe('2026-12-30')
  })
  it('follows one district through the saved tables', () => {
    const later = (date: string, prices: object) => ({ date, rows: saved.rows.map((r) => (r.district === 'Okara' ? { ...r, prices: { ...r.prices, ...prices } } : r)) })
    const okara = punjabRow(saved, 'Okara')!.prices
    const tables = [later('2026-12-30', { tomato: okara.tomato! + 20, atta: okara.atta! + 10 }), later('2026-12-29', {}), saved, saved]
    const days = districtDays(tables, 'Okara', '2026-12-30')
    expect(days.map((d) => d.date)).toEqual(['2026-12-30', '2026-12-29', '2026-12-27'])
    const c = districtChanges(days)!
    expect([c.since, c.moves.map((m) => [m.item.key, m.to - m.from])]).toEqual(['2026-12-29', [['tomato', 20], ['atta', 10]]])
    expect(c.missing).toEqual([])
    const gap = districtChanges(districtDays([later('2026-12-31', { tomato: undefined }), ...tables], 'Okara', '2026-12-31'))!
    expect(gap.missing.map((i) => i.key)).toEqual(['tomato'])
    expect(districtChanges(districtDays(tables, 'Okara', '2026-12-29'))!.moves).toEqual([])
    expect(districtChanges(districtDays([saved], 'Okara', '2026-12-30'))).toBeNull()
    // a day on which the district sent nothing is not a day without prices
    expect(districtDays([{ date: '2026-12-31', rows: saved.rows.map((r) => ({ ...r, prices: {} })) }, saved], 'Okara', '2026-12-31')).toHaveLength(1)
  })
  it('stores only a whole table', () => {
    expect(punjabRowsProblems(saved.rows)).toEqual([])
    expect(punjabRowsProblems(saved.rows.slice(0, 5))).toEqual(['only 5 districts'])
    expect(punjabRowsProblems([...saved.rows, saved.rows[0]])).toEqual([`${saved.rows[0]!.district}: listed twice`])
    expect(punjabRowsProblems('x')).toEqual(['no rows'])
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
  it('writes the open data file: one line per day and district, oldest first, gaps left empty', () => {
    const next = { date: '2026-12-29', rows: saved.rows.map((r) => (r.district === 'Okara' ? { ...r, prices: { atta: 1900 } } : r)) }
    const doubled = [next, saved, { ...saved, rows: [] }]
    expect(punjabDaysOnce(doubled).map((t) => [t.date, t.rows.length])).toEqual([[saved.date, 41], ['2026-12-29', 41]])
    const lines = punjabCsv(doubled).trimEnd().split('\n')
    expect(lines).toHaveLength(1 + 41 * 2)
    expect(new Set(lines.map((l) => l.split(',').length))).toEqual(new Set([3 + PUNJAB_ITEMS.length]))
    expect(lines[0]).toContain('Atta (Rs per 20 kg bag)')
    const okara = lines.filter((l) => l.includes(',Okara,'))
    expect(okara[1]).toBe(`2026-12-29,Sahiwal,Okara,1900${','.repeat(PUNJAB_ITEMS.length - 1)}`)
  })
})
