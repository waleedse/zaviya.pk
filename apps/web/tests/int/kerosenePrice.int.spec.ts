import { describe, expect, it } from 'vitest'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { KEROSENE, KEROSENE_PATH, KEROSENE_READ_ON, keroseneOn } from '../../src/lib/kerosene-price'

describe('kerosene oil price', () => {
  it('adds up in every notice, newest first, one week apart', () => {
    KEROSENE.forEach((k, i) => {
      expect(k.prescribed + k.freight, k.from).toBeCloseTo(k.max, 2)
      expect(new Date(k.from).getUTCDay(), k.from).toBe(6)
      if (KEROSENE[i + 1]) expect(Date.parse(k.from) - Date.parse(KEROSENE[i + 1]!.from)).toBe(7 * 86_400_000)
    })
    expect(new Set(KEROSENE.map((k) => k.url)).size).toBe(KEROSENE.length)
  })
  it('switches to the announced price on its day', () => {
    const fri = keroseneOn('2027-01-01', KEROSENE.slice(-18))
    expect([fri.now.max, fri.before?.max, fri.next?.max, fri.weekOver]).toEqual([229.16, 229.34, 218.1, false])
    const sat = keroseneOn('2027-01-02', KEROSENE.slice(-18))
    expect([sat.now.max, sat.before?.max, sat.next]).toEqual([218.1, 229.16, undefined])
    expect(keroseneOn('2027-01-09', KEROSENE.slice(-18)).weekOver).toBe(true)
  })
  it('is in the sitemap with its own date', () => {
    expect(CORE_TOOL_PATHS).toContain(KEROSENE_PATH)
    expect(CORE_TOOL_LASTMOD[KEROSENE_PATH]).toBe(KEROSENE_READ_ON)
  })
})
