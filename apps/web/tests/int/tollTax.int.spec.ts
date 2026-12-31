import { describe, expect, it } from 'vitest'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { HIGHWAYS, M2_PER_KM, MOTORWAYS, rate, TOLL_PATH, tollFor, VEHICLES } from '../../src/lib/toll-tax'

describe('motorway toll tax', () => {
  it('prints the NHA rates', () => {
    expect(rate('M-2', 'car')).toBe(1430)
    expect(rate('M-1', 'trailer')).toBe(3350)
    expect(rate('M-5', 'coaster')).toBe(3250)
    expect(rate('National highways', 'truck')).toBe(400)
  })
  it('never falls as the vehicle gets bigger', () => {
    for (const r of [...MOTORWAYS, ...HIGHWAYS]) {
      const list = VEHICLES.map((v) => r.rates[v.id]).filter((n): n is number => n != null)
      expect(list, r.code).toEqual([...list].sort((a, b) => a - b))
      expect(list.length, r.code).toBe(MOTORWAYS.includes(r) ? 6 : 5)
    }
  })
  it('has per km rates that agree with the full M-2 toll', () => {
    for (const v of VEHICLES) expect(rate('M-2', v.id)! / M2_PER_KM[v.id], v.id).toBeCloseTo(358, -1)
  })
  it('adds up journeys and has no made-up coaster rate on highways', () => {
    expect(tollFor('M-2', 'car', true, 4)).toBe(11440)
    expect(tollFor('M-2', 'car', false, Number('x'))).toBe(1430)
    expect(tollFor('National highways', 'coaster', false)).toBeNull()
  })
  it('is in the sitemap with a date', () => {
    expect(CORE_TOOL_PATHS).toContain(TOLL_PATH)
    expect(CORE_TOOL_LASTMOD[TOLL_PATH]).toBeTruthy()
  })
})
