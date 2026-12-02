import { describe, expect, it } from 'vitest'
import { budgetFromSegment, budgetHref, budgetLabel, monthYearPk, productSearchName } from '@/lib/search/product-pure'

describe('productSearchName', () => {
  it('cuts the store title at its first separator', () => {
    expect(productSearchName('ST12 High Bass Handsfree Earphones with Mic & Volume Control | Universal Android Compatible | Gaming')).toBe('ST12 High Bass Handsfree Earphones with Mic & Volume Control')
    expect(productSearchName('Samsung Galaxy A17 (8GB/256GB) - PTA Approved')).toBe('Samsung Galaxy A17')
    expect(productSearchName('Apple MacBook Air 13 inch M4, 16GB RAM, 256GB')).toBe('Apple MacBook Air 13 inch M4')
  })
  it('keeps short titles and caps long ones on a word boundary', () => {
    expect(productSearchName('Haier HSU-12 AC')).toBe('Haier HSU-12 AC')
    const t = productSearchName('Word '.repeat(30))
    expect(t.length).toBeLessThanOrEqual(60)
    expect(t.endsWith(' ')).toBe(false)
  })
  it('does not cut a separator in the first 12 characters', () => {
    expect(productSearchName('Tecno (Spark 40) Pro')).toBe('Tecno (Spark 40) Pro')
  })
})

describe('budget pages', () => {
  it('accepts only the fixed steps', () => {
    expect(budgetFromSegment('under-100000')).toBe(100000)
    expect(budgetFromSegment('under-99999')).toBeNull()
    expect(budgetFromSegment('laptops')).toBeNull()
    expect(budgetFromSegment(undefined)).toBeNull()
  })
  it('labels rupees the way people search', () => {
    expect(budgetLabel(100000)).toBe('Rs 1 lakh')
    expect(budgetLabel(150000)).toBe('Rs 1.5 lakh')
    expect(budgetLabel(50000)).toBe('Rs 50,000')
    expect(budgetHref('/prices/c/electronics/laptops', 100000)).toBe('/prices/c/electronics/laptops/under-100000')
  })
  it('month and year in Pakistan time', () => {
    expect(monthYearPk(new Date('2026-11-30T20:00:00Z'))).toBe('December 2026')
  })
})
