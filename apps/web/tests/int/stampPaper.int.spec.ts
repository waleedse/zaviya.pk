import { describe, expect, it } from 'vitest'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { homeRentDuty, STAMP_PATH, STAMPS, stampFor } from '../../src/lib/stamp-paper'

describe('Punjab stamp paper prices', () => {
  it('prints the amounts of Schedule I', () => {
    expect(stampFor('Affidavit or declaration')).toBe(300)
    expect(stampFor('Agreement to sell a house, plot or land')).toBe(3000)
    expect(stampFor('Power of attorney without the right to sell property')).toBe(2000)
    expect(stampFor('Divorce deed')).toBe(1000)
    expect(new Set(STAMPS.map((r) => r[0])).size).toBe(STAMPS.length)
  })
  it('sets the duty on a home by the yearly rent', () => {
    expect(homeRentDuty(25_000)).toBe(3000)
    expect(homeRentDuty(25_001)).toBe(5000)
    expect(homeRentDuty(100_000)).toBe(7000)
    expect(homeRentDuty(150_000)).toBe(15000)
    expect(homeRentDuty(200_000)).toBe(25000)
    expect(homeRentDuty(0)).toBeNull()
  })
  it('is in the sitemap with a date', () => {
    expect(CORE_TOOL_PATHS).toContain(STAMP_PATH)
    expect(CORE_TOOL_LASTMOD[STAMP_PATH]).toBeTruthy()
  })
})
