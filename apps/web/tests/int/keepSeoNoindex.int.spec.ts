import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { beforeAll, describe, expect, it } from 'vitest'

// 15 Dec 2026: an editor PATCH that edits other seo fields must not reset seo.noindex (article 5825).
let payload: Payload
let categoryId: number

async function makeArticle(noindex: boolean, status: 'draft' | 'published' = 'draft') {
  return payload.create({
    collection: 'articles',
    locale: 'en',
    draft: status === 'draft',
    overrideAccess: true,
    data: {
      category: categoryId,
      priority: 'normal',
      workflow: status === 'published' ? 'published' : 'in_review',
      title: 'Keep noindex',
      slug: `keep-noindex-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      dek: 'd',
      seo: { metaDescription: 'm', noindex },
      _status: status,
    } as never,
  })
}
const flag = async (id: number | string, draft: boolean) =>
  (await payload.findByID({ collection: 'articles', id, draft, locale: 'en', depth: 0, overrideAccess: true })).seo?.noindex

describe('seo.noindex survives edits that do not mention it', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const found = await payload.find({ collection: 'categories', where: { slug: { equals: 'pakistan' } }, limit: 1, overrideAccess: true })
    categoryId = (found.docs[0] ?? (await payload.create({ collection: 'categories', data: { slug: 'pakistan', name: 'Pakistan', color: '#006600' } as never, overrideAccess: true }))).id as number
  })

  it('a draft keeps true when only metaDescription is edited, and explicit false still changes it', async () => {
    const a = await makeArticle(true)
    await payload.update({ collection: 'articles', id: a.id, locale: 'en', draft: true, overrideAccess: true, data: { seo: { metaDescription: 'x' } } as never })
    expect(await flag(a.id, true)).toBe(true)
    await payload.update({ collection: 'articles', id: a.id, locale: 'en', draft: true, overrideAccess: true, data: { seo: { metaDescription: 'y', noindex: false } } as never })
    expect(await flag(a.id, true)).toBe(false)
    await payload.update({ collection: 'articles', id: a.id, locale: 'en', draft: true, overrideAccess: true, data: { seo: { noindex: true } } as never })
    expect(await flag(a.id, true)).toBe(true)
  })

  it('a published story keeps true through a metaDescription edit, as a publish save and as a draft save', async () => {
    const a = await makeArticle(true, 'published')
    await payload.update({ collection: 'articles', id: a.id, locale: 'en', draft: false, overrideAccess: true, data: { seo: { metaDescription: 'x' } } as never })
    expect(await flag(a.id, false)).toBe(true)
    await payload.update({ collection: 'articles', id: a.id, locale: 'en', draft: true, overrideAccess: true, data: { seo: { metaDescription: 'z' } } as never })
    expect(await flag(a.id, true)).toBe(true)
    expect(await flag(a.id, false)).toBe(true)
  })

  it('an explicit null (a REST client clearing the box by mistake) keeps the saved value', async () => {
    const a = await makeArticle(true)
    await payload.update({ collection: 'articles', id: a.id, locale: 'en', draft: true, overrideAccess: true, data: { seo: { metaDescription: 'x', noindex: null } } as never })
    expect(await flag(a.id, true)).toBe(true)
  })

  it('an update with no seo at all keeps true', async () => {
    const a = await makeArticle(true)
    await payload.update({ collection: 'articles', id: a.id, locale: 'en', draft: true, overrideAccess: true, data: { priority: 'high' } as never })
    expect(await flag(a.id, true)).toBe(true)
  })

  it('create still defaults to indexable false when nothing is said', async () => {
    const a = await payload.create({
      collection: 'articles', locale: 'en', draft: true, overrideAccess: true,
      data: { category: categoryId, priority: 'normal', workflow: 'in_review', title: 't', slug: `d-${Date.now()}`, dek: 'd', _status: 'draft' } as never,
    })
    expect(await flag(a.id, true)).toBe(false)
  })
})
