import { describe, expect, it, vi } from 'vitest'
import { seoSaveData } from '@/lib/index-policy'

vi.mock('@payloadcms/richtext-lexical', () => ({
  convertMarkdownToLexical: () => ({ root: { children: [1] } }),
  editorConfigFactory: { default: async () => ({}) },
}))
vi.mock('../../src/endpoints/pipeline/helpers', () => ({
  articlePublicUrls: async () => ({}),
  badRequest: (m: string) => Response.json({ error: m }, { status: 400 }),
  json: (d: unknown, s = 200) => Response.json(d, { status: s }),
}))

const locale = { title: 't', slug: 's', dek: 'd', bodyMarkdown: 'word '.repeat(500), whatItMeans: 'x', metaDescription: 'meta', tags: [] as string[] }
const body = (extra: Record<string, unknown>) => ({
  articleId: '7',
  category: 'pakistan',
  priority: 'normal',
  status: 'published',
  sources: [{ name: 'A', url: 'u', tier: 1 }, { name: 'B', url: 'u2', tier: 1 }],
  ai: { model: 'm', promptVersion: 'p', generatedAt: new Date().toISOString() },
  locales: { en: locale },
  ...extra,
})

async function run(extra: Record<string, unknown>) {
  const { handlePipelineArticles } = await import('../../src/endpoints/pipeline/articles')
  const updates: { data: Record<string, unknown> }[] = []
  const payload = {
    find: async () => ({ docs: [{ id: 3 }] }),
    create: async () => ({ id: 1 }),
    update: async (a: { data: Record<string, unknown> }) => {
      updates.push(a)
      return {}
    },
    logger: { warn: () => {} },
  }
  const res = await handlePipelineArticles({ json: async () => body(extra), payload } as never)
  expect(res.status).toBe(200)
  return updates
}

describe('article save never touches seo.noindex unless it decided', () => {
  it('an update with text and no indexable omits the noindex key (the saved flag stays)', async () => {
    const updates = await run({})
    const seo = updates[0]!.data.seo as Record<string, unknown>
    expect(seo.metaDescription).toBe('meta')
    expect('noindex' in seo).toBe(false)
  })
  it('an explicit indexable:true that passes the thin checks writes noindex:false', async () => {
    const seo = (await run({ indexable: true }))[0]!.data.seo as Record<string, unknown>
    expect(seo.noindex).toBe(false)
  })
  it('indexable:false writes noindex:true', async () => {
    const seo = (await run({ indexable: false }))[0]!.data.seo as Record<string, unknown>
    expect(seo.noindex).toBe(true)
  })
})

describe('seoSaveData', () => {
  it('omits undefined keys', () => {
    expect(seoSaveData(undefined, undefined)).toEqual({})
    expect('noindex' in seoSaveData('m', undefined)).toBe(false)
    expect(seoSaveData('m', true)).toEqual({ metaDescription: 'm', noindex: true })
  })
})
