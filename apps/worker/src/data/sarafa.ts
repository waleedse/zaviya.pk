import Parser from 'rss-parser'
import type { Redis } from 'ioredis'
import { ZAVIYA_USER_AGENT } from '../ingest/extract.js'
import { logger } from '../logger.js'
import { fetchGoldSpot, fetchMarketFx, goldTable, type RatePoint } from './rates.js'

/**
 * Sarafa (APGJSA) gold rate: what every Pakistani searcher and news site quotes (10 Dec 2026: our own spot x PKR
 * estimate said Rs 391,727 while the All Pakistan Gems and Jewellers Sarafa Association rate was Rs 400,636).
 *
 * Source: ProPakistani's daily gold story ("Gold Reclaims Rs. 400,000 Level"), which names APGJSA and gives the 24K per
 * tola and 10 g price. Business Recorder, Daily Times, Hamariweb and UrduPoint sit behind bot protection (403 to
 * non-browsers); ProPakistani serves plain HTML and an RSS feed. We never invent a value: a story that does not parse,
 * is too old, or disagrees with the spot estimate by more than 8% writes nothing.
 */

export const SARAFA_FEED = 'https://propakistani.pk/category/business/gold-money/feed/'
export const SARAFA_OUTLET = 'ProPakistani'
const MAX_DEVIATION = 0.08
const GRAMS_PER_TOLA = 11.6638
const pktDay = (ms: number) => new Date(ms + 5 * 3_600_000).toISOString().slice(0, 10)

export interface SarafaQuote {
  tola24: number
  tenGram24?: number
}

const AMOUNT = String.raw`Rs\.?\s?(\d{2,3},\d{3})`

function plainText(html: string): string {
  const article = html.match(/<article[\s\S]*?<\/article>/i)?.[0] ?? html
  return article
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&#8217;|&rsquo;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * The 24K per-tola price from the story text. Only the story's own lead is read (up to "ALSO READ"), the story must
 * name the Sarafa association, and when a 10 g price is given it must agree with the tola price.
 */
export function parseSarafaStory(html: string): SarafaQuote | null {
  let text = plainText(html)
  if (!/APGJSA|Sarafa/i.test(text)) return null
  text = text.split(/ALSO READ|Stay Connected/i)[0]!
  const sentences = text.split(/(?<=[.])\s+(?=[A-Z])/)
  let tola24: number | undefined
  let tenGram24: number | undefined
  for (const s of sentences) {
    if (/\b(silver|22\s?-?k|21\s?-?k|18\s?-?k)\b/i.test(s)) continue
    if (/10\s?(?:grams?|g)\b/i.test(s)) {
      // "The price of 10 grams of gold went up by Rs. 1,886 to Rs. 343,480"
      const m = s.match(new RegExp(String.raw`\b(?:to|at)\s+${AMOUNT}`, 'i'))
      if (m && tenGram24 === undefined) tenGram24 = Number(m[1]!.replace(/,/g, ''))
      continue
    }
    if (/tola/i.test(s) && tola24 === undefined) {
      // "increased by Rs. 2,200 per tola to Rs. 400,636" / "climbed to Rs. 400,536 per tola": the amount after to/at/reach
      const m = s.match(new RegExp(String.raw`\b(?:to|at|reach(?:ed|es|ing)?)\s+${AMOUNT}`, 'i'))
      if (m) tola24 = Number(m[1]!.replace(/,/g, ''))
    }
  }
  if (!tola24 || tola24 < 100_000 || tola24 > 2_000_000) return null
  if (tenGram24) {
    const implied = (tenGram24 / 10) * GRAMS_PER_TOLA
    if (Math.abs(implied - tola24) / tola24 > 0.01) return null // the two numbers disagree: we mis-parsed one of them
  }
  return { tola24, tenGram24 }
}

/** The story's publication instant (ISO) from its meta tag or JSON-LD. */
export function parsePublished(html: string): string | null {
  const m = html.match(/article:published_time"\s+content="([^"]+)"/i) ?? html.match(/"datePublished"\s*:\s*"([^"]+)"/i)
  const ms = m ? Date.parse(m[1]!) : NaN
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null
}

/** Within 8% of our spot-based estimate, and published today or yesterday (PKT). */
export function isPlausibleSarafa(quote: SarafaQuote, publishedAt: string, spot24: number, nowMs: number): boolean {
  if (!(spot24 > 0)) return false
  if (Math.abs(quote.tola24 - spot24) / spot24 > MAX_DEVIATION) return false
  const pub = Date.parse(publishedAt)
  if (!Number.isFinite(pub) || pub > nowMs + 3_600_000) return false
  const day = pktDay(pub)
  return day === pktDay(nowMs) || day === pktDay(nowMs - 86_400_000)
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** '2026-12-10T09:04:38Z' -> '10 Dec 2026' (PKT day) */
export function dayLabel(iso: string): string {
  const d = pktDay(Date.parse(iso))
  return `${Number(d.slice(8, 10))} ${SHORT_MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`
}

/**
 * `source` text of a stored row. The data-points collection has no URL field (adding one needs a Payload migration), so the
 * story link follows a " | ": 'APGJSA (Sarafa) via ProPakistani 10 Dec 2026 | https://propakistani.pk/...'.
 */
export function sarafaSource(publishedAt: string, url: string, suffix = ''): string {
  return `APGJSA (Sarafa) via ${SARAFA_OUTLET} ${dayLabel(publishedAt)}${suffix} | ${url}`
}

export function sarafaPoints(quote: SarafaQuote, publishedAt: string, url: string): RatePoint[] {
  return [
    { series: 'gold_24k_tola', value: quote.tola24, unit: 'PKR/tola', source: sarafaSource(publishedAt, url), observedAt: publishedAt },
    // The association's 22K rate is 22/24 of its 24K rate; the story does not print it, so the row says it is derived.
    { series: 'gold_22k_tola', value: Math.round((quote.tola24 * 22) / 24), unit: 'PKR/tola', source: sarafaSource(publishedAt, url, ' (22/24 of 24K)'), observedAt: publishedAt },
  ]
}

const rss = new Parser()
const get = async (url: string) => {
  const res = await fetch(url, { headers: { 'User-Agent': ZAVIYA_USER_AGENT }, signal: AbortSignal.timeout(20_000) })
  return res.ok ? res.text() : null
}

export interface SarafaDeps {
  getText: (url: string) => Promise<string | null>
  spot24: () => Promise<number | null>
  now: () => number
}

const liveDeps: SarafaDeps = {
  getText: (u) => get(u).catch(() => null),
  spot24: async () => {
    const [spot, fx] = await Promise.all([fetchGoldSpot(), fetchMarketFx()])
    return spot && fx ? goldTable(spot, fx.usdPkr)[0]!.values.tola : null
  },
  now: () => Date.now(),
}

/** Newest gold story of the last days that parses and passes the checks; null when there is none. */
export async function collectSarafa(deps: SarafaDeps = liveDeps): Promise<{ points: RatePoint[]; url: string } | null> {
  const feedXml = await deps.getText(SARAFA_FEED)
  if (!feedXml) return null
  const feed = await rss.parseString(feedXml).catch(() => null)
  const now = deps.now()
  const items = (feed?.items ?? [])
    .filter((i) => i.link && /gold/i.test(i.title ?? '') && i.isoDate && now - Date.parse(i.isoDate) < 3 * 86_400_000)
    .sort((a, b) => Date.parse(b.isoDate!) - Date.parse(a.isoDate!))
    .slice(0, 4)
  if (!items.length) return null
  const spot24 = await deps.spot24()
  if (!spot24) return null // nothing to sanity-check against: write nothing
  for (const item of items) {
    const html = await deps.getText(item.link!)
    if (!html) continue
    const quote = parseSarafaStory(html)
    if (!quote) continue
    const publishedAt = parsePublished(html) ?? new Date(item.isoDate!).toISOString()
    if (!isPlausibleSarafa(quote, publishedAt, spot24, now)) {
      logger.warn({ url: item.link, tola24: quote.tola24, spot24, publishedAt }, 'sarafa: story rejected (implausible or stale)')
      continue
    }
    return { points: sarafaPoints(quote, publishedAt, item.link!), url: item.link! }
  }
  return null
}

/** Rows are stored once per story: a Redis key per story URL keeps the 3-hourly job from repeating them. */
export async function fetchSarafaPoints(redis?: Redis, deps?: SarafaDeps): Promise<RatePoint[]> {
  const found = await collectSarafa(deps)
  if (!found) return []
  const key = `zaviya:sarafa:${found.url}`
  if (redis && (await redis.get(key).catch(() => null))) return []
  if (redis) await redis.set(key, '1', 'EX', 4 * 86_400).catch(() => undefined)
  return found.points
}
