import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BOARD_FEES, matricFee, MATRIC_FEE_UPDATED } from '@/lib/matric-admission-fee-2027'
import { PERMANENT_REDIRECTS } from '@/lib/redirects'
import { MATRIC_FEE_PATH, RESULT_BOARDS } from '@/lib/result-boards'
import { staticCoreEntries } from '@/lib/sitemap-core'

vi.mock('next/navigation', () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: () => '/', useRouter: () => ({}) }))

async function render() {
  const { default: Page } = await import('@/app/(frontend)/[locale]/results/matric-admission-fee-2027/page')
  const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ locale: 'en' }) }))
  return html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
}
const board = (s: string) => BOARD_FEES.find((b) => b.slug === s)!

describe('matric admission fee 2027', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
  })
  afterEach(() => {
    vi.useRealTimers()
  })
  it('has all nine Punjab boards once', () => {
    expect(BOARD_FEES.map((b) => b.slug).sort()).toEqual(RESULT_BOARDS.filter((b) => b.region === 'punjab').map((b) => b.slug).sort())
  })
  it('totals equal the lines of the notices', () => {
    expect(board('bise-lahore').regular.single).toEqual([900 + 870 + 80 + 350, 900 + 870 + 1000 + 80 + 350 + 280, 1800 + 870 + 1000 + 80 + 350 + 280])
    expect(board('bise-gujranwala').private.single).toEqual([950 + 1300 + 300, 950 + 1300 + 1300 + 300, 1900 + 1300 + 1300 + 300])
    expect(board('bise-rawalpindi').private.single).toEqual([850, 850 + 1100, 1700 + 1100].map((n) => n + 1050 + 400 + 250 + 300 + 30))
    expect(board('bise-sahiwal').regular.single).toEqual([700 + 800 + 350, 700 + 800 + 1000 + 350, 1400 + 800 + 1000 + 350])
    expect(board('bise-bahawalpur').private.single).toEqual([950 + 1300 + 400 + 1400 + 425, 950 + 1300 + 400 + 425, 1900 + 1300 + 400 + 1400 + 425])
  })
  it('prints the late totals of a notice, works them out only from a printed exam fee', () => {
    expect(matricFee(board('bise-multan'), 'regular', 1, 'triple')).toEqual({ amount: 5700, printed: true })
    expect(matricFee(board('bise-lahore'), 'regular', 1, 'double')).toEqual({ amount: 4380, printed: false })
    expect(matricFee(board('bise-lahore'), 'regular', 2, 'triple')).toEqual({ amount: 4380 + 3600, printed: false })
    expect(matricFee(board('bise-sargodha'), 'regular', 1, 'double')).toBeUndefined()
  })
  it('fees rise with every stage', () => {
    for (const b of BOARD_FEES)
      for (const who of ['regular', 'private'] as const)
        for (const c of [0, 1, 2] as const) {
          const n = (['single', 'double', 'triple'] as const).map((s) => matricFee(b, who, c, s)?.amount).filter((x): x is number => !!x)
          expect([...n].sort((x, y) => x - y)).toEqual(n)
        }
  })
  it('says the stage of the day, and nothing false after the last window', async () => {
    vi.setSystemTime(new Date('2026-12-28T07:00:00Z'))
    expect(await render()).toContain('now take the double fee, until 28 December 2026')
    vi.setSystemTime(new Date('2026-12-28T19:30:00Z'))
    expect(await render()).toContain('now take the triple fee, until 11 January 2027')
    vi.setSystemTime(new Date('2027-01-12T07:00:00Z'))
    const t = await render()
    expect(t).toContain('ended on 11 January 2027')
    expect(t).not.toContain('now take the')
  })
  it('is in the sitemap and takes over the old story', () => {
    const e = staticCoreEntries('https://zaviya.pk').find((x) => x.url === `https://zaviya.pk${MATRIC_FEE_PATH}`)
    expect(e?.lastModified).toBe(MATRIC_FEE_UPDATED)
    expect(PERMANENT_REDIRECTS.filter((r) => r.destination === MATRIC_FEE_PATH)).toHaveLength(2)
  })
})
