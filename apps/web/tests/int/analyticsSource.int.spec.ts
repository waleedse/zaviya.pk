import { describe, expect, it } from 'vitest'
import { classifySource } from '@/lib/analytics'

describe('where a visit came from', () => {
  it('counts ChatGPT visits as chatgpt, with or without a referrer (they were "direct" until 22 Dec 2026)', () => {
    expect(classifySource(undefined, 'chatgpt.com', 'zaviya.pk')).toBe('chatgpt')
    expect(classifySource('https://chatgpt.com/', undefined, 'zaviya.pk')).toBe('chatgpt')
    expect(classifySource('https://chatgpt.com/', 'chatgpt.com', 'zaviya.pk')).toBe('chatgpt')
  })
  it('puts the other assistants under ai', () => {
    for (const r of ['https://www.perplexity.ai/', 'https://gemini.google.com/', 'https://copilot.microsoft.com/', 'https://claude.ai/']) expect(classifySource(r, undefined, 'zaviya.pk'), r).toBe('ai')
    expect(classifySource(undefined, 'perplexity', 'zaviya.pk')).toBe('ai')
  })
  it('leaves the known sources as they were', () => {
    expect(classifySource(undefined, undefined, 'zaviya.pk')).toBe('direct')
    expect(classifySource('https://www.google.com.pk/', undefined, 'zaviya.pk')).toBe('google')
    expect(classifySource('https://news.google.com/', undefined, 'zaviya.pk')).toBe('google-news')
    expect(classifySource('https://www.bing.com/', undefined, 'zaviya.pk')).toBe('bing')
    expect(classifySource('https://zaviya.pk/results', undefined, 'zaviya.pk')).toBe('internal')
    expect(classifySource(undefined, 'whatsapp', 'zaviya.pk')).toBe('whatsapp')
    expect(classifySource('https://notopenai.com/', undefined, 'zaviya.pk')).toBe('other')
  })
})
