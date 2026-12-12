import { describe, it, expect, vi } from 'vitest'
vi.mock('./hero-photo.js', async (orig) => ({ ...(await orig<typeof import('./hero-photo.js')>()), ensureHeroMedia: vi.fn(async () => ({ id: 'h1', kind: 'card' })) }))
import { processPublishJob, maxPublishPerDay } from './publish.js'

const body = Array.from({ length: 120 }, (_, i) => `word${i}`).join(' ')
const write = {
  en: {
    title: 'T', titleOptions: [], slug: 's', dek: 'd', keyPoints: ['k'], bodyMarkdown: body, whatItMeans: 'It matters.', tags: [], faqs: [],
    socialCopy: { facebook: '', instagram: '', x: '' },
  },
  promptVersions: { en: 'v1' },
}

function setup(publishedToday: number) {
  const payload = {
    getCluster: vi.fn(async () => ({ items: [], triage: { category: 'pakistan' } })),
    getSettings: vi.fn(async () => ({ articlesPublishedToday: publishedToday, minIntervalMin: 10, dailyCaps: { articles: 100 } })),
    postArticle: vi.fn(async () => ({ id: '1' })),
    patchCluster: vi.fn(async () => ({})),
    request: vi.fn(async () => ({ docs: [] })),
  }
  const deps = { payload: payload as never, socialQueue: { add: vi.fn() } as never }
  return { payload, deps }
}

describe('NEWS_MAX_PUBLISH_PER_DAY', () => {
  it('parses the env var, 0 or junk means no cap', () => {
    expect(maxPublishPerDay({ NEWS_MAX_PUBLISH_PER_DAY: '5' })).toBe(5)
    expect(maxPublishPerDay({ NEWS_MAX_PUBLISH_PER_DAY: '0' })).toBe(0)
    expect(maxPublishPerDay({ NEWS_MAX_PUBLISH_PER_DAY: '' })).toBe(0)
    expect(maxPublishPerDay({})).toBe(0)
  })

  it('publishes while under the cap', async () => {
    const { payload, deps } = setup(4)
    const out = await processPublishJob({ clusterId: '1', write: write as never, qaScore: 1, priority: 'normal' }, { ...deps, maxPerDay: 5 })
    expect(out).toEqual({ articleId: '1' })
    expect(payload.postArticle).toHaveBeenCalledTimes(1)
  })

  it('stops a new story at the cap and rejects its cluster with the reason', async () => {
    const { payload, deps } = setup(5)
    const out = await processPublishJob({ clusterId: '1', write: write as never, qaScore: 1, priority: 'normal' }, { ...deps, maxPerDay: 5 })
    expect(out).toBeNull()
    expect(payload.postArticle).not.toHaveBeenCalled()
    expect(payload.patchCluster).toHaveBeenCalledWith('1', expect.objectContaining({ status: 'rejected' }))
  })

  it('breaking news counts too', async () => {
    const { payload, deps } = setup(5)
    const out = await processPublishJob({ clusterId: '1', write: write as never, qaScore: 1, priority: 'breaking' }, { ...deps, maxPerDay: 5 })
    expect(out).toBeNull()
    expect(payload.postArticle).not.toHaveBeenCalled()
  })

  it('an approved draft stays a draft at the cap (cluster untouched)', async () => {
    const { payload, deps } = setup(5)
    const out = await processPublishJob({ clusterId: '1', articleId: '9', write: write as never, qaScore: 1, priority: 'normal' }, { ...deps, maxPerDay: 5 })
    expect(out).toBeNull()
    expect(payload.postArticle).not.toHaveBeenCalled()
    expect(payload.patchCluster).not.toHaveBeenCalled()
  })

  it('0 keeps the old behaviour (no cap)', async () => {
    const { payload, deps } = setup(500)
    const out = await processPublishJob({ clusterId: '1', write: write as never, qaScore: 1, priority: 'normal' }, { ...deps, maxPerDay: 0 })
    expect(out).toEqual({ articleId: '1' })
    expect(payload.postArticle).toHaveBeenCalledTimes(1)
  })
})
