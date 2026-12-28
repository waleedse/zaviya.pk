import { describe, expect, it } from 'vitest'
import { farmersWarningOpen, isKarachiMilk, KARACHI_MILK_STEPS, milkQuantities, milkRiseSince2018 } from '@/lib/appliances/karachi-milk'

describe('Karachi official milk price history', () => {
  it('is newest first, never falls, and every row has a source', () => {
    KARACHI_MILK_STEPS.forEach((s, i) => {
      const older = KARACHI_MILK_STEPS[i + 1]
      expect(s.source).toMatch(/^https:\/\/www\.dawn\.com\/news\/\d+$/)
      if (s.farm && s.wholesale) expect(s.farm).toBeLessThan(s.wholesale)
      if (s.wholesale) expect(s.wholesale).toBeLessThan(s.retail)
      if (older) {
        expect(s.date > older.date).toBe(true)
        expect(s.retail).toBeGreaterThanOrEqual(older.retail)
      }
    })
  })
  it('counts the rise and the household cost', () => {
    expect(milkRiseSince2018()).toEqual({ from: 94, to: 250, pct: 166 })
    expect(milkQuantities(250).map((q) => q.cost)).toEqual([125, 250, 500, 1250, 7500])
  })
  it('belongs to the Karachi milk page only', () => {
    expect(isKarachiMilk('fresh-milk-price', 'karachi')).toBe(true)
    expect(isKarachiMilk('fresh-milk-price', 'lahore')).toBe(false)
    expect(isKarachiMilk('dahi-price', 'karachi')).toBe(false)
  })
  it('drops the 1 January warning on that day', () => {
    expect(farmersWarningOpen(new Date('2026-12-31T23:00:00+05:00'))).toBe(true)
    expect(farmersWarningOpen(new Date('2027-01-01T00:01:00+05:00'))).toBe(false)
  })
})
