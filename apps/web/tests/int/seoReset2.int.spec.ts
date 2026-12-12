import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GoneCache, articlePathParts, goneHtml, goneResponse } from '../../src/lib/gone'
import {
  decideBucket,
  flagsChanged,
  normalizePath,
  parseKeepList,
  planPrune,
  removedSitemapXml,
  shouldStampPrunedAt,
  targetFlags,
  type ArticleRow,
} from '../../src/lib/seo-prune'

// ---- the proxy answers 410 for gone stories ----
const loader = vi.fn()
vi.mock('../../src/lib/gone', async (orig) => {
  const real = await orig<typeof import('../../src/lib/gone')>()
  return { ...real, goneCache: new real.GoneCache(() => loader()) }
})

describe('proxy: gone stories answer 410', () => {
  beforeEach(() => {
    loader.mockReset()
    loader.mockResolvedValue({ en: ['dead-story'], ur: ['مردہ-خبر'] })
  })
  const call = async (path: string) => {
    const { proxy } = await import('../../src/proxy')
    return proxy(new NextRequest(`https://zaviya.pk${path}`))
  }

  it('English URL -> 410 with a helpful page (not 404, not a redirect)', async () => {
    const res = await call('/pakistan/dead-story')
    expect(res.status).toBe(410)
    expect(res.headers.get('location')).toBeNull()
    const html = await res.text()
    expect(html).toContain('This story was removed')
    expect(html).toContain('href="/"')
    expect(html).toContain('href="/latest"')
    expect(html).toContain('href="/petrol-price-today-pakistan"')
  })

  it('/ur/ URL (percent-encoded Urdu slug) -> 410 in Urdu with /ur links', async () => {
    const res = await call(`/ur/pakistan/${encodeURIComponent('مردہ-خبر')}`)
    expect(res.status).toBe(410)
    const html = await res.text()
    expect(html).toContain('lang="ur"')
    expect(html).toContain('href="/ur/latest"')
  })

  it('a live story, a category hub and a tool page are not touched', async () => {
    for (const p of ['/pakistan/live-story', '/ur/pakistan/live', '/pakistan', '/ur', '/petrol-price-today-pakistan', '/']) {
      expect((await call(p)).status).toBe(200)
    }
  })

  it('a slug that is gone only in English does not kill the Urdu URL', async () => {
    expect((await call('/ur/pakistan/dead-story')).status).toBe(200)
  })

  it('a failing slug lookup never takes pages down', async () => {
    const c = new GoneCache(() => Promise.reject(new Error('db down')))
    expect(await c.isGone('/pakistan/dead-story')).toBeNull()
  })
})

describe('GoneCache', () => {
  it('loads once per 10 minutes and ignores non-article paths without loading', async () => {
    let t = 1_000
    const load = vi.fn().mockResolvedValue({ en: ['a'], ur: [] })
    const c = new GoneCache(load, () => t)
    expect(await c.isGone('/')).toBeNull()
    expect(await c.isGone('/results/board/x/y')).toBeNull()
    expect(load).not.toHaveBeenCalled()
    expect(await c.isGone('/pakistan/a')).toBe('en')
    expect(await c.isGone('/pakistan/b')).toBeNull()
    expect(load).toHaveBeenCalledTimes(1)
    t += 11 * 60_000
    load.mockResolvedValue({ en: ['b'], ur: [] })
    expect(await c.isGone('/pakistan/b')).toBe('en')
    expect(await c.isGone('/pakistan/a')).toBeNull()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('keeps the last good set when a refresh fails', async () => {
    let t = 0
    const load = vi.fn().mockResolvedValueOnce({ en: ['a'], ur: [] }).mockRejectedValue(new Error('x'))
    const c = new GoneCache(load, () => t)
    expect(await c.isGone('/pakistan/a')).toBe('en')
    t += 11 * 60_000
    expect(await c.isGone('/pakistan/a')).toBe('en')
  })

  it('path parts: article shapes only', () => {
    expect(articlePathParts('/pakistan/x')).toEqual([{ locale: 'en', slug: 'x' }])
    expect(articlePathParts('/ur/pakistan/x/')).toEqual([{ locale: 'ur', slug: 'x' }])
    expect(articlePathParts('/ur/pakistan')).toEqual([{ locale: 'en', slug: 'pakistan' }])
    expect(articlePathParts('/a/b/c')).toEqual([])
    expect(goneResponse('en').status).toBe(410)
    expect(goneHtml('en')).toContain('noindex')
  })
})

// ---- listings never read a gone story ----
vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: vi.fn() }))
const wheres: string[] = []
vi.mock('../../src/lib/payload', () => ({
  getPayloadClient: async () => ({
    find: async (a: { collection: string; where?: unknown }) => {
      if (a.collection === 'articles') wheres.push(JSON.stringify(a.where))
      return { docs: a.collection === 'articles' ? [] : [{ id: 1, slug: 'x', name: 'x' }], totalDocs: 0, totalPages: 1, page: 1 }
    },
    count: async (a: { where?: unknown }) => {
      wheres.push(JSON.stringify(a.where))
      return { totalDocs: 0 }
    },
    findByID: async () => ({}),
  }),
}))

describe('listings exclude gone stories', () => {
  it('article page, hubs, tags, latest, archive, search and related all filter seo.gone', async () => {
    const q = await import('../../src/lib/queries')
    wheres.length = 0
    await Promise.allSettled([
      q.getArticle('en', 'pakistan', 'x'),
      q.getArticleBySlug('en', 'x'),
      q.getCategoryFeed('en', 'pakistan', 1),
      q.getTagFeed('en', 'x', 1),
      q.getTagStoryCount('en', 'x'),
      q.getLatestLinks('en', null, 1),
      q.getArchiveDay('en', '2026-12-01'),
      q.getArchiveDays(),
      q.getTopStories('en', 24, 5),
      q.getStoryDigests(3),
      q.getMostRead('en', 5),
      q.getBreaking('en'),
      q.getLive('en'),
      q.search('en', 'petrol'),
    ])
    expect(wheres.length).toBeGreaterThan(8)
    for (const w of wheres) expect(w).toContain('"seo.gone":{"not_equals":true}')
  })
})

describe('sitemap and RSS sources', () => {
  it('sitemap.ts and rss.xml filter seo.gone', async () => {
    const { readFileSync } = await import('node:fs')
    for (const f of ['src/app/(frontend)/sitemap.ts', 'src/app/(frontend)/rss.xml/route.ts']) {
      expect(readFileSync(f, 'utf8')).toContain("'seo.gone': { not_equals: true }")
    }
  })
})

// ---- bucket rules ----
describe('prune buckets', () => {
  const base = { inKeepList: false, ageDays: 30, views30: 0 }
  it('keep-list wins over everything', () => {
    expect(decideBucket({ ...base, inKeepList: true })).toBe('keep')
    expect(decideBucket({ ...base, inKeepList: true, alreadyGone: true })).toBe('keep')
  })
  it('old and unread -> gone', () => {
    expect(decideBucket(base)).toBe('gone')
    expect(decideBucket({ ...base, views30: 4 })).toBe('gone')
  })
  it('5 views or more -> noindex', () => expect(decideBucket({ ...base, views30: 5 })).toBe('noindex'))
  it('14 days or younger -> noindex even with no views', () => {
    expect(decideBucket({ ...base, ageDays: 14 })).toBe('noindex')
    expect(decideBucket({ ...base, ageDays: 15 })).toBe('gone')
  })
  it('a gone story stays gone on a re-run', () => expect(decideBucket({ ...base, views30: 99, alreadyGone: true })).toBe('gone'))
  it('flags per bucket', () => {
    expect(targetFlags('keep')).toEqual({ noindex: false, gone: false })
    expect(targetFlags('noindex')).toEqual({ noindex: true, gone: false })
    expect(targetFlags('gone')).toEqual({ noindex: true, gone: true })
  })
  it('prunedAt only on a real change to gone/noindex', () => {
    const n = targetFlags('noindex')
    expect(shouldStampPrunedAt({ noindex: false, gone: false }, n)).toBe(true)
    expect(shouldStampPrunedAt(n, n)).toBe(false)
    expect(shouldStampPrunedAt(n, targetFlags('gone'))).toBe(true)
    expect(shouldStampPrunedAt(n, targetFlags('keep'))).toBe(false)
    expect(flagsChanged(n, n)).toBe(false)
  })
})

describe('planPrune', () => {
  const now = new Date('2026-12-13T00:00:00Z')
  const row = (o: Partial<ArticleRow>): ArticleRow => ({
    id: 1, category: 'pakistan', enSlug: 'a', urSlug: 'اے', publishedAt: '2026-11-01T00:00:00Z', noindex: false, gone: false, ...o,
  })
  const keep = parseKeepList('/,/pakistan/kept,/ur/business/urdu-kept,/Pakistan/Other/')

  it('en and /ur views add up, keep-list matches either language', () => {
    const views = new Map([[normalizePath('/pakistan/a'), 3], [normalizePath('/ur/pakistan/اے'), 3]])
    const [a, kept, urKept] = planPrune(
      [row({}), row({ id: 2, enSlug: 'kept' }), row({ id: 3, category: 'business', enSlug: 'zz', urSlug: 'urdu-kept' })],
      views, keep, now,
    )
    expect(a!.views30).toBe(6)
    expect(a!.bucket).toBe('noindex')
    expect(kept!.bucket).toBe('keep')
    expect(urKept!.bucket).toBe('keep')
  })

  it('is idempotent: applying the plan and planning again changes nothing', () => {
    const rows = [row({}), row({ id: 2, enSlug: 'kept', noindex: true }), row({ id: 3, enSlug: 'young', publishedAt: '2026-12-10T00:00:00Z' })]
    const first = planPrune(rows, new Map(), keep, now)
    expect(first.filter((d) => d.changed).length).toBe(3)
    const after = rows.map((r, i) => ({ ...r, noindex: first[i]!.to.noindex, gone: first[i]!.to.gone }))
    expect(planPrune(after, new Map(), keep, now).some((d) => d.changed)).toBe(false)
  })

  it('counts per bucket', () => {
    const rows = [row({ id: 1 }), row({ id: 2, enSlug: 'b', publishedAt: '2026-12-12T00:00:00Z' }), row({ id: 3, enSlug: 'kept' })]
    const plan = planPrune(rows, new Map(), keep, now)
    expect(plan.map((d) => d.bucket)).toEqual(['gone', 'noindex', 'keep'])
  })
})

describe('removed sitemap', () => {
  it('lists loc and lastmod, escapes, caps at 5000', () => {
    const xml = removedSitemapXml([{ loc: 'https://zaviya.pk/a?x=1&y=2', lastmod: '2026-12-13T10:00:00.000Z' }])
    expect(xml).toContain('<loc>https://zaviya.pk/a?x=1&amp;y=2</loc><lastmod>2026-12-13T10:00:00.000Z</lastmod>')
    const many = Array.from({ length: 6000 }, (_, i) => ({ loc: `https://zaviya.pk/p/${i}`, lastmod: '2026-12-13T00:00:00.000Z' }))
    expect(removedSitemapXml(many).match(/<url>/g)).toHaveLength(5000)
  })
  it('robots.txt lists it', async () => {
    const robots = (await import('../../src/app/robots')).default()
    expect(JSON.stringify(robots.sitemap)).toContain('/removed-sitemap.xml')
  })
})
