import { describe, expect, it } from 'vitest'
import { breakAround, HOLIDAYS_2027, publicHolidayOn, shabEBarat, shabEMeraj, weekday } from '../../src/lib/pk-dates-2027'
import { reopensOn, schoolDay, type VacationView } from '../../src/lib/vacations'

const V: VacationView[] = [
  { region: 'punjab', status: 'notified', startDate: '2026-12-24', endDate: '2027-01-15' },
  { region: 'sindh', status: 'notified', startDate: '2026-12-19', endDate: '2027-01-03' },
  { region: 'kp', status: 'notified', startDate: '2027-01-01', endDate: '2027-01-15' },
  { region: 'balochistan', status: 'notified', startDate: '2026-12-16', endDate: '2027-02-28' },
  { region: 'islamabad', status: 'notified', startDate: '2026-12-25', endDate: '2027-01-01' },
]
const states = (day: string, v = V) => Object.fromEntries(schoolDay(day, v, []).map((d) => [d.region.slug, d.state]))

describe('2027 dates', () => {
  it('puts Shab-e-Meraj on the night of 5 January, as announced', () => {
    expect(shabEMeraj).toEqual({ evening: '2027-01-05', day: '2027-01-06' })
  })
  it('gives two nights for Shab-e-Barat until the moon is announced, then one', () => {
    expect(shabEBarat(null).map((n) => n.evening)).toEqual(['2027-01-22', '2027-01-23'])
    expect(shabEBarat('2027-01-10')).toEqual([{ starts: '2027-01-10', evening: '2027-01-23', day: '2027-01-24' }])
  })
  it('works out long weekends', () => {
    const h = (name: string) => HOLIDAYS_2027.find((x) => x.name.startsWith(name))!
    expect(weekday('2027-02-05')).toBe('Friday')
    expect(breakAround(h('Kashmir'))).toEqual({ start: '2027-02-05', end: '2027-02-07', days: 3 })
    expect(breakAround(h('Eid ul-Fitr')).days).toBe(5)
    expect(breakAround(h('Pakistan Day')).days).toBe(1)
  })
  it('does not call an expected moon day a holiday', () => {
    expect(publicHolidayOn('2026-12-25')).toBe('Quaid-e-Azam Day and Christmas')
    expect(publicHolidayOn('2027-03-10')).toBeNull()
  })
})

describe('is school closed tomorrow', () => {
  it('reads the winter vacations (24 Dec 2026: the page said nothing was closed)', () => {
    expect(states('2026-12-26')).toEqual({ punjab: 'closed', sindh: 'closed', kp: 'partly', balochistan: 'closed', islamabad: 'closed' })
  })
  it('closes everything on a national holiday and on Sunday', () => {
    expect(new Set(Object.values(states('2026-12-25')))).toEqual(new Set(['closed']))
    expect(states('2027-01-31').punjab).toBe('closed')
  })
  it('stays closed over the weekend after a break, then opens', () => {
    expect(reopensOn('2027-01-15')).toBe('2027-01-18')
    expect(states('2027-01-16').punjab).toBe('closed')
    expect(states('2027-01-18')).toEqual({ punjab: 'open', sindh: 'open', kp: 'partly', balochistan: 'partly', islamabad: 'open' })
  })
  it('claims nothing closed when no dates are known', () => {
    expect(states('2026-12-28', []).punjab).toBe('open')
  })
  it('names a smog closure', () => {
    const d = schoolDay('2027-01-20', V, [{ region: 'punjab', scope: 'Lahore division', date: '2027-01-20', reason: 'smog', status: 'announced' }])[0]!
    expect(d.state).toBe('partly')
    expect(d.why).toMatch(/Lahore division: closed for smog/)
  })
})
