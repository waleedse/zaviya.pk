import { describe, expect, it } from 'vitest'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { daysLate, LATE_FILER_PATH, LATE_READ_ON, latePenalty, nextReduction, reductionOn } from '../../src/lib/late-filer'
import { DEADLINE, daysToDeadline } from '../../src/lib/tax-return-deadline'

describe('late filer fee', () => {
  it('counts days from 31 October 2026', () => {
    expect(daysLate('2026-10-31')).toBe(0)
    expect(daysLate('2026-11-01')).toBe(1)
    expect(daysLate('2026-12-27')).toBe(57)
  })
  it('reduces the penalty by 75, 50 and 25 percent', () => {
    expect(['2026-10-31', '2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01', '2027-01-31', '2027-02-01'].map(reductionOn)).toEqual([0, 75, 50, 50, 25, 25, 0])
    expect(nextReduction('2026-12-31')?.off).toBe(50)
    expect(nextReduction('2027-02-01')).toBeUndefined()
  })
  it('takes the higher daily amount, then the reduction', () => {
    expect(latePenalty({ filed: '2026-12-27', tax: 60_000, salaried: true })).toEqual({ days: 57, off: 50, full: 57_000, due: 28_500 })
    expect(latePenalty({ filed: '2026-11-10', tax: 3_000_000, salaried: false })).toEqual({ days: 10, off: 75, full: 50_000, due: 12_500 })
    expect(latePenalty({ filed: '2026-11-30', tax: 3_000_000, salaried: false }).full).toBe(90_000)
  })
  it('keeps the minimum and the cap of 200% of the tax', () => {
    expect(latePenalty({ filed: '2026-11-03', tax: 60_000, salaried: true }).full).toBe(10_000)
    expect(latePenalty({ filed: '2026-12-27', tax: 5_000, salaried: true }).full).toBe(10_000)
    expect(latePenalty({ filed: '2026-12-27', tax: 0, salaried: true }).due).toBe(0)
    expect(latePenalty({ filed: '2026-10-20', tax: 60_000, salaried: true }).due).toBe(0)
  })
  it('is in the sitemap with its own date', () => {
    expect(CORE_TOOL_PATHS).toContain(LATE_FILER_PATH)
    expect(CORE_TOOL_LASTMOD[LATE_FILER_PATH]).toBe(LATE_READ_ON)
    expect(CORE_TOOL_LASTMOD['/income-tax-return-deadline-pakistan']).toBe(DEADLINE.asOf)
  })
  it('counts down to the company date', () => {
    expect(daysToDeadline(new Date('2026-12-27T05:00:00Z'), DEADLINE.companyDate)).toBe(4)
  })
})
