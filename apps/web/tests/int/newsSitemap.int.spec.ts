import { describe, expect, it } from 'vitest'
import { priceDay } from '../../src/lib/appliances/logic'
import { newsEntries, newsSitemapXml, type NewsDoc } from '../../src/lib/news-sitemap'

const NOW = new Date('2026-12-25T00:00:00Z')
const doc = (slug: string, hoursAgo: number, tier: number, over: NewsDoc = {}): NewsDoc => ({ slug, title: `T ${slug}`, category: { slug: 'pakistan' }, publishedAt: new Date(NOW.getTime() - hoursAgo * 3_600_000).toISOString(), sources: [{ tier: 3 }, { tier }], ...over })

describe('news sitemap', () => {
  it('takes only stories with an official source from the last 48 hours', () => {
    const got = newsEntries([doc('official', 2, 1), doc('rewrite', 2, 2), doc('old', 50, 1), doc('untitled', 2, 1, { title: '' }), doc('nosource', 2, 1, { sources: null })], NOW)
    expect(got.map((e) => e.path)).toEqual(['/pakistan/official'])
  })
  it('keeps the newest three of a Pakistan day', () => {
    expect(newsEntries([1, 2, 3, 4].map((h) => doc(`s${h}`, h, 1)), NOW).map((e) => e.path)).toEqual(['/pakistan/s1', '/pakistan/s2', '/pakistan/s3'])
  })
  it('writes valid XML, also with nothing to list', () => {
    const xml = newsSitemapXml(newsEntries([doc('a', 1, 1, { title: 'Jobs & "fees"' })], NOW), 'https://zaviya.pk', 'Zaviya')
    expect(xml).toContain('<news:title>Jobs &amp; &quot;fees&quot;</news:title>')
    expect(xml).toContain('<loc>https://zaviya.pk/pakistan/a</loc>')
    expect(newsSitemapXml([], 'https://zaviya.pk', 'Zaviya')).toMatch(/<urlset[^>]+>\s*<\/urlset>/)
  })
})

describe('priceDay', () => {
  it('is the survey day, not the day we read it', () => {
    expect(priceDay({ specs: [{ label: 'Prices collected on', value: '2026-12-17' }], priceUpdatedAt: '2026-12-24T07:14:32Z' })).toBe('2026-12-17')
    expect(priceDay({ specs: [], priceUpdatedAt: '2026-12-24T07:14:32Z' })).toBe('2026-12-24T07:14:32Z')
  })
})
