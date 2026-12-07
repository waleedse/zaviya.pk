import { describe, expect, it } from 'vitest'
import { dataPageDescription, dataPageTitle, priceChanges } from '@/lib/data-page-seo'
import { nextPetrol as _np } from '@/lib/data-page-seo'

const petrol = {
  key: 'petrol' as const,
  title: 'Petrol Price Today in Pakistan',
  intro: 'x',
  source: 'y',
  headline: { series: 'petrol_super' as const, label: 'Petrol / litre', value: 311, unit: 'PKR/litre', change: -1, changePct: -0.3, observedAt: '', href: '', spark: [] },
  table: [{ label: 'Petrol (Super)', values: { price: 311 } }, { label: 'High Speed Diesel', values: { price: 342 } }],
}
const now = new Date('2026-12-04T06:00:00Z')

describe('rate page SEO', () => {
  it('title carries the date and both fuel prices', () => {
    expect(dataPageTitle(petrol, now)).toBe('Petrol Price Today in Pakistan, 4 December 2026: Rs 311 (diesel Rs 342)')
  })
  it('description says the move and fits 160 characters', () => {
    const d = dataPageDescription(petrol, now)
    expect(d.startsWith('Petrol Rs 311 per litre today (4 December 2026), down Rs 1; diesel Rs 342 per litre.')).toBe(true)
    expect(d.length).toBeLessThanOrEqual(160)
  })
  it('lists only the days the price changed, newest first', () => {
    expect(
      priceChanges([
        { date: '2026-12-04', headline: 311 },
        { date: '2026-12-03', headline: 312 },
        { date: '2026-12-02', headline: 310 },
        { date: '2026-12-01', headline: 310 },
        { date: '2026-11-30', headline: 312 },
      ]),
    ).toEqual([
      { date: '2026-12-04', value: 311, change: -1 },
      { date: '2026-12-03', value: 312, change: 2 },
      { date: '2026-12-01', value: 310, change: -2 },
    ])
  })
})

import { classPageTitle } from '@/lib/result-boards'
describe('result page titles', () => {
  it('say 9th class, supplementary and the status', () => {
    expect(classPageTitle('BISE Lahore', { classLevel: 9 as never, session: 'supplementary', year: 2026, status: 'expected', expectedDate: '2026-12-08' })).toBe('BISE Lahore 9th Class Supplementary Result 2026 (8 Dec): Check by Roll Number')
    expect(classPageTitle('BISE Lahore', { classLevel: 10 as never, session: 'supplementary', year: 2026, status: 'announced', announcedDate: '2026-12-08' })).toBe('BISE Lahore Matric (10th Class) Supplementary Result 2026: Announced 8 Dec, Check by Roll Number')
    expect(classPageTitle('BISE Lahore', { classLevel: 10 as never, session: 'annual', year: 2026, status: 'announced', announcedDate: '2026-07-29' })).toBe('BISE Lahore 10th Class Result 2026: Announced 29 Jul, Check by Roll Number')
  })
})

describe('announced next petrol price (4 Dec 2026: Rs 311 from 5 December)', () => {
  const page = {
    key: 'petrol',
    title: 'Petrol Price Today in Pakistan',
    headline: { value: 312, change: 0, label: 'Petrol (Super)' },
    table: [
      { label: 'Petrol (Super)', values: { price: 312 } },
      { label: 'Petrol (Super) from 5 December (announced)', values: { price: 311 } },
    ],
    intro: '',
    source: '',
  } as any
  it('reads the row and puts it in the title', () => {
    expect(_np(page)).toEqual({ value: 311, day: '5 December' })
    expect(dataPageTitle(page, new Date('2026-12-04T09:00:00Z'))).toBe('Petrol Price Today in Pakistan, 4 December 2026: Rs 312, from 5 Dec Rs 311')
    expect(dataPageDescription(page, new Date('2026-12-04T09:00:00Z'))).toContain('From 5 December: Rs 311 (announced).')
  })
})
