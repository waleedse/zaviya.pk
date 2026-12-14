import { describe, expect, it } from 'vitest'
import { PKM, REQUIRED_DOCUMENTS, SOURCES, STEPS, UPDATED, rs } from '../../src/lib/police-character-certificate'
import { staticCoreEntries } from '../../src/lib/sitemap-core'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'

const SITE = 'https://zaviya.pk'
const PATH = '/police-character-certificate-fee-punjab'

describe('Police character certificate fee data', () => {
  it('prints only what PKM lists: Rs 350, 3 working days, courier', () => {
    expect(PKM.fee).toBe(350)
    expect(rs(PKM.fee)).toBe('Rs 350')
    expect(PKM.feeLine).toContain('Rs. 350')
    expect(PKM.turnaround).toBe('3 working days after application date')
    expect(PKM.delivery).toBe('Courier')
  })
  it('every source is a punjab.gov.pk page and the steps carry the fee', () => {
    expect(SOURCES.every((s) => new URL(s.url).hostname.endsWith('punjab.gov.pk'))).toBe(true)
    expect(STEPS.join(' ')).toContain('Rs 350')
    expect(REQUIRED_DOCUMENTS).toHaveLength(5)
  })
})

describe('Police character certificate page in sitemap.xml', () => {
  it('is listed once with a real lastmod equal to the page date', () => {
    expect(CORE_TOOL_PATHS).toContain(PATH)
    const hits = staticCoreEntries(SITE).filter((e) => e.url === `${SITE}${PATH}`)
    expect(hits).toHaveLength(1)
    expect(hits[0]!.lastModified).toBe(UPDATED)
    expect(CORE_TOOL_LASTMOD[PATH]).toBe(UPDATED)
  })
})
