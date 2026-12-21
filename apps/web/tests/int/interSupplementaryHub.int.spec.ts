import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RESULT_BOARDS, type ExamView } from '@/lib/result-boards'
import type { BoardView } from '@/lib/results-data'

const state: { exams: ExamView[] } = { exams: [] }
vi.mock('@/lib/results-data', () => ({
  getBoards: async (): Promise<BoardView[]> => RESULT_BOARDS.map((b) => ({ ...b, faqs: [], ...(b.slug === 'bise-lahore' ? { smsCode: '800291' } : {}) })),
  getExams: async () => state.exams,
}))
vi.mock('next/navigation', () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: () => '/', useRouter: () => ({}) }))

const PUNJAB = RESULT_BOARDS.filter((b) => b.region === 'punjab').map((b) => b.slug)
const row = (boardSlug: string, classLevel: 11 | 12, over: Partial<ExamView>): ExamView => ({ boardSlug, classLevel, session: 'supplementary', year: 2026, status: 'expected', ...over })
const waiting = () => PUNJAB.flatMap((s) => [11, 12].map((c) => row(s, c as 11 | 12, { expectedDate: '2027-01-12' })))

async function render() {
  const { default: Page } = await import('@/app/(frontend)/[locale]/results/inter-supplementary-result-2026/page')
  const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ locale: 'en' }) }))
  return html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}

describe('inter second annual hub', () => {
  beforeEach(() => {
    state.exams = [...waiting(), row('bise-quetta', 12, { status: 'announced', announcedDate: '2026-12-15' })]
  })
  it('before the result: one Punjab date, the boards already out, no invented date for the rest', async () => {
    const t = await render()
    expect(t).toContain('of all 9 Punjab boards is due on 12 January 2027. The date is tentative.')
    expect(t).toContain('Already announced outside Punjab: BBISE Quetta (15 December 2026).')
    expect(t).toContain('800291')
    expect(t).toContain('When will FBISE announce the HSSC 2nd annual result 2026?')
    expect(t).toContain('Date not confirmed yet: see the official site')
    expect(t).toContain('متوقع تاریخ 12 جنوری 2027')
  })
  it('on result day: the headline changes with the data', async () => {
    state.exams = state.exams.map((e) => (e.boardSlug === 'bise-lahore' ? { ...e, status: 'announced', announcedDate: '2027-01-12' } : e))
    const t = await render()
    expect(t).toContain('1 of 9 Punjab boards have announced the inter 2nd annual (supply) result 2026: Lahore.')
    expect(t).not.toContain('is due on 12 January 2027')
    expect(t).not.toContain('متوقع تاریخ')
  })
})
