import { describe, it, expect, vi } from 'vitest'
vi.mock('./hero-photo.js', async (orig) => ({ ...(await orig<typeof import('./hero-photo.js')>()), ensureHeroMedia: vi.fn(async () => ({ id: 'h1', kind: 'card' })) }))
import { editorIndex, indexablePublishedToday, pakistanDayStartIso, resolveIndexable, MAX_INDEXABLE_PER_DAY } from './index-optin.js'
import { decidePitch } from './pitch.js'
import { processPublishJob } from './publish.js'

describe('Pakistan day', () => {
  it('starts at 19:00 UTC of the previous day (UTC+5)', () => {
    expect(pakistanDayStartIso(Date.parse('2026-12-15T10:00:00Z'))).toBe('2026-12-14T19:00:00.000Z')
    expect(pakistanDayStartIso(Date.parse('2026-12-15T19:30:00Z'))).toBe('2026-12-15T19:00:00.000Z')
  })
})

describe('editorIndex', () => {
  it('is true only for an explicit opt-in', () => {
    expect(editorIndex({ editorIndex: true })).toBe(true)
    expect(editorIndex({ editorApproved: true })).toBe(false)
    expect(editorIndex(undefined)).toBe(false)
  })
})

describe('resolveIndexable', () => {
  const pay = (totalDocs: number) => ({ request: vi.fn(async () => ({ totalDocs })) }) as never
  it('sends nothing when the editor did not opt in (and does not count)', async () => {
    const p = pay(0)
    expect(await resolveIndexable(false, p, {})).toBeUndefined()
    expect((p as unknown as { request: ReturnType<typeof vi.fn> }).request).not.toHaveBeenCalled()
  })
  it('opts in under the cap', async () => {
    expect(await resolveIndexable(true, pay(MAX_INDEXABLE_PER_DAY - 1), {})).toBe(true)
  })
  it('forwards false at the cap', async () => {
    expect(await resolveIndexable(true, pay(MAX_INDEXABLE_PER_DAY), {})).toBe(false)
  })
  it('fails closed when the count cannot be read', async () => {
    expect(await resolveIndexable(true, { request: vi.fn(async () => { throw new Error('down') }) } as never, {})).toBe(false)
  })
  it('counts articles published today with noindex not true', async () => {
    const request = vi.fn(async () => ({ totalDocs: 2 }))
    expect(await indexablePublishedToday({ request } as never, Date.parse('2026-12-15T10:00:00Z'))).toBe(2)
    const url = String((request.mock.calls[0] as unknown[])[1])
    expect(url).toContain('where[seo.noindex][not_equals]=true')
    expect(url).toContain('2026-12-14T19%3A00%3A00.000Z')
  })
})

describe('decidePitch with index', () => {
  const run = async (index?: boolean) => {
    const payload = {
      getCluster: vi.fn(async () => ({ status: 'triaged', triage: { codeOutcome: 'pitch' }, items: [] })),
      patchCluster: vi.fn(async () => ({})),
    }
    await decidePitch('5', 'write', { payload: payload as never, writeQueue: { add: vi.fn() } as never, redis: { set: vi.fn() } as never }, 'note', index)
    return (payload.patchCluster.mock.calls[0] as unknown as [string, { triage: Record<string, unknown> }])[1].triage
  }
  it('stores editorIndex only when asked', async () => {
    expect((await run(true)).editorIndex).toBe(true)
    expect('editorIndex' in (await run())).toBe(false)
  })
})

describe('publish forwards the opt-in as indexable', () => {
  const body = Array.from({ length: 120 }, (_, i) => `word${i}`).join(' ')
  const write = {
    en: { title: 'T', titleOptions: [], slug: 's', dek: 'd', keyPoints: ['k'], bodyMarkdown: body, whatItMeans: 'It matters.', tags: [], faqs: [], socialCopy: { facebook: '', instagram: '', x: '' } },
    promptVersions: { en: 'v1' },
  }
  async function publish(clusterTriage: Record<string, unknown>, todayCount: number) {
    const payload = {
      getCluster: vi.fn(async () => ({ items: [], triage: { category: 'pakistan', ...clusterTriage } })),
      getSettings: vi.fn(async () => ({ articlesPublishedToday: 0, minIntervalMin: 10, dailyCaps: { articles: 100 } })),
      postArticle: vi.fn(async () => ({ id: '1' })),
      patchCluster: vi.fn(async () => ({})),
      request: vi.fn(async () => ({ docs: [], totalDocs: todayCount })),
    }
    await processPublishJob({ clusterId: '1', write: write as never, qaScore: 1, priority: 'normal' }, { payload: payload as never, socialQueue: { add: vi.fn() } as never })
    return (payload.postArticle.mock.calls[0] as unknown as [Record<string, unknown>])[0]
  }
  it('sends indexable:true for an opted-in story under the cap', async () => {
    expect((await publish({ editorIndex: true }, 1)).indexable).toBe(true)
  })
  it('sends indexable:false over the cap', async () => {
    expect((await publish({ editorIndex: true }, MAX_INDEXABLE_PER_DAY)).indexable).toBe(false)
  })
  it('opts a service story in without the editor, and says so', async () => {
    const title = write.en.title, text = write.en.bodyMarkdown
    write.en.title = 'PTA SIM verification deadline is December 31, 2026'
    write.en.bodyMarkdown = Array.from({ length: 320 }, (_, i) => `word${i}`).join(' ')
    const sent = await publish({}, 1), full = await publish({}, MAX_INDEXABLE_PER_DAY)
    write.en.title = title
    write.en.bodyMarkdown = text
    expect([sent.indexable, sent.service]).toEqual([true, true])
    expect([full.indexable, 'service' in full]).toEqual([false, false])
  })
  it('sends no indexable key when the editor did not opt in', async () => {
    expect('indexable' in (await publish({}, 0))).toBe(false)
  })
})
