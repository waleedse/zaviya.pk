import { describe, expect, it } from 'vitest'
import { GNEWS_FEED, collectSarafa, dayLabel, parseGnewsTitle, isPlausibleSarafa, parsePublished, parseSarafaStory, sarafaPoints, type SarafaDeps } from './sarafa.js'

// Trimmed from the real ProPakistani stories of 8-10 Dec 2026
const story = (published: string, body: string) =>
  `<html><head><meta property="article:published_time" content="${published}" /></head><body><nav>Rs. 999,999 menu</nav><article><h1>Gold</h1><p>${body}</p></article></body></html>`

const THU = story(
  '2026-12-10T09:04:38+00:00',
  `Gold prices in Pakistan rose on Thursday, tracking a gain in the international market. The price of gold increased by Rs. 2,200 per tola to Rs. 400,636, climbing back above the Rs. 400,000 level. The price of 10 grams of gold went up by Rs. 1,886 to Rs. 343,480, according to rates shared by the All-Pakistan Gems and Jewellers Sarafa Association (APGJSA). ALSO READ US Fed Raises Rate</p><p>On Wednesday, gold had fallen by Rs. 2,100 to Rs. 398,436 per tola. Silver also rose by Rs. 42 to Rs. 5,016 per tola.`,
)
const TUE = story(
  '2026-12-08T10:59:07+00:00',
  `Gold prices in Pakistan rose by Rs. 1,200 per tola on Tuesday, pushing the precious metal back above the Rs. 400,000 mark. According to rates shared by the All-Pakistan Gems and Jewellers Sarafa Association (APGJSA), the price of 24-karat gold climbed to Rs. 400,536 per tola. The price of 10 grams increased by Rs. 1,029 to Rs. 343,395. Tuesday’s gain comes a day after gold fell by Rs. 2,600 to Rs. 399,336 per tola.`,
)

describe('parseSarafaStory', () => {
  it('reads the 24K tola price from "per tola to Rs X"', () => {
    expect(parseSarafaStory(THU)).toEqual({ tola24: 400_636, tenGram24: 343_480 })
  })
  it('reads "climbed to Rs X per tola" and ignores the previous-day recap', () => {
    expect(parseSarafaStory(TUE)).toEqual({ tola24: 400_536, tenGram24: 343_395 })
  })
  it('refuses a story that does not name the association', () => {
    expect(parseSarafaStory(story('2026-12-10T09:00:00Z', 'Gold rose by Rs. 2,200 per tola to Rs. 400,636 on Thursday.'))).toBeNull()
  })
  it('refuses when the 10 g price disagrees with the tola price', () => {
    const bad = story('2026-12-10T09:00:00Z', 'Per APGJSA gold rose by Rs. 2,200 per tola to Rs. 400,636. The price of 10 grams of gold went up to Rs. 250,000.')
    expect(parseSarafaStory(bad)).toBeNull()
  })
  it('returns null on unrelated or empty HTML', () => {
    expect(parseSarafaStory('<html><body>nothing</body></html>')).toBeNull()
    expect(parseSarafaStory('')).toBeNull()
  })
})

describe('publication time and plausibility', () => {
  it('parses the meta tag and JSON-LD', () => {
    expect(parsePublished(THU)).toBe('2026-12-10T09:04:38.000Z')
    expect(parsePublished('{"datePublished":"2026-12-09T09:22:15+00:00"}')).toBe('2026-12-09T09:22:15.000Z')
    expect(parsePublished('<p>none</p>')).toBeNull()
  })
  const now = Date.parse('2026-12-10T10:00:00Z')
  it('accepts within 8% of spot, today or yesterday', () => {
    expect(isPlausibleSarafa({ tola24: 400_636 }, '2026-12-10T09:04:38Z', 391_727, now)).toBe(true)
    expect(isPlausibleSarafa({ tola24: 400_636 }, '2026-12-09T09:04:38Z', 391_727, now)).toBe(true)
  })
  it('rejects too old, far from spot, or no spot', () => {
    expect(isPlausibleSarafa({ tola24: 400_636 }, '2026-12-08T09:04:38Z', 391_727, now)).toBe(false)
    expect(isPlausibleSarafa({ tola24: 430_000 }, '2026-12-10T09:04:38Z', 391_727, now)).toBe(false)
    expect(isPlausibleSarafa({ tola24: 400_636 }, '2026-12-10T09:04:38Z', 0, now)).toBe(false)
  })
  it('uses the Pakistan day (a story at 20:00 UTC is already tomorrow in PKT)', () => {
    expect(dayLabel('2026-12-09T20:00:00Z')).toBe('10 Dec 2026')
  })
})

describe('sarafaPoints', () => {
  it('labels the source with the outlet, date and story link, and marks 22K as derived', () => {
    const [k24, k22] = sarafaPoints({ tola24: 400_636 }, '2026-12-10T09:04:38.000Z', 'https://propakistani.pk/x/')
    expect(k24).toMatchObject({ series: 'gold_24k_tola', value: 400_636, source: 'APGJSA (Sarafa) via ProPakistani 10 Dec 2026 | https://propakistani.pk/x/' })
    expect(k22).toMatchObject({ series: 'gold_22k_tola', value: 367_250 })
    expect(k22!.source).toContain('22/24 of 24K')
  })
})

describe('collectSarafa', () => {
  const feed = `<?xml version="1.0"?><rss version="2.0"><channel>
    <item><title>Gold Reclaims Rs. 400,000 Level</title><link>https://propakistani.pk/2026/12/10/gold/</link><pubDate>Thu, 10 Dec 2026 09:04:38 +0000</pubDate></item>
    <item><title>Rupee Recovers</title><link>https://propakistani.pk/2026/12/09/rupee/</link><pubDate>Wed, 09 Dec 2026 12:19:19 +0000</pubDate></item>
  </channel></rss>`
  const deps = (over: Partial<SarafaDeps> = {}): SarafaDeps => ({
    getText: async (u) => (u.endsWith('/feed/') ? feed : u.includes('/gold/') ? THU : null),
    spot24: async () => 391_727,
    now: () => Date.parse('2026-12-10T10:00:00Z'),
    ...over,
  })
  it('returns both rows for the newest valid gold story only', async () => {
    const r = await collectSarafa(deps())
    expect(r?.points.map((p) => p.series)).toEqual(['gold_24k_tola', 'gold_22k_tola'])
    expect(r?.url).toBe('https://propakistani.pk/2026/12/10/gold/')
  })
  it('writes nothing without a spot estimate to check against', async () => {
    expect(await collectSarafa(deps({ spot24: async () => null }))).toBeNull()
  })
  it('writes nothing when the page is unreachable or the feed is down', async () => {
    expect(await collectSarafa(deps({ getText: async (u) => (u.endsWith('/feed/') ? feed : null) }))).toBeNull()
    expect(await collectSarafa(deps({ getText: async () => null }))).toBeNull()
  })
  it('writes nothing when the value is implausible', async () => {
    expect(await collectSarafa(deps({ spot24: async () => 300_000 }))).toBeNull()
  })
})

describe('parseGnewsTitle', () => {
  it('takes an absolute rate and the outlet from the title suffix', () => {
    expect(parseGnewsTitle('Gold rate in Pakistan today, Thursday 10 December: Rs400,636 per tola - Investify')).toEqual({ tola24: 400_636, outlet: 'Investify' })
    expect(parseGnewsTitle('Gold rate today: Rs 398,436 per tola - Business Recorder')).toEqual({ tola24: 398_436, outlet: 'Business Recorder' })
  })
  it('rejects a change ("rises Rs2,200 per tola")', () => {
    expect(parseGnewsTitle('Gold price in Pakistan rises Rs2,200 per tola - Investify')).toBeNull()
    expect(parseGnewsTitle('Gold falls by Rs 2,100 per tola - Dawn')).toBeNull()
    expect(parseGnewsTitle('Gold rises Rs 150,000 per tola - X')).toBeNull()
  })
  it('rejects silver, other karats and unrelated titles', () => {
    expect(parseGnewsTitle('Silver rate today: Rs5,016 per tola - Investify')).toBeNull()
    expect(parseGnewsTitle('Gold 22K rate: Rs367,000 per tola - Investify')).toBeNull()
    expect(parseGnewsTitle('Dollar rate today Rs 280 - Investify')).toBeNull()
  })
})

describe('collectSarafa falls back to Google News', () => {
  const item = (title: string, link: string, pub: string) => `<item><title>${title}</title><link>${link}</link><pubDate>${pub}</pubDate></item>`
  const gnews = `<?xml version="1.0"?><rss version="2.0"><channel>
    ${item('Gold price in Pakistan rises Rs2,200 per tola - Investify', 'https://news.google.com/rss/articles/C', 'Thu, 10 Dec 2026 09:00:00 GMT')}
    ${item('Gold rate in Pakistan today, Thursday 10 December: Rs400,636 per tola - Investify', 'https://news.google.com/rss/articles/A', 'Thu, 10 Dec 2026 08:30:00 GMT')}
    ${item('Gold rate in Pakistan today, Wednesday 9 December: Rs398,436 per tola - Investify', 'https://news.google.com/rss/articles/B', 'Wed, 09 Dec 2026 08:30:00 GMT')}
  </channel></rss>`
  const blocked = (over: Partial<SarafaDeps> = {}): SarafaDeps => ({
    getText: async (u) => (u === GNEWS_FEED ? gnews : null), // ProPakistani 403 -> null
    spot24: async () => 391_727,
    now: () => Date.parse('2026-12-10T10:00:00Z'),
    ...over,
  })
  it('uses the newest absolute-rate headline when ProPakistani fails', async () => {
    const r = await collectSarafa(blocked())
    expect(r?.url).toBe('https://news.google.com/rss/articles/A')
    expect(r?.points[0]).toMatchObject({ series: 'gold_24k_tola', value: 400_636, observedAt: '2026-12-10T08:30:00.000Z', source: 'APGJSA via Investify 10 Dec 2026 | https://news.google.com/rss/articles/A' })
    expect(r?.points[1]).toMatchObject({ series: 'gold_22k_tola', value: 367_250 })
  })
  it('keeps ProPakistani first when it works', async () => {
    const PP_FEED = `<?xml version="1.0"?><rss version="2.0"><channel>${item('Gold Reclaims Rs. 400,000 Level', 'https://propakistani.pk/2026/12/10/gold/', 'Thu, 10 Dec 2026 09:04:38 +0000')}</channel></rss>`
    const r = await collectSarafa(blocked({ getText: async (u) => (u === GNEWS_FEED ? gnews : u.endsWith('/feed/') ? PP_FEED : u.includes('/gold/') ? THU : null) }))
    expect(r?.points[0]!.source).toContain('APGJSA (Sarafa) via ProPakistani')
  })
  it('checks date and plausibility on the headline too', async () => {
    expect(await collectSarafa(blocked({ now: () => Date.parse('2026-12-13T10:00:00Z') }))).toBeNull()
    expect(await collectSarafa(blocked({ spot24: async () => 300_000 }))).toBeNull()
    expect(await collectSarafa(blocked({ spot24: async () => null }))).toBeNull()
  })
  it('writes nothing when both sources fail', async () => {
    expect(await collectSarafa(blocked({ getText: async () => null }))).toBeNull()
  })
})
