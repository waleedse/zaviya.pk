import { describe, expect, it } from 'vitest'
import { countWords, pipelineNoindex, storyNoindex } from '@/lib/index-policy'

describe('story index policy (5 Nov: quality over volume)', () => {
  const strong = { category: 'pakistan', priority: 'normal', sourceCount: 2, words: 450 }

  it('indexes jobs and cricket stories always', () => {
    expect(storyNoindex({ category: 'education-jobs', priority: 'normal', sourceCount: 1, words: 120 })).toBe(false)
    expect(storyNoindex({ category: 'cricket', priority: 'normal', sourceCount: 1, words: 120 })).toBe(false)
  })

  it('indexes high and breaking stories on any desk', () => {
    expect(storyNoindex({ category: 'world', priority: 'high', sourceCount: 1, words: 200 })).toBe(false)
    expect(storyNoindex({ category: 'ai', priority: 'breaking', sourceCount: 1, words: 200 })).toBe(false)
  })

  it('indexes a Pakistan or business story with two sources and depth', () => {
    expect(storyNoindex(strong)).toBe(false)
    expect(storyNoindex({ ...strong, category: 'business' })).toBe(false)
  })

  it('noindexes a single-source or short Pakistan rewrite', () => {
    expect(storyNoindex({ ...strong, sourceCount: 1 })).toBe(true)
    expect(storyNoindex({ ...strong, words: 300 })).toBe(true)
  })

  it('noindexes normal world, ai and tech rewrites', () => {
    for (const category of ['world', 'ai', 'tech-telecom', 'sports', 'trending']) {
      expect(storyNoindex({ ...strong, category, sourceCount: 5, words: 900 })).toBe(true)
    }
  })

  it('counts words in markdown', () => {
    expect(countWords('  one two\n\nthree ')).toBe(3)
    expect(countWords('')).toBe(0)
  })
})

describe('pipelineNoindex (SEO reset 12 Dec 2026)', () => {
  const strong = { category: 'pakistan', priority: 'normal', sourceCount: 3, words: 600 }
  it('is noindex by default, even for a strong story', () => {
    expect(pipelineNoindex(strong, undefined, false)).toBe(true)
    expect(pipelineNoindex(strong, false, false)).toBe(true)
    expect(pipelineNoindex({ category: 'cricket', priority: 'breaking', sourceCount: 5, words: 900 }, undefined, false)).toBe(true)
  })
  it('opt-in still has to pass the thin checks', () => {
    expect(pipelineNoindex(strong, true, false)).toBe(false)
    expect(pipelineNoindex({ ...strong, words: 120 }, true, false)).toBe(true)
    expect(pipelineNoindex({ ...strong, category: 'world', priority: 'normal' }, true, false)).toBe(true)
  })
  it('a service story passes from 300 words up with one source, on any desk', () => {
    const sim = { category: 'tech-telecom', priority: 'normal', sourceCount: 1, words: 300, service: true }
    expect(pipelineNoindex(sim, true, false)).toBe(false)
    expect(pipelineNoindex({ ...sim, words: 299 }, true, false)).toBe(true)
    expect(pipelineNoindex(sim, undefined, false)).toBe(true)
  })
  it('a re-save without the flag leaves the saved value alone', () => {
    expect(pipelineNoindex(strong, undefined, true)).toBeUndefined()
    expect(pipelineNoindex(strong, false, true)).toBe(true)
    expect(pipelineNoindex(strong, true, true)).toBe(false)
  })
})
