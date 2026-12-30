import { beforeEach, describe, expect, it, vi } from 'vitest'
import { revalidateArticleHook } from '../../src/hooks/revalidate'

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath, revalidateTag: vi.fn() }))

const findByID = vi.fn(async ({ id }: { id: number }) => ({ slug: id === 3 ? 'business' : 'pakistan' }))
const run = (doc: object, previousDoc: object = {}) => revalidateArticleHook({ doc, previousDoc, req: { payload: { findByID } } } as never)
const paths = () => revalidatePath.mock.calls.map((c) => c[0]).sort()

describe('a saved story refreshes its own page', () => {
  beforeEach(() => vi.clearAllMocks())
  it('refreshes both languages when the category is populated', async () => {
    await run({ id: 1, slug: 'a', _status: 'published', category: { id: 3, slug: 'business' } }, { slug: 'a', _status: 'published', category: 3 })
    expect(paths()).toEqual(['/en/business/a', '/ur/business/a'])
    expect(findByID).not.toHaveBeenCalled()
  })
  it('looks the category up when only its id is there', async () => {
    await run({ id: 1, slug: 'a', _status: 'published', category: 1 })
    expect(paths()).toEqual(['/en/pakistan/a', '/ur/pakistan/a'])
  })
  it('refreshes the old address after a move or a slug change', async () => {
    await run({ id: 1, slug: 'b', _status: 'published', category: 3 }, { slug: 'a', _status: 'published', category: 1 })
    for (const p of ['/en/business/b', '/en/pakistan/a']) expect(paths()).toContain(p)
  })
  it('leaves drafts alone but refreshes a story taken down', async () => {
    await run({ id: 1, slug: 'a', _status: 'draft', category: 1 }, { slug: 'a', _status: 'draft', category: 1 })
    expect(paths()).toEqual([])
    await run({ id: 1, slug: 'a', _status: 'draft', category: 1 }, { slug: 'a', _status: 'published', category: 1 })
    expect(paths()).toEqual(['/en/pakistan/a', '/ur/pakistan/a'])
  })
})
