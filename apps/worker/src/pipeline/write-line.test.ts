import { describe, expect, it, vi } from 'vitest'
import { pruneWriteLine, publishedMeanwhile, surplusJobs, WRITE_LINE_MAX_AGE_MS } from './write-line.js'
import { processWriteJob } from './write.js'
import { processPublishJob } from './publish.js'

const NOW = Date.parse('2026-12-23T16:00:00Z')
const H = 3_600_000
const job = (id: string, cluster: string | number, hoursAgo: number, o: { name?: string; priority?: number; locked?: boolean } = {}) => ({
  id,
  name: o.name ?? 'write',
  timestamp: NOW - hoursAgo * H,
  data: { clusterId: cluster },
  opts: { priority: o.priority ?? 3 },
  remove: vi.fn(async () => {
    if (o.locked) throw new Error('job is locked')
  }),
})
const ids = (l: { id: string }[]) => l.map((j) => j.id)

describe('surplusJobs', () => {
  it('drops jobs older than the source age limit and keeps the ones inside it', () => {
    expect(WRITE_LINE_MAX_AGE_MS).toBe(18 * H)
    const r = surplusJobs([job('a', 1, 18.1), job('b', 2, 17.9), job('c', 3, 60)] as never[], NOW) as never as { old: { id: string }[]; twins: { id: string }[] }
    expect(ids(r.old)).toEqual(['a', 'c'])
    expect(r.twins).toEqual([])
  })
  it('keeps one job per story: a retry, else the higher priority, else the older', () => {
    const r = surplusJobs([job('a', 1, 5), job('b', '1', 1, { name: 'write-retry' }), job('c', 2, 5), job('d', 2, 1, { priority: 1 }), job('e', 3, 1), job('f', 3, 5)] as never[], NOW) as never as { twins: { id: string }[] }
    expect(ids(r.twins).sort()).toEqual(['a', 'c', 'e'])
  })
  it('does not lose the fresh job when the better twin is too old', () => {
    const r = surplusJobs([job('a', 1, 30, { priority: 1 }), job('b', 1, 1)] as never[], NOW) as never as { old: { id: string }[]; twins: unknown[] }
    expect(ids(r.old)).toEqual(['a'])
    expect(r.twins).toEqual([])
  })
})

it('pruneWriteLine reads the whole line and leaves a locked job alone', async () => {
  const jobs = [job('a', 1, 30), job('b', 2, 30, { locked: true }), job('c', 3, 1), job('d', 3, 2)]
  const getJobs = vi.fn(async () => jobs)
  expect(await pruneWriteLine({ getJobs } as never, NOW)).toEqual({ old: 1, twins: 1, left: 2 })
  expect(getJobs).toHaveBeenCalledWith(['waiting', 'prioritized', 'delayed'], 0, -1)
  expect(jobs[3]!.remove).not.toHaveBeenCalled()
})

const petrol = (publishedAt: string, published = true) => ({ id: '6173', title: 'Petrol price up by Re1 per litre as diesel holds at Rs313', publishedAt, published })
const second = 'Petrol price up Re1 per litre, diesel rate remains unchanged - Investify'

describe('publishedMeanwhile', () => {
  const ask = (a: object, since = NOW - 5 * H, title = second) => publishedMeanwhile([title], since, { recentArticles: async () => [a] } as never, NOW)
  it('finds the petrol twin of 23 Dec', async () => {
    expect((await ask(petrol(new Date(NOW - 2 * H).toISOString())))?.id).toBe('6173')
  })
  it('ignores articles triage already judged, drafts and other news', async () => {
    expect(await ask(petrol(new Date(NOW - 6 * H).toISOString()))).toBeNull()
    expect(await ask(petrol(new Date(NOW - 2 * H).toISOString(), false))).toBeNull()
    expect(await ask(petrol(new Date(NOW - 2 * H).toISOString()), undefined, 'HEC extends Hungary scholarship 2027 deadline to February 1')).toBeNull()
  })
  it('does not stop the pipeline when the site does not answer', async () => {
    expect(await publishedMeanwhile([second], 0, { recentArticles: async () => Promise.reject(new Error('down')) } as never, NOW)).toBeNull()
  })
})

describe('processWriteJob', () => {
  const run = async (c: object, articles: object[] = []) => {
    const patchCluster = vi.fn(async () => ({}))
    const chat = vi.fn()
    const items = [{ id: 'a', title: second, url: 'https://x.pk/a', summary: 'short', publishedAt: new Date(Date.now() - H).toISOString() }]
    const r = await processWriteJob(
      { clusterId: '1', queuedAt: Date.now() - 5 * H },
      { router: { chat } as never, payload: { getCluster: async () => ({ id: '1', headline: second, items, triage: {}, status: 'writing', ...c }), patchCluster, recentArticles: async () => articles } as never, env: { MIN_SOURCE_CHARS: 500 } as never },
    )
    expect(r).toBeNull()
    expect(chat).not.toHaveBeenCalled()
    return patchCluster.mock.calls as unknown as [string, { status: string; triage?: { deferReason?: string } }][]
  }
  it('does nothing for a story that is already live', async () => {
    expect(await run({ article: '6178', status: 'published' })).toEqual([])
  })
  it('closes a story another outlet gave us first', async () => {
    const calls = await run({}, [petrol(new Date(Date.now() - 2 * H).toISOString())])
    expect(calls[0]![1]).toMatchObject({ status: 'rejected', triage: { deferReason: expect.stringContaining('6173') } })
  })
})

describe('processPublishJob', () => {
  const body = Array.from({ length: 120 }, (_, i) => `word${i}`).join(' ')
  const run = async (o: { cluster?: object; twinCheckedAt?: number; articleId?: string }) => {
    const postArticle = vi.fn(async () => {
      throw new Error('reached the publish call')
    })
    await processPublishJob(
      { clusterId: '1', write: { en: { title: 'Petrol rises to Rs302 per litre from Dec 23, diesel unchanged', titleOptions: [], tags: [], keyPoints: [], bodyMarkdown: body, whatItMeans: 'x' }, promptVersions: {}, twinCheckedAt: o.twinCheckedAt } as never, qaScore: 1, priority: 'normal', heroMediaId: '5', articleId: o.articleId },
      {
        payload: { getCluster: async () => ({ headline: second, items: [], triage: {}, status: 'writing', ...o.cluster }), postArticle, patchCluster: async () => ({}), getSettings: async () => ({}), recentArticles: async () => [petrol(new Date(Date.now() - H).toISOString())] } as never,
        socialQueue: { add: vi.fn() } as never,
      },
    )
    return postArticle.mock.calls.length
  }
  it('stops a twin published after the writer looked, and a second copy of a live story', async () => {
    expect(await run({ twinCheckedAt: Date.now() - 2 * H })).toBe(0)
    expect(await run({ cluster: { status: 'published', article: '6178' } })).toBe(0)
  })
  it('lets everything else through', async () => {
    expect(await run({ twinCheckedAt: Date.now() - H / 2 })).toBe(1)
    expect(await run({})).toBe(1)
    expect(await run({ twinCheckedAt: Date.now() - 2 * H, articleId: '9' })).toBe(1)
  })
})
