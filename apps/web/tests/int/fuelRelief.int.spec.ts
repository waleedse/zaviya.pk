import { describe, expect, it } from 'vitest'
import { RELIEF, tokenState } from '../../src/lib/fuel-relief'
import { CORE_TOOL_LASTMOD } from '../../src/lib/index-scope'

describe('fuel relief 9771 after the end', () => {
  it('knows which issued tokens still work', () => {
    expect(tokenState('2026-12-26')).toBe('both')
    expect(tokenState('2026-12-27')).toBe('both')
    expect(tokenState('2026-12-28')).toBe('cars')
    expect(tokenState('2026-12-30')).toBe('cars')
    expect(tokenState('2026-12-31')).toBe('none')
  })
  it('tells the sitemap the day the page last changed', () => {
    expect(CORE_TOOL_LASTMOD['/fuel-relief-9771-pakistan']).toBe(RELIEF.asOf)
  })
})
