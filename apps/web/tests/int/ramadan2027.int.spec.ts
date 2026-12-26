import { describe, expect, it } from 'vitest'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'
import { HOLIDAYS_2027, shabEBarat } from '../../src/lib/pk-dates-2027'
import { findCity, formatClock, PK_CITIES } from '../../src/lib/prayer-times'
import { eidDays, fastRows, fastTimes, firstFasts, night27, RAMADAN_CITIES, RAMADAN_INDEXED_CITIES, RAMADAN_PATH, RAMADAN_UPDATED, ramadanCityPath, ramadanSitemapPaths } from '../../src/lib/ramadan-2027'

const hm = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))

describe('ramadan calendar 2027', () => {
  it('gives both possible months until the moon is announced, then one', () => {
    expect(firstFasts(null)).toEqual(['2027-02-08', '2027-02-09'])
    const rows = fastRows(findCity('lahore'), null)
    expect(rows).toHaveLength(31)
    expect(rows[0]).toMatchObject({ date: '2027-02-08', roza: [1, null] })
    expect(rows[1]!.roza).toEqual([2, 1])
    expect(rows[30]).toMatchObject({ date: '2027-03-10', roza: [null, 30] })
    const set = fastRows(findCity('lahore'), '2027-02-08')
    expect(set).toHaveLength(30)
    expect(set[29]).toMatchObject({ date: '2027-03-09', roza: [30] })
  })
  it('works out the 27th night and the Eid range', () => {
    expect(night27(null)).toEqual(['2027-03-05', '2027-03-06'])
    expect(eidDays(null)).toEqual(['2027-03-09', '2027-03-10', '2027-03-11'])
    expect(eidDays(null)).toContain(HOLIDAYS_2027.find((h) => h.name === 'Eid ul-Fitr')!.start)
  })
  it('fits the Shaban dates on the Shab e Barat page', () => {
    const gaps = shabEBarat(null).map((b) => (Date.parse(firstFasts(null)[1]!) - Date.parse(b.starts)) / 86_400_000)
    expect(gaps).toContain(30)
  })
  // AlAdhan, method 1 (Karachi), read 26 Dec 2026: Fajr and Maghrib
  it.each([
    ['karachi', '2027-02-08', '05:53', '18:22'],
    ['karachi', '2027-03-10', '05:31', '18:38'],
    ['lahore', '2027-02-08', '05:28', '17:43'],
    ['lahore', '2027-03-10', '04:59', '18:07'],
    ['peshawar', '2027-02-20', '05:30', '18:02'],
  ])('is within a minute of a second calculation: %s %s', (slug, day, fajr, maghrib) => {
    const t = fastTimes(findCity(slug), day)
    expect(Math.abs(t.sehri - hm(fajr))).toBeLessThanOrEqual(1)
    expect(Math.abs(t.iftar - hm(maghrib))).toBeLessThanOrEqual(1)
  })
  it('keeps the day-to-day change the hub page states', () => {
    for (const c of PK_CITIES) {
      const [a, b] = [fastTimes(c, '2027-02-08'), fastTimes(c, '2027-02-09')]
      expect(Math.abs(a.sehri - b.sehri), c.slug).toBeLessThanOrEqual(1)
      expect(Math.abs(a.iftar - b.iftar), c.slug).toBeLessThanOrEqual(1)
    }
    expect(formatClock(fastTimes(findCity('lahore'), '2027-02-08').iftar)).toMatch(/PM$/)
  })
  it('shares one page between Islamabad and Rawalpindi because the times match', () => {
    for (const r of fastRows(findCity('islamabad'), null)) {
      const t = fastTimes(findCity('rawalpindi'), r.date)
      expect(Math.abs(t.sehri - r.sehri)).toBeLessThanOrEqual(1)
      expect(Math.abs(t.iftar - r.iftar)).toBeLessThanOrEqual(1)
    }
    expect(ramadanCityPath('rawalpindi')).toBe(ramadanCityPath('islamabad'))
    expect(RAMADAN_CITIES).toHaveLength(PK_CITIES.length - 1)
  })
  it('lists the hub and only the searched cities in the sitemap', () => {
    expect(ramadanSitemapPaths()).toHaveLength(1 + RAMADAN_INDEXED_CITIES.length)
    for (const p of ramadanSitemapPaths()) {
      expect(CORE_TOOL_PATHS).toContain(p)
      expect(CORE_TOOL_LASTMOD[p]).toBe(RAMADAN_UPDATED)
    }
    expect(CORE_TOOL_PATHS).not.toContain(`${RAMADAN_PATH}/gwadar`)
    for (const s of RAMADAN_INDEXED_CITIES) expect(RAMADAN_CITIES.map((c) => c.slug)).toContain(s)
  })
})
