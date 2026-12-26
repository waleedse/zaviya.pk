import { describe, expect, it } from 'vitest'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { PASSPORT } from '../../src/lib/passport-fees'
import { findOffices, LONG_HOURS, NADRA_COUNTERS, OFFICES, pakIdLine, PASSPORT_OFFICE_PATH, READ_ON } from '../../src/lib/passport-offices'

describe('passport offices', () => {
  it('has every row of the official list', () => {
    expect(OFFICES).toHaveLength(224)
    expect(NADRA_COUNTERS).toHaveLength(36)
    expect(new Set(NADRA_COUNTERS.map((o) => o.name)).size).toBe(36)
    expect(NADRA_COUNTERS.every((o) => o.address)).toBe(true)
  })
  it('names the long-hours NADRA centres as they are named in the list', () => {
    const names = NADRA_COUNTERS.map((o) => o.name)
    for (const o of LONG_HOURS.filter((x) => x.nadra)) expect(names).toContain(o.name)
    expect(LONG_HOURS.filter((o) => o.nadra && o.allNight)).toHaveLength(3)
  })
  it('finds an office by city, in any word order', () => {
    expect(findOffices('taxila')).toHaveLength(1)
    expect(findOffices('nadra karachi').filter((o) => o.inNadra)).toHaveLength(3)
    expect(findOffices('  ')).toHaveLength(OFFICES.length)
    expect(findOffices('paris')).toHaveLength(0)
  })
  it('does not promise the app date after it has passed', () => {
    expect(pakIdLine('2026-12-31')).toMatch(/are due/)
    expect(pakIdLine('2027-01-01')).toMatch(/announced/)
  })
  it('is in the sitemap with the day it was read', () => {
    expect(CORE_TOOL_PATHS).toContain(PASSPORT_OFFICE_PATH)
    expect(CORE_TOOL_LASTMOD[PASSPORT_OFFICE_PATH]).toBe(READ_ON)
    expect(CORE_TOOL_LASTMOD['/passport-fee-pakistan']).toBe(PASSPORT.asOf)
  })
})
