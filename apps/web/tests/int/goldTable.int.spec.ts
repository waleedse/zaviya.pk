import { describe, expect, it } from 'vitest'
import { goldTableFromHeadline, type GoldTableRow } from '@/lib/sarafa'

const rows: GoldTableRow[] = [
  { label: '24K', values: { tola: 374659, '10g': 321216, gram: 32122 } },
  { label: '22K', values: { tola: 343438, '10g': 294448, gram: 29445 } },
  { label: '18 قیراط', values: { tola: 280995, gram: 24091 } },
  { label: 'Silver', values: { tola: 4500 } },
]

describe('gold table follows the headline', () => {
  it('24K per tola is the headline number and other karats are its share', () => {
    const t = goldTableFromHeadline(rows, 381636)
    expect(t[0]!.values).toEqual({ tola: 381636, '10g': 327197, gram: 32720 })
    expect(t[1]!.values.tola).toBe(349833)
    expect(t[2]!.values).toEqual({ tola: 286227, gram: 24540 })
  })
  it('leaves other rows and a missing headline alone', () => {
    expect(goldTableFromHeadline(rows, 381636)[3]).toEqual(rows[3])
    expect(goldTableFromHeadline(rows, 0)).toEqual(rows)
  })
})
