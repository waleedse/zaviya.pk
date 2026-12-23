import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { ABBOTTABAD_FORMS, FORMS_2026, INTER_DATE_SHEET_UPDATED, INTER_PAPERS_2026, START_2026 } from '@/lib/inter-date-sheet-2027'
import { staticCoreEntries } from '@/lib/sitemap-core'

vi.mock('next/navigation', () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: () => '/', useRouter: () => ({}) }))

const weekday = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay()

describe('inter date sheet 2027', () => {
  it('says first that the sheet is not out, then the dates with their status', async () => {
    const { default: Page } = await import('@/app/(frontend)/[locale]/results/inter-date-sheet-2027/page')
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ locale: 'en' }) }))
    const t = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    expect(t).toContain('The 2nd year and 1st year date sheet 2027 of the Punjab boards is not out yet')
    expect(t).toContain('End of April (tentative)')
    expect(t).toContain('Middle of May (reported, no exact day)')
    expect(t).toContain('Thursday 21 May')
    expect(t).toContain('Rs 3,300')
  })
  it('2026 papers: no weekend, 12th class before 11th, none before the first day', () => {
    for (const r of INTER_PAPERS_2026) {
      for (const d of [r.class12, r.class11]) expect([1, 2, 3, 4, 5]).toContain(weekday(d))
      expect(r.class12 > START_2026.class12 && r.class12 < START_2026.class11).toBe(true)
      expect(r.class11 > START_2026.class11).toBe(true)
    }
  })
  it('form windows join up and fees rise with each stage', () => {
    for (let i = 1; i < FORMS_2026.length; i++) expect(Date.parse(FORMS_2026[i]!.from) - Date.parse(FORMS_2026[i - 1]!.to)).toBe(86_400_000)
    for (let i = 1; i < ABBOTTABAD_FORMS.length; i++) {
      expect(ABBOTTABAD_FORMS[i]!.last > ABBOTTABAD_FORMS[i - 1]!.last).toBe(true)
      expect(ABBOTTABAD_FORMS[i]!.class11).toBeGreaterThanOrEqual(ABBOTTABAD_FORMS[i - 1]!.class11)
    }
  })
  it('is in the sitemap with the day its facts changed', () => {
    const e = staticCoreEntries('https://zaviya.pk').find((x) => x.url === 'https://zaviya.pk/results/inter-date-sheet-2027')
    expect(e?.lastModified).toBe(INTER_DATE_SHEET_UPDATED)
  })
})
