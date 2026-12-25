import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { fuelChanges, fuelCsv, fuelYears, psoDayHeadline, psoDayRows, psoPriceOn } from '../../src/lib/petrol-history'
import { PSO_FUEL_CHANGES, PSO_READ_ON } from '../../src/lib/petrol-history-data'
import type { SeriesDay } from '../../src/lib/rate-history'

vi.mock('server-only', () => ({}))

const day = (date: string, headline: number | null) => ({ date, headline })

describe('petrol price history', () => {
  it('archive data is sorted, has no repeated day, no test row and no notice without a change', () => {
    PSO_FUEL_CHANGES.forEach(([date, petrol, diesel], i) => {
      expect(petrol).toBeGreaterThan(50)
      expect(Math.max(petrol, diesel)).toBeLessThan(600)
      const prev = PSO_FUEL_CHANGES[i - 1]
      if (!prev) return
      expect(date > prev[0]).toBe(true)
      expect(petrol !== prev[1] || diesel !== prev[2]).toBe(true)
    })
  })
  it('knows the price in force between two notices, and nothing outside the archive', () => {
    expect(psoPriceOn('2026-11-11')).toEqual({ petrol: 338, diesel: 371 })
    expect(psoPriceOn('2026-12-14')).toEqual({ petrol: 313, diesel: 328 })
    expect(psoPriceOn('2015-12-31')).toBeNull()
    expect(psoPriceOn('2026-12-26')).toBeNull()
  })
  it('adds only real changes after the archive', () => {
    const c = fuelChanges([day('2026-12-29', 307), day('2026-12-26', 305), day('2026-12-24', 1)], [day('2026-12-29', 314), day('2026-12-30', 310)])
    expect(c.filter((x) => x.source === 'zaviya')).toEqual([
      { date: '2026-12-29', petrol: 307, diesel: 314, source: 'zaviya' },
      { date: '2026-12-30', petrol: 307, diesel: 310, source: 'zaviya' },
    ])
    expect(fuelChanges().at(-1)!.date).toBe(PSO_READ_ON)
  })
  it('sums up a year', () => {
    const y = fuelYears(fuelChanges())
    expect(y[0]).toMatchObject({ year: '2026', start: 253.17, end: 305, low: 253.17, high: 458.41, highDate: '2026-04-03' })
    expect(y.at(-1)).toMatchObject({ year: '2016', start: 76.25, high: 76.25 })
    expect(y.find((r) => r.year === '2023')).toMatchObject({ start: 214.8, high: 331.38, highDate: '2023-09-16' })
  })
  it('writes a CSV with a header and one line per change', () => {
    const lines = fuelCsv(fuelChanges()).trim().split('\n')
    expect(lines).toHaveLength(PSO_FUEL_CHANGES.length + 1)
    expect(lines[1]).toBe('2016-01-01,76.25,80.79,,,PSO price archive')
    expect(lines.at(-1)).toBe('2026-12-25,305.00,314.00,2.00,0.00,PSO price archive')
  })
  it('corrects our own record where the archive differs', () => {
    expect(psoDayHeadline(day('2026-11-11', 335), 'petrol_super').headline).toBe(338)
    expect(psoDayHeadline(day('2026-12-29', 307), 'petrol_super').headline).toBe(307)
    expect(psoDayHeadline(day('2026-11-11', 230), 'kerosene').headline).toBe(230)
    const row = { series: 'petrol_super', label: 'Petrol (Super)', suffix: 'per litre', unit: 'PKR/litre', source: 'x', close: 335, open: 346, low: 335, high: 346, readings: 4, lastObservedAt: '2026-11-11T07:00:00Z' } as SeriesDay
    const rows = psoDayRows('2026-11-11', [row])
    expect(rows.map((r) => [r.series, r.close, r.low, r.high])).toEqual([['petrol_super', 338, 338, 338], ['hsd', 371, 371, 371]])
    expect(psoDayRows('2026-11-11', [])).toEqual([])
    expect(psoDayRows('2026-12-29', [row])).toEqual([row])
  })
  it('the page shows the table, the file link and valid Dataset data', async () => {
    const { PetrolHistoryPage, petrolHistoryMetadata } = await import('../../src/components/data/PetrolHistoryPage')
    const html = renderToStaticMarkup(createElement(PetrolHistoryPage, { changes: fuelChanges(), days: [] }))
    expect(html).toContain('/data/petrol-price-history-pakistan.csv')
    expect(html).toContain('"@type":"Dataset"')
    expect(html).toContain('458.41')
    expect(html).not.toContain('NaN')
    expect(String(petrolHistoryMetadata(fuelChanges()).title && JSON.stringify(petrolHistoryMetadata(fuelChanges()).title)).length).toBeLessThanOrEqual(90)
  })
})
