import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { ApplianceView } from '../../src/lib/appliances/logic'
import { cylinderCost, HISTORY, LPG_CSV_PATH, lpgCsv, LPG_PATH, perKg, PSO_LPG } from '../../src/lib/lpg-price'

vi.mock('server-only', () => ({}))

const market = {
  slug: 'lpg-cylinder-price', name: 'LPG Cylinder 11.67 kg', brand: { slug: 'pbs', name: 'PBS', kind: 'source' }, category: { slug: 'lpg-fuel-household' }, pricePkr: 5621, officialUrl: 'https://www.pbs.gov.pk/',
  specs: [{ label: 'Prices collected on', value: '2026-12-17' }],
  cityPrices: [{ city: 'Islamabad', min: 6250, avg: 6294, max: 6350 }, { city: 'Karachi', min: 5135, avg: 5293, max: 5368 }],
} as unknown as ApplianceView

describe('LPG prices', () => {
  it("every month satisfies OGRA's own formula and follows the month before", () => {
    HISTORY.forEach((m, i) => {
      expect(Math.abs((m.producer + 4669) * 1.18 + 41_300 - m.consumer), m.month).toBeLessThan(0.03)
      expect(Math.abs((m.consumer * 11.8) / 1000 - m.cylinder), m.month).toBeLessThan(0.02)
      const p = HISTORY[i - 1]
      if (!p) return
      const [y, mo] = p.month.split('-').map(Number) as [number, number]
      expect(m.month).toBe(mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`)
      expect(m.noticeId).toBeGreaterThan(p.noticeId)
    })
    expect(perKg(HISTORY.at(-1)!)).toBe(294.08)
  })
  it('works out a cylinder and writes the CSV', () => {
    expect(cylinderCost(PSO_LPG.perKg)).toBe(5646)
    const lines = lpgCsv().trim().split('\n')
    expect(lines).toHaveLength(HISTORY.length + 1)
    expect(lines.at(-1)).toBe('2026-11-01,294.08,3470.09,14.74,209547.50,https://www.ogra.org.pk/download/17819')
  })
  it('shows the PSO rate, the cities and the last OGRA price, with and without the market survey', async () => {
    const { LpgPricePage, lpgMetadata } = await import('../../src/components/data/LpgPricePage')
    const html = renderToStaticMarkup(createElement(LpgPricePage, { market }))
    for (const s of ['Rs 478.51', 'Rs 5,646', 'Rs 5,621', 'Rs 482', 'survey of 17 December 2026', 'cheapest in Karachi', 'Rs 294.08', 'Rs 201,746.23', 'cut the producer price', 'Rs 10.22', 'Rs 5,546', 'download/19199', LPG_CSV_PATH, '"@type":"Dataset"']) expect(html, s).toContain(s)
    const undated = renderToStaticMarkup(createElement(LpgPricePage, { market: { ...market, specs: [], priceUpdatedAt: '2026-12-24T07:00:00Z' } }))
    expect(undated).toContain('latest weekly survey')
    expect(undated).not.toContain('24 December')
    const bare = renderToStaticMarkup(createElement(LpgPricePage, { market: null }))
    expect(bare).toContain('Rs 478.51')
    for (const h of [html, bare]) expect(h).not.toMatch(/NaN|undefined/)
    for (const m of [market, null]) {
      const meta = lpgMetadata(m)
      expect(String(meta.description).length).toBeLessThanOrEqual(170)
      expect(JSON.stringify(meta.alternates)).toContain(LPG_PATH)
      expect((meta.robots as { index?: boolean } | undefined)?.index).not.toBe(false)
    }
  })
})
