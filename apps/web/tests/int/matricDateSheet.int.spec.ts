import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FEE_STAGES, feeStageOn, LAST_YEAR, MOCK_PHASE_2 } from '@/lib/date-sheet-2027'

vi.mock('next/navigation', () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: () => '/', useRouter: () => ({}) }))

async function render() {
  const { default: Page } = await import('@/app/(frontend)/[locale]/results/matric-date-sheet-2027/page')
  const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ locale: 'en' }) }))
  return html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

describe('matric date sheet 2027', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
  })
  afterEach(() => {
    vi.useRealTimers()
  })
  it('answers first, says the paper-wise sheet is not out, and shows the fee stage of the day', async () => {
    vi.setSystemTime(new Date('2026-12-22T07:00:00Z'))
    const t = await render()
    expect(t).toContain('The matric date sheet 2027 of the Punjab boards starts on 16 March 2027')
    expect(t).toContain('paper-by-paper sheet is not out yet')
    expect(t).toContain('18 March 2027 (tentative)')
    expect(t).toContain('Wednesday 20 January')
    expect(t).toMatch(/Punjab boards today: double fee , until 28 December 2026/)
  })
  it('drops the "today" line after the last common window', async () => {
    vi.setSystemTime(new Date('2027-01-12T07:00:00Z'))
    expect(await render()).not.toContain('Punjab boards today')
  })
  it('fee windows join up without a gap', () => {
    for (let i = 1; i < FEE_STAGES.length; i++) expect(Date.parse(FEE_STAGES[i]!.from) - Date.parse(FEE_STAGES[i - 1]!.to)).toBe(86_400_000)
    expect(feeStageOn('2026-12-21')?.name).toBe('Single fee')
    expect(feeStageOn('2027-01-12')).toBeUndefined()
  })
  it('no paper falls on a Sunday and the mock papers are in order', () => {
    const days = MOCK_PHASE_2.map((p) => p.date)
    expect([...days].sort()).toEqual(days)
    for (const d of [...days, ...LAST_YEAR.flatMap((r) => [r.class9, r.class10])]) expect(new Date(`${d}T12:00:00Z`).getUTCDay()).not.toBe(0)
  })
})
