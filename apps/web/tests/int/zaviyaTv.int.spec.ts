import { describe, expect, it, vi } from 'vitest'

vi.mock('../../src/lib/payload', () => ({ getPayloadClient: vi.fn() }))

import {
  detectShort,
  loadFeed,
  looksLikeShort,
  mergeVideos,
  parseFeed,
  selectVideos,
  type CheckedFeedVideo,
  type ZaviyaTvVideo,
} from '../../src/lib/zaviya-tv'

const entry = (id: string, title: string, published: string, link = `https://www.youtube.com/watch?v=${id}`) => `
  <entry>
    <id>yt:video:${id}</id>
    <yt:videoId>${id}</yt:videoId>
    <title>${title}</title>
    <link rel="alternate" href="${link}"/>
    <published>${published}</published>
  </entry>`
const FEED = `<?xml version="1.0"?><feed xmlns:yt="x"><title>Zaviya TV</title>
  ${entry('aaaaaaaaaaa', 'Saudi &amp; the Desert &#39;Kingdom&#39;', '2026-12-10T10:00:00+00:00')}
  ${entry('bbbbbbbbbbb', 'Quick one #shorts', '2026-12-09T10:00:00+00:00')}
  ${entry('ccccccccccc', 'Via shorts link', '2026-12-08T10:00:00+00:00', 'https://www.youtube.com/shorts/ccccccccccc')}
  ${entry('NnImqnBo5gc', 'A real Short', '2026-12-07T10:00:00+00:00')}
  <entry><title>broken, no id</title></entry>
</feed>`

describe('parseFeed', () => {
  it('reads id, decoded title, published and link, and skips broken entries', () => {
    const v = parseFeed(FEED)
    expect(v.map((x) => x.videoId)).toEqual(['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc', 'NnImqnBo5gc'])
    expect(v[0]).toMatchObject({ title: "Saudi & the Desert 'Kingdom'", published: '2026-12-10T10:00:00+00:00' })
  })
  it('returns [] for garbage', () => {
    expect(parseFeed('not xml')).toEqual([])
  })
})

describe('Short detection', () => {
  it('pre-filters on /shorts/ links and #shorts titles', () => {
    expect(looksLikeShort({ title: 'x #Shorts', link: 'https://www.youtube.com/watch?v=a' })).toBe(true)
    expect(looksLikeShort({ title: 'x', link: 'https://www.youtube.com/shorts/a' })).toBe(true)
    expect(looksLikeShort({ title: 'Long film', link: 'https://www.youtube.com/watch?v=a' })).toBe(false)
  })
  it('200 on /shorts/<id> is a Short, a redirect is a long video, an error is a long video', async () => {
    const f200 = vi.fn(async () => new Response('', { status: 200 })) as unknown as typeof fetch
    const f303 = vi.fn(async () => new Response('', { status: 303 })) as unknown as typeof fetch
    const fErr = vi.fn(async () => {
      throw new Error('network')
    }) as unknown as typeof fetch
    expect(await detectShort('NnImqnBo5gc', f200)).toBe(true)
    expect(await detectShort('aaaaaaaaaaa', f303)).toBe(false)
    expect(await detectShort('aaaaaaaaaaa', fErr)).toBe(false)
    expect(f200).toHaveBeenCalledWith('https://www.youtube.com/shorts/NnImqnBo5gc', expect.objectContaining({ redirect: 'manual' }))
  })
  it('loadFeed flags Shorts via the mocked check, skips the check for #shorts titles, and fails soft', async () => {
    const calls: string[] = []
    const fetchMock = (async (url: string) => {
      calls.push(url)
      if (url.includes('videos.xml')) return new Response(FEED, { status: 200 })
      return new Response('', { status: url.endsWith('/NnImqnBo5gc') ? 200 : 303 })
    }) as unknown as typeof fetch
    const list = await loadFeed(fetchMock)
    expect(Object.fromEntries(list.map((v) => [v.videoId, v.autoShort]))).toEqual({
      aaaaaaaaaaa: false,
      bbbbbbbbbbb: true,
      ccccccccccc: true,
      NnImqnBo5gc: true,
    })
    expect(calls.some((c) => c.endsWith('/bbbbbbbbbbb'))).toBe(false)
    const down = (async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch
    expect(await loadFeed(down)).toEqual([])
    expect(await loadFeed((async () => new Response('', { status: 500 })) as unknown as typeof fetch)).toEqual([])
  })
})

const feed = (id: string, published: string, autoShort = false): CheckedFeedVideo => ({
  videoId: id,
  title: `Title ${id}`,
  published,
  link: '',
  autoShort,
})

describe('mergeVideos', () => {
  const base = [feed('v1', '2026-12-01'), feed('v2', '2026-12-05'), feed('v3', '2026-12-03'), feed('v4', '2026-12-04', true)]
  it('shows newest first with no rows, hiding auto-detected Shorts', () => {
    expect(mergeVideos(base, []).map((v) => v.videoId)).toEqual(['v2', 'v3', 'v1'])
  })
  it('hides inactive and isShort rows', () => {
    const out = mergeVideos(base, [
      { videoId: 'v1', active: false },
      { videoId: 'v2', isShort: true },
    ])
    expect(out.map((v) => v.videoId)).toEqual(['v3'])
  })
  it('notShort overrides the automatic Short check; isShort still wins', () => {
    expect(mergeVideos(base, [{ videoId: 'v4', notShort: true }]).map((v) => v.videoId)).toContain('v4')
    expect(mergeVideos(base, [{ videoId: 'v4', notShort: true, isShort: true }]).map((v) => v.videoId)).not.toContain('v4')
  })
  it('ranks pinned first and takes tags and title from the row', () => {
    const out = mergeVideos(base, [{ videoId: 'v1', pinned: true, tags: 'Saudi, middle-east', title: ' Custom ' }])
    expect(out[0]).toMatchObject({ videoId: 'v1', pinned: true, title: 'Custom', tags: ['saudi', 'middle-east'] })
  })
  it('never shows a video that is only in the collection', () => {
    expect(mergeVideos(base, [{ videoId: 'ghost', active: true, pinned: true }]).map((v) => v.videoId)).not.toContain('ghost')
  })
})

describe('selectVideos', () => {
  const vid = (id: string, tags: string[], pinned = false): ZaviyaTvVideo => ({ videoId: id, title: id, published: '', pinned, tags })
  const vids = [vid('saudi', ['saudi']), vid('pak', ['pakistan', 'history']), vid('other', []), vid('pin', [], true)]
  const now = new Date('2026-12-15T10:00:00Z')

  it('prefers the video whose tag matches the page hints', () => {
    const out = selectVideos(vids, { path: '/news/a', hints: ['Saudi Arabia lifts visa fee'], count: 1, now })
    expect(out.map((v) => v.videoId)).toEqual(['saudi'])
  })
  it('is stable for the same path and hour, and changes shape per path', () => {
    const a = selectVideos(vids, { path: '/p1', count: 2, now })
    const b = selectVideos(vids, { path: '/p1', count: 2, now: new Date('2026-12-15T10:59:00Z') })
    expect(a).toEqual(b)
    expect(new Set(a.map((v) => v.videoId)).size).toBe(2)
  })
  it('returns what exists when there are fewer videos than asked, and [] for none', () => {
    expect(selectVideos(vids.slice(0, 1), { path: '/', count: 2, now })).toHaveLength(1)
    expect(selectVideos([], { path: '/', count: 2, now })).toEqual([])
  })
})
