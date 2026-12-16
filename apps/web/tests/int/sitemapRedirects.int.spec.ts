import { describe, expect, it } from 'vitest'
import { enforceSitemapPolicy } from '../../src/lib/sitemap-core'
import { PERMANENT_REDIRECTS } from '../../src/lib/redirects'

describe('sitemap drops redirecting URLs', () => {
  it('never lists a permanent redirect source, keeps its destination', () => {
    const site = 'https://zaviya.pk'
    const out = enforceSitemapPolicy([
      { url: `${site}/tech-telecom/e-passport-fee-in-pakistan` },
      { url: `${site}/passport-fee-pakistan` },
      { url: `${site}/cnic-fee-pakistan` },
    ])
    expect(out.map((e) => e.url)).toEqual([`${site}/passport-fee-pakistan`, `${site}/cnic-fee-pakistan`])
  })
  it('every redirect points at a different path', () => {
    for (const r of PERMANENT_REDIRECTS) expect(r.destination).not.toBe(r.source)
  })
})
