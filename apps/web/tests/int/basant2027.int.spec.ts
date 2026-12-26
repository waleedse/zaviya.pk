import { describe, expect, it } from 'vitest'
import { BASANT_PATH, basantToday, FLYING, FORMS, karachiDay, READ_ON, REGISTER, SALE_START, TRADE_START } from '../../src/lib/basant-2027'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { weekday } from '../../src/lib/pk-dates-2027'
import { PERMANENT_REDIRECTS } from '../../src/lib/redirects'

describe('Basant 2027', () => {
  it('has the days of the notification', () => {
    expect([weekday(FLYING.start), weekday(FLYING.end)]).toEqual(['Friday', 'Sunday'])
    expect(TRADE_START < SALE_START && SALE_START < FLYING.start).toBe(true)
  })
  it('says what is allowed on the given day', () => {
    expect(basantToday('2026-12-26')).toMatch(/No shop may sell/)
    expect(basantToday('2027-01-31')).toMatch(/No shop may sell/)
    expect(basantToday('2027-02-01')).toMatch(/^Registered traders/)
    expect(basantToday('2027-02-10')).toMatch(/^Registered sellers/)
    expect(basantToday('2027-03-12')).toMatch(/allowed in Lahore today/)
    expect(basantToday('2027-03-14')).toMatch(/allowed in Lahore today/)
    expect(basantToday('2027-03-15')).toMatch(/over/)
    expect(karachiDay(new Date('2027-03-11T20:00:00Z'))).toBe('2027-03-12')
  })
  it('counts the register without losing anyone', () => {
    expect(REGISTER.areas.reduce((n, a) => n + a.makers, 0)).toBe(REGISTER.total)
    expect(FORMS.filter((f) => f.open).map((f) => f.fee)).toEqual([1000, 1000, 1000])
  })
  it('is in the sitemap with the day it was read, and the old stories lead to it', () => {
    expect(CORE_TOOL_PATHS).toContain(BASANT_PATH)
    expect(CORE_TOOL_LASTMOD[BASANT_PATH]).toBe(READ_ON)
    expect(PERMANENT_REDIRECTS.filter((r) => r.destination === BASANT_PATH)).toHaveLength(3)
  })
})
