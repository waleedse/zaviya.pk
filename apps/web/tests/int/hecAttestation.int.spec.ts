import { describe, expect, it } from 'vitest'
import { APPLY_STEPS, DOCUMENT_TYPES, HEC, SOURCES, UPDATED, rs } from '../../src/lib/hec-attestation'
import { staticCoreEntries } from '../../src/lib/sitemap-core'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS } from '../../src/lib/index-scope'

const SITE = 'https://zaviya.pk'

describe('HEC degree attestation fee data', () => {
  it('prints only the fee HEC lists: Rs 3,000 per document, four document types', () => {
    expect(HEC.feePerDocument).toBe(3000)
    expect(rs(HEC.feePerDocument)).toBe('Rs 3,000')
    expect(DOCUMENT_TYPES.map((d) => d.name)).toEqual(['Degree', 'Transcript', 'Provisional certificate', 'HEC equivalence letter'])
  })
  it('every source is an hec.gov.pk page and the payment steps name 1-Link', () => {
    expect(SOURCES.every((s) => new URL(s.url).hostname.endsWith('hec.gov.pk'))).toBe(true)
    expect(APPLY_STEPS.join(' ')).toContain('1-Link')
  })
})

describe('HEC page in sitemap.xml', () => {
  it('is listed once with a real lastmod equal to the page date', () => {
    expect(CORE_TOOL_PATHS).toContain('/hec-degree-attestation-fee')
    const hits = staticCoreEntries(SITE).filter((e) => e.url === `${SITE}/hec-degree-attestation-fee`)
    expect(hits).toHaveLength(1)
    expect(hits[0]!.lastModified).toBe(UPDATED)
    expect(CORE_TOOL_LASTMOD['/hec-degree-attestation-fee']).toBe(UPDATED)
  })
})
