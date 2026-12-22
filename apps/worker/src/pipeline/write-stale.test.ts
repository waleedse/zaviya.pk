import { describe, expect, it, vi } from 'vitest'
import { processWriteJob } from './write.js'

const H = 3_600_000
const cluster = (hoursAgo: number, extra: object = {}) => ({
  id: '1',
  headline: 'HEC scholarships open',
  items: [{ id: 'a', title: 'HEC scholarships open', url: 'https://x.pk/a', summary: 'short', publishedAt: new Date(Date.now() - hoursAgo * H).toISOString() }],
  triage: {},
  ...extra,
})
const run = async (c: object) => {
  const patchCluster = vi.fn(async (_id: string, _body: { status?: string; triage?: Record<string, unknown> }) => ({ ok: true }))
  const chat = vi.fn()
  await processWriteJob({ clusterId: '1' }, { router: { chat } as never, payload: { getCluster: vi.fn(async () => c), patchCluster } as never, env: { MIN_SOURCE_CHARS: 500 } as never })
  expect(chat).not.toHaveBeenCalled()
  return patchCluster.mock.calls[0]?.[1]
}

describe('processWriteJob: a story that waited past the freshness limit costs no model call', () => {
  it('closes a 30 h old story with the reason', async () => {
    expect(await run(cluster(30))).toMatchObject({ status: 'rejected', triage: { deferReason: expect.stringMatching(/^stale sources/) } })
  })
  it('does not close a fresh one, an approved one inside the grace, an update, or one that already has an article', async () => {
    const approved = { editorApproved: true, editorApprovedAt: new Date(Date.now() - 6 * H).toISOString() }
    for (const c of [cluster(2), cluster(20, { triage: approved }), cluster(30, { triage: { isUpdateOfExisting: true } }), cluster(30, { article: '9' })]) {
      // these fall through to the next check (too little source text): back to triaged, not rejected
      expect((await run(c))?.status).toBe('triaged')
    }
  })
})
