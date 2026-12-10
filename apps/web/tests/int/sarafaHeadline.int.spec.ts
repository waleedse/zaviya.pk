import type { RateTick } from '@zaviya/shared'
import { describe, expect, it } from 'vitest'
import { isFreshSarafa, parseSarafaSource, pickGoldTick, sarafaHeadlineLabel } from '../../src/lib/sarafa'
import { rateFamilyByKey, summariseDay } from '../../src/lib/rate-history'

const spot: RateTick = {
  series: 'gold_24k_tola',
  label: 'Gold 24K / tola',
  value: 391_727,
  unit: 'PKR/tola',
  change: 120,
  changePct: 0.03,
  observedAt: '2026-12-10T10:00:00.000Z',
  href: '/gold-rate-today-pakistan',
  spark: [390_000, 391_727],
}
const NOW = Date.parse('2026-12-10T10:30:00Z')
const row = (value: number, observedAt: string, source = 'APGJSA (Sarafa) via ProPakistani 10 Dec 2026 | https://propakistani.pk/2026/12/10/gold/') => ({ value, observedAt, source })

describe('gold headline selection (APGJSA Sarafa vs spot estimate)', () => {
  it('headlines the fresh Sarafa row with the estimate as second line, change vs the previous day', () => {
    const t = pickGoldTick(spot, [row(400_636, '2026-12-10T09:04:38Z'), row(398_436, '2026-12-09T09:22:15Z', 'APGJSA (Sarafa) via ProPakistani 9 Dec 2026 | https://p/9')], NOW)
    expect(t.value).toBe(400_636)
    expect(t.change).toBe(2_200)
    expect(t.label).toBe('Gold 24K (Sarafa) / tola')
    expect(t.observedAt).toBe('2026-12-10T09:04:38Z')
    expect(t.sarafa).toEqual({ asOf: '2026-12-10T09:04:38Z', outlet: 'ProPakistani', url: 'https://propakistani.pk/2026/12/10/gold/', spotEstimate: 391_727 })
    expect(t.spark).toEqual([398_436, 400_636])
  })
  it('keeps the spot estimate when there is no Sarafa row', () => {
    expect(pickGoldTick(spot, [], NOW)).toBe(spot)
    expect(pickGoldTick(spot, [{ value: 391_000, observedAt: '2026-12-10T09:00:00Z', source: 'International spot × PKR (estimate)' }], NOW)).toBe(spot)
  })
  it('falls back when the Sarafa row is older than 2 days (PKT calendar)', () => {
    expect(pickGoldTick(spot, [row(399_000, '2026-12-07T09:00:00Z')], NOW)).toBe(spot)
    expect(pickGoldTick(spot, [row(399_000, '2026-12-08T09:00:00Z')], NOW).value).toBe(399_000)
  })
  it('accepts hand-entered rows without a link', () => {
    const t = pickGoldTick(spot, [row(401_000, '2026-12-09T08:00:00Z', 'APGJSA via Business Recorder 9 Dec 2026')], NOW)
    expect(t.sarafa).toMatchObject({ outlet: 'Business Recorder', url: undefined })
  })
  it('freshness handles the Pakistan day boundary and future timestamps', () => {
    const lateNight = Date.parse('2026-12-10T19:30:00Z') // 11 Dec 00:30 PKT
    expect(isFreshSarafa('2026-12-08T19:30:00Z', lateNight)).toBe(true) // 9 Dec PKT: 2 days
    expect(isFreshSarafa('2026-12-08T18:30:00Z', lateNight)).toBe(false) // 8 Dec 23:30 PKT: 3 days
    expect(isFreshSarafa('2026-12-11T09:00:00Z', NOW)).toBe(false)
  })
  it('parses source text', () => {
    expect(parseSarafaSource('APGJSA (Sarafa) via ProPakistani 10 Dec 2026 (22/24 of 24K) | https://x.pk/a')).toEqual({ outlet: 'ProPakistani', url: 'https://x.pk/a' })
  })
  it('labels the page headline in English and Urdu', () => {
    expect(sarafaHeadlineLabel('2026-12-10T09:04:38Z', 'en')).toBe('Sarafa rate (APGJSA), 10 Dec 2026')
    expect(sarafaHeadlineLabel('2026-12-10T09:04:38Z', 'ur')).toContain('صرافہ ریٹ (APGJSA)')
  })
  it('a dated rate page shows the Sarafa close, not the later spot estimate', () => {
    const rows = summariseDay(rateFamilyByKey('gold'), [
      { series: 'gold_24k_tola', value: 400_636, unit: 'PKR/tola', source: 'APGJSA (Sarafa) via ProPakistani 10 Dec 2026 | https://x', observedAt: '2026-12-10T09:04:38Z' },
      { series: 'gold_24k_tola', value: 391_727, unit: 'PKR/tola', source: 'International spot × PKR (estimate)', observedAt: '2026-12-10T12:00:00Z' },
    ])
    expect(rows[0]).toMatchObject({ close: 400_636, source: 'APGJSA (Sarafa) via ProPakistani 10 Dec 2026' })
  })
})
