import { describe, expect, it } from 'vitest'
import { classifySource } from '../../src/lib/analytics'
import { whatsappShareHref } from '../../src/components/share/WhatsAppShare'

describe('WhatsApp share', () => {
  it('builds a wa.me link with the fact, brand and a utm-tagged page URL', () => {
    const href = whatsappShareHref('Petrol Rs315 from 8 Dec', '/petrol-price-today-pakistan/2026-12-08')
    expect(href.startsWith('https://wa.me/?text=')).toBe(true)
    const text = decodeURIComponent(href.slice('https://wa.me/?text='.length))
    expect(text).toContain('Petrol Rs315 from 8 Dec')
    expect(text).toContain('zaviya.pk')
    expect(text).toMatch(/\/petrol-price-today-pakistan\/2026-12-08\?utm_source=whatsapp&utm_medium=share$/)
  })

  it('uses & when the path already has a query', () => {
    const text = decodeURIComponent(whatsappShareHref('x', '/a?b=1').slice('https://wa.me/?text='.length))
    expect(text).toContain('/a?b=1&utm_source=whatsapp&utm_medium=share')
  })

  it('counts a shared-link visit as whatsapp, with or without a referrer', () => {
    expect(classifySource(undefined, 'whatsapp', 'zaviya.pk')).toBe('whatsapp')
    expect(classifySource(undefined, 'WhatsApp', 'zaviya.pk')).toBe('whatsapp')
    expect(classifySource('https://www.google.com/', 'whatsapp', 'zaviya.pk')).toBe('whatsapp')
    expect(classifySource(undefined, undefined, 'zaviya.pk')).toBe('direct')
  })
})
