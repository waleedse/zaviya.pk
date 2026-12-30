import { describe, expect, it } from 'vitest'
import { bankDay, bankDays, BANKS, nextBankHolidays } from '../../src/lib/bank-days'
import { EVENT_HEADER_SOURCES } from '../../src/lib/crawl-cache'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'

const state = (day: string) => bankDay(day).state

describe('are banks open', () => {
  it('follows the State Bank notices for the new year', () => {
    expect(bankDay('2026-12-31')).toMatchObject({ state: 'open', word: expect.stringContaining('10 pm') })
    expect(bankDay('2027-01-01')).toMatchObject({ state: 'closed', word: 'Closed to customers' })
    expect(bankDays('2026-12-30', 6).map((d) => d.state)).toEqual(['open', 'open', 'closed', 'selected', 'closed', 'open'])
  })
  it('closes on national holidays', () => {
    expect(state('2027-02-05')).toBe('closed')
    expect(state('2027-03-23')).toBe('closed')
  })
  it('never says open near an Eid, 1 Ramazan or 1 July that has no notice yet', () => {
    for (const d of ['2027-03-09', '2027-03-10', '2027-03-12', '2027-05-18', '2027-02-08', '2027-02-09', '2027-07-01']) expect(state(d), d).toBe('check')
  })
  it('lists coming weekday holidays in order and marks only noticed ones as sure', () => {
    const list = nextBankHolidays('2026-12-30')
    expect(list[0]).toEqual({ name: 'Bank holiday', day: '2027-01-01', sure: true })
    expect(list.map((h) => h.day)).toEqual([...list.map((h) => h.day)].sort())
    expect(list.slice(1).every((h) => !h.sure)).toBe(true)
  })
  it('has a source for every bank and sits in the sitemap with a date and the short edge cache', () => {
    expect(BANKS.every((b) => b.url.startsWith('https://'))).toBe(true)
    expect(CORE_TOOL_PATHS).toContain('/banks-open-today-pakistan')
    expect(CORE_TOOL_LASTMOD['/banks-open-today-pakistan']).toBeTruthy()
    expect(EVENT_HEADER_SOURCES).toContain('/banks-open-today-pakistan')
  })
})
