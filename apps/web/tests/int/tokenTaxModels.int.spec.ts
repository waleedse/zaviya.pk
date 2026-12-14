import { describe, expect, it } from 'vitest'
import { CAR_ROWS, MODEL_ROWS, PRICE_SOURCES, modelTokenTax, ruleRowFor, tokenTax } from '../../src/lib/token-tax-punjab'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'

const model = (k: string) => MODEL_ROWS.find((m) => m.key === k)!

describe('token tax by model (Punjab 2026-27)', () => {
  it('motorcycles pay the flat Rs1,500 lifetime token whatever the price', () => {
    expect(modelTokenTax(model('cd70'))).toBe(1500)
    expect(modelTokenTax(model('cg125'))).toBe(1500)
    expect(ruleRowFor(model('cd70'))).toBe(CAR_ROWS[0])
  })
  it('Yaris 1.3 (1329cc) pays 0.3% of the invoice price, from the shared rate table', () => {
    const gli = model('yaris-gli-mt')
    expect(ruleRowFor(gli).en).toBe('1301 to 1499cc')
    expect(modelTokenTax(gli)).toBeCloseTo(4_649_000 * 0.003, 6)
    expect(Math.round(modelTokenTax(gli))).toBe(13_947)
    expect(Math.round(modelTokenTax(model('yaris-ativ-cvt')))).toBe(17_157)
    expect(modelTokenTax(gli)).toBe(tokenTax(ruleRowFor(gli), gli.price))
  })
  it('engine-size bands follow the official table', () => {
    const car = (cc: number) => ruleRowFor({ cc, motorcycle: false })
    expect(car(800).en).toBe('Car up to 1000cc')
    expect(car(1000).en).toBe('Car up to 1000cc')
    expect(car(1197).en).toBe('1001 to 1199cc')
    expect(car(1500).en).toBe('1500cc')
    expect(car(1998).en).toBe('1600 to 1999cc')
    expect(car(2000).token).toEqual({ pctOfInvoice: 0.3 })
    expect(car(2001).token).toEqual({ pctOfInvoice: 0.4 })
    expect(car(3500).token).toEqual({ pctOfInvoice: 0.4 })
  })
  it('every row has an official source with a price and an https url', () => {
    for (const m of MODEL_ROWS) {
      expect(m.price).toBeGreaterThan(0)
      expect(PRICE_SOURCES[m.source].url.startsWith('https://')).toBe(true)
    }
  })
  it('the page is in the sitemap with a real lastmod', () => {
    expect(CORE_TOOL_PATHS).toContain('/token-tax-punjab')
    expect(CORE_TOOL_LASTMOD['/token-tax-punjab']).toBe('2026-12-15')
  })
})
