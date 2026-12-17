import { describe, expect, it } from 'vitest'
import { newsArticleAuthor, organizationId } from '@/lib/seo'

describe('NewsArticle author (Google Article structured data: Person for people, Organization for organizations)', () => {
  it('the Zaviya Desk fallback is the Zaviya Organization with /about', () => {
    const a = newsArticleAuthor({ slug: 'zaviya-desk', name: 'Zaviya Desk' }, 'en')
    expect(a['@type']).toBe('Organization')
    expect(a).toMatchObject({ '@id': organizationId() })
    expect(a.url).toMatch(/\/about$/)
    expect(a.name).not.toMatch(/desk/i)
  })
  it('Urdu desk points to the Urdu about page', () => {
    expect(newsArticleAuthor({ slug: 'zaviya-desk', name: 'زاویہ ڈیسک' }, 'ur').url).toMatch(/\/ur\/about$/)
  })
  it('a real author stays a Person with a profile url', () => {
    const a = newsArticleAuthor({ slug: 'waleed', name: 'Waleed' }, 'en')
    expect(a['@type']).toBe('Person')
    expect(a.url).toMatch(/\/author\/waleed$/)
  })
})
