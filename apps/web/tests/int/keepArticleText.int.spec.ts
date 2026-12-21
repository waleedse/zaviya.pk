import { describe, expect, it, vi } from 'vitest'
import { keepArticleText, restoreLostText } from '../../src/hooks/articles'

const run = (data: Record<string, unknown>, originalDoc: Record<string, unknown> | undefined, operation = 'update') =>
  keepArticleText({ data, originalDoc, operation } as never) as Record<string, unknown>

const saved = { dek: 'Dek', body: { root: { children: [1] } }, whatItMeans: { root: {} }, keyPoints: [{ point: 'a' }], faqs: [{ q: 1 }] }

describe('keepArticleText', () => {
  it('keeps the text when a partial edit leaves it out', () => {
    const out = run({ title: 'New', priority: 'high' }, saved)
    expect(out.body).toBe(saved.body)
    expect(out.dek).toBe('Dek')
    expect(out.keyPoints).toBe(saved.keyPoints)
  })
  it('keeps the text when an edit sends it null or empty', () => {
    const out = run({ body: null, dek: '', keyPoints: [] }, saved)
    expect(out.body).toBe(saved.body)
    expect(out.dek).toBe('Dek')
    expect(out.keyPoints).toBe(saved.keyPoints)
  })
  it('keeps the body when an edit sends an empty Lexical document', () => {
    const out = run({ body: { root: { children: [] } } }, saved)
    expect(out.body).toBe(saved.body)
  })
  it('lets an edit replace the text', () => {
    expect(run({ dek: 'Better' }, saved).dek).toBe('Better')
  })
  it('does nothing on create', () => {
    expect('body' in run({ title: 'x' }, undefined, 'create')).toBe(false)
  })
  it('does not invent fields the saved article lacks', () => {
    expect('body' in run({ title: 'x' }, { dek: 'd' })).toBe(false)
  })
})

describe('restoreLostText (originalDoc came without the text)', () => {
  const versions = [{ version: { title: 'New', body: null } }, { version: { ...saved, title: 'Old' } }]
  const go = async (data: Record<string, unknown>, docs: unknown[] = versions, operation = 'update') => {
    const findVersions = vi.fn(async (_: Record<string, unknown>) => ({ docs }))
    const req = { locale: 'en', query: {}, payload: { findVersions, logger: { warn: vi.fn() } } }
    const out = (await restoreLostText({ data, originalDoc: { id: 6116 }, operation, req } as never)) as Record<string, unknown>
    return { out, findVersions }
  }
  it('takes the text of the newest version that has one and keeps the edit', async () => {
    const { out } = await go({ title: 'New' })
    expect(out).toMatchObject({ title: 'New', dek: 'Dek', body: saved.body, keyPoints: saved.keyPoints })
  })
  it('does not overwrite a field the edit sent', async () => {
    expect((await go({ title: 'New', dek: 'Better' })).out.dek).toBe('Better')
  })
  it('does not look when the text is there, or on create', async () => {
    expect((await go({ body: saved.body })).findVersions).not.toHaveBeenCalled()
    expect((await go({}, versions, 'create')).findVersions).not.toHaveBeenCalled()
  })
  it('leaves a story that never had a text, and never borrows the other language', async () => {
    const { out, findVersions } = await go({ title: 'x' }, [{ version: { body: null } }])
    expect('body' in out).toBe(false)
    expect(findVersions.mock.calls[0]![0].fallbackLocale).toBe(false)
  })
})
