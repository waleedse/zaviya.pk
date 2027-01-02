import { describe, expect, it } from 'vitest'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { PB_CHALLAN_PATH, PB_FINES, PB_OLD, PB_VEHICLES, pbFine, pbTotal } from '../../src/lib/punjab-challan'

describe('Punjab traffic fines', () => {
  it('has the 26 rows of the gazette with one amount or dash per vehicle', () => {
    expect(PB_FINES.length).toBe(26)
    expect(new Set(PB_FINES.map((r) => r[0])).size).toBe(26)
    for (const [label, amounts, points] of PB_FINES) {
      expect(amounts.length, label).toBe(PB_VEHICLES.length)
      expect(points >= 1 && points <= 4, label).toBe(true)
    }
  })
  it('matches the gazette column totals', () => {
    expect(PB_VEHICLES.map((_, i) => PB_FINES.reduce((s, r) => s + (r[1][i] ?? 0), 0))).toEqual([33000, 38000, 75000, 98000, 83000, 95000, 117000])
    expect(PB_FINES.reduce((s, r) => s + r[2], 0)).toBe(69)
  })
  it('backs the sentences on the page', () => {
    for (const [, a] of PB_FINES) {
      if (a[0] != null) expect([1000, 2000]).toContain(a[0])
      if (a[2] != null) expect(a[2] >= 2000 && a[2] <= 5000).toBe(true)
    }
    expect(PB_FINES.find((r) => r[0] === 'No driving licence')![1].slice(2).every((x) => x === 5000)).toBe(true)
  })
  it('adds up several offences and leaves out those without a fine', () => {
    expect(pbTotal(['No helmet', 'Breaking a traffic signal'], 0)).toEqual({ fine: 4000, points: 5, count: 2 })
    expect(pbTotal(['No helmet', 'No seat belt'], 2)).toEqual({ fine: 2000, points: 2, count: 1 })
    expect(pbFine('No helmet', 2)).toBeNull()
  })
  it('compares only offences that exist, and never shows a rise', () => {
    for (const [label, bike, car] of PB_OLD) {
      expect(PB_FINES.some((r) => r[0] === label), label).toBe(true)
      expect(pbFine(label, 0) ?? 0).toBeLessThanOrEqual(bike ?? 0)
      expect(pbFine(label, 2) ?? 0).toBeLessThanOrEqual(car ?? 0)
    }
  })
  it('is in the sitemap with a date', () => {
    expect(CORE_TOOL_PATHS).toContain(PB_CHALLAN_PATH)
    expect(CORE_TOOL_LASTMOD[PB_CHALLAN_PATH]).toBeTruthy()
  })
})
