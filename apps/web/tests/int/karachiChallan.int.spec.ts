import { describe, expect, it } from 'vitest'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { CHALLAN_PATH, CHALLAN_VEHICLES, fineFor, FINES, GROUPS } from '../../src/lib/karachi-challan'

describe('Karachi e-challan fines', () => {
  it('prints the Sindh Police amounts', () => {
    expect(fineFor('No helmet', 0)).toEqual({ fine: 5000, half: 2500, points: 6 })
    expect(fineFor('Overspeeding', 1)).toEqual({ fine: 10000, half: 5000, points: 8 })
    expect(fineFor('Wrong parking', 0)?.fine).toBe(2000)
    expect(fineFor('Using a mobile phone', 0)?.points).toBe(5)
    expect(fineFor('Using a mobile phone', 1)?.points).toBe(4)
  })
  it('has one amount or a dash for each vehicle and no double labels', () => {
    for (const [label, amounts] of GROUPS.flatMap((g) => g.rows)) expect(amounts.length, label).toBe(CHALLAN_VEHICLES.length)
    expect(new Set(FINES.map((r) => r[0])).size).toBe(FINES.length)
  })
  it('gives no fine where the list has none, and no discount on towing charges', () => {
    expect(fineFor('No helmet', 1)).toBeNull()
    expect(fineFor('Lifting or towing charge', 1)).toBeNull()
  })
  it('is in the sitemap with a date', () => {
    expect(CORE_TOOL_PATHS).toContain(CHALLAN_PATH)
    expect(CORE_TOOL_LASTMOD[CHALLAN_PATH]).toBeTruthy()
  })
})
