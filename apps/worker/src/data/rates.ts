import Parser from 'rss-parser'
import type { Redis } from 'ioredis'
import type { WorkerEnv } from '../config.js'
import type { PayloadClient } from '../payload-client.js'
import { ZAVIYA_USER_AGENT } from '../ingest/extract.js'
import { logger } from '../logger.js'

/**
 * Real rates only. Every value comes from a public source and is labelled with it;
 * when a source fails we publish nothing rather than a guess.
 */

export interface RatePoint {
  series: 'gold_24k_tola' | 'gold_22k_tola' | 'usd_interbank' | 'usd_open_buy' | 'usd_open_sell' | 'petrol_super' | 'hsd' | 'kerosene'
  value: number
  unit: string
  source: string
  observedAt: string
  city?: string
}

export interface RateSnapshot {
  key: 'gold' | 'usd-pkr' | 'petrol'
  table: { label: string; values: Record<string, number | string> }[]
}

const GRAMS_PER_TOLA = 11.6638
const GRAMS_PER_OZ = 31.1034768
const round = (n: number, dp = 0) => Math.round(n * 10 ** dp) / 10 ** dp

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': ZAVIYA_USER_AGENT, Accept: 'application/json' }, signal: AbortSignal.timeout(15_000) })
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

/** Mid-market rates (USD base) from exchangerate-api's free endpoint. */
export async function fetchMarketFx(): Promise<{ usdPkr: number; perUnit: Record<string, number> } | null> {
  const data = await getJson<{ rates?: Record<string, number> }>('https://open.er-api.com/v6/latest/USD')
  const pkr = data?.rates?.PKR
  if (!pkr) return null
  const perUnit: Record<string, number> = {}
  for (const c of ['USD', 'SAR', 'AED', 'GBP', 'EUR', 'CAD', 'AUD']) {
    const r = data!.rates![c]
    if (r) perUnit[c] = round(pkr / r, 2)
  }
  return { usdPkr: round(pkr, 2), perUnit }
}

/** Open-market buy/sell from forex.pk's public table. */
export function parseForexPk(html: string): Record<string, { buy: number; sell: number }> {
  const out: Record<string, { buy: number; sell: number }> = {}
  const clean = html.replace(/<script[\s\S]*?<\/script>/gi, '')
  for (const row of clean.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) ?? []) {
    const cells = (row.match(/<td[^>]*>([\s\S]*?)<\/td>/gi) ?? [])
      .map((c) => c.replace(/<[^>]+>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
    if (cells.length < 4) continue
    const code = cells[1]!
    if (!/^[A-Z]{3}$/.test(code) || out[code]) continue
    const buy = Number(cells[2])
    const sell = Number(cells[3])
    if (buy > 0 && sell > 0) out[code] = { buy, sell }
  }
  return out
}

export async function fetchOpenMarket(): Promise<Record<string, { buy: number; sell: number }> | null> {
  try {
    const res = await fetch('https://www.forex.pk/open_market_rates.asp', {
      headers: { 'User-Agent': ZAVIYA_USER_AGENT },
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) return null
    const rows = parseForexPk(await res.text())
    return rows.USD ? rows : null
  } catch {
    return null
  }
}

/** International spot gold (USD/oz). */
export async function fetchGoldSpot(): Promise<number | null> {
  const data = await getJson<{ price?: number }>('https://api.gold-api.com/price/XAU')
  return data?.price && Number.isFinite(data.price) ? data.price : null
}

export function goldTable(usdPerOz: number, usdPkr: number) {
  const perGram24 = (usdPerOz / GRAMS_PER_OZ) * usdPkr
  const karats = [24, 22, 21, 18]
  return karats.map((k) => {
    const g = (perGram24 * k) / 24
    return { label: `${k}K`, values: { tola: round(g * GRAMS_PER_TOLA), '10g': round(g * 10), gram: round(g) } }
  })
}

const PRICE_RE = /(?:Rs\.?|PKR|روپے)\s?(\d{3}(?:\.\d{1,2})?)|(\d{3}(?:\.\d{1,2})?)\s?(?:روپے|rupees)/gi

/** Prices mentioned near a fuel name in a headline/summary. */
export function extractFuelPrices(text: string): { petrol?: number; hsd?: number } {
  const out: { petrol?: number; hsd?: number } = {}
  const t = text.replace(/,/g, '')
  for (const m of t.matchAll(PRICE_RE)) {
    const value = Number(m[1] ?? m[2])
    if (!(value > 150 && value < 500)) continue
    // "cut from Rs312 to Rs311": the number after "from" (or "was", "previous") is the old price
    const lead = t.slice(Math.max(0, (m.index ?? 0) - 14), m.index ?? 0).toLowerCase()
    if (/\b(from|was|previous(ly)?|earlier|old)\b[^\d]*$/.test(lead)) continue
    // The fuel named closest before the number is the one it belongs to.
    const before = t.slice(Math.max(0, (m.index ?? 0) - 80), m.index ?? 0).toLowerCase()
    const lastIdx = (re: RegExp) => Math.max(-1, ...[...before.matchAll(re)].map((x) => x.index ?? -1))
    const d = lastIdx(/diesel|hsd|ڈیزل/g)
    const p = lastIdx(/petrol|پیٹرول|motor spirit/g)
    if (d > p && !out.hsd) out.hsd = value
    else if (p > d && !out.petrol) out.petrol = value
  }
  return out
}

/**
 * Prices now change almost daily (1, 2, 3 and 4 Dec 2026), so the most-reported number over 10 days is often an old one.
 * Of the numbers that 2+ outlets agree on, take the one whose newest report is the most recent (ties: more outlets).
 */
export function latestAgreedValue(values: { value: number; outlet: string; at: number }[]): number | null {
  const by = new Map<number, { outlets: Set<string>; newest: number }>()
  for (const v of values) {
    const e = by.get(v.value) ?? { outlets: new Set<string>(), newest: 0 }
    e.outlets.add(v.outlet)
    e.newest = Math.max(e.newest, v.at)
    by.set(v.value, e)
  }
  // a report counts as "newest" only to the hour, so two outlets an hour apart do not flip the answer
  const ok = [...by.entries()].filter(([, e]) => e.outlets.size >= 2)
  ok.sort((a, b) => Math.floor(b[1].newest / 3_600_000) - Math.floor(a[1].newest / 3_600_000) || b[1].outlets.size - a[1].outlets.size)
  return ok[0]?.[0] ?? null
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const pktDay = (ms: number) => new Date(ms + 5 * 3_600_000).toISOString().slice(0, 10)

/** "Petrol price in Pakistan from 5 December: Rs311" -> the day the price takes effect (YYYY-MM-DD, PKT). */
export function effectiveDate(text: string, publishedMs: number): string | null {
  const m = text.match(/\bfrom\s+(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)(?:,?\s+(\d{4}))?/i)
  if (!m) return null
  const month = MONTHS.indexOf(m[2]!.toLowerCase())
  const pub = new Date(publishedMs + 5 * 3_600_000)
  let year = m[3] ? Number(m[3]) : pub.getUTCFullYear()
  if (!m[3] && month < pub.getUTCMonth() - 6) year += 1 // "from 1 January" written in late December
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(Number(m[1])).padStart(2, '0')}`
}

/**
 * Announcements come the day before the price takes effect (4 Dec 2026: Re1 cut announced in the morning, in force from 5 Dec).
 * Reports that name their effective day win over undated ones: the price in force today is the one with the latest
 * effective day that is not in the future; a later one is the announced next price.
 */
export function datedFuel(values: { value: number; from: string }[], nowMs: number): { current?: { value: number; from: string }; next?: { value: number; from: string } } {
  const today = pktDay(nowMs)
  const sorted = [...values].sort((a, b) => b.from.localeCompare(a.from))
  return { current: sorted.find((v) => v.from <= today), next: sorted.find((v) => v.from > today) }
}

/** A price only counts when two different outlets report the same number. */
export function agreedValue(values: { value: number; outlet: string }[]): number | null {
  const byValue = new Map<number, Set<string>>()
  for (const v of values) {
    const set = byValue.get(v.value) ?? new Set()
    set.add(v.outlet)
    byValue.set(v.value, set)
  }
  let best: number | null = null
  let bestCount = 1
  for (const [value, outlets] of byValue) {
    if (outlets.size > bestCount) {
      best = value
      bestCount = outlets.size
    }
  }
  return best
}

const rss = new Parser()

export async function fetchFuelFromNews(): Promise<{ petrol?: number; hsd?: number; petrolNext?: { value: number; from: string } } | null> {
  try {
    const url = 'https://news.google.com/rss/search?q=%22petrol+price%22+%22per+litre%22+Pakistan+when:10d&hl=en-PK&gl=PK&ceid=PK:en'
    const res = await fetch(url, { headers: { 'User-Agent': ZAVIYA_USER_AGENT }, signal: AbortSignal.timeout(20_000) })
    if (!res.ok) return null
    const feed = await rss.parseString(await res.text())
    const items = (feed.items ?? [])
      .filter((i) => i.isoDate && Date.now() - new Date(i.isoDate).getTime() < 10 * 86_400_000)
      .sort((a, b) => new Date(b.isoDate!).getTime() - new Date(a.isoDate!).getTime())
      .slice(0, 25)
    const petrol: { value: number; outlet: string; at: number }[] = []
    const hsd: { value: number; outlet: string; at: number }[] = []
    const datedPetrol: { value: number; from: string }[] = []
    for (const i of items) {
      const outlet = (i.title ?? '').split(' - ').pop() ?? 'unknown'
      const found = extractFuelPrices(`${i.title ?? ''} ${i.contentSnippet ?? ''}`)
      const at = new Date(i.isoDate!).getTime()
      const from = effectiveDate(i.title ?? '', at)
      if (found.petrol && from) datedPetrol.push({ value: found.petrol, from })
      else if (found.petrol) petrol.push({ value: found.petrol, outlet, at })
      if (found.hsd) hsd.push({ value: found.hsd, outlet, at })
    }
    const dated = datedFuel(datedPetrol, Date.now())
    if (dated.next) logger.info({ next: dated.next }, 'fuel: next petrol price announced')
    // an undated "cut to Rs311" headline is usually tomorrow's price, so a report dated for today wins
    const current = dated.current?.value ?? latestAgreedValue(petrol) ?? undefined
    const petrolNext = dated.next && dated.next.value !== current ? dated.next : undefined
    return { petrol: current, hsd: latestAgreedValue(hsd) ?? undefined, petrolNext }
  } catch (e) {
    logger.debug({ err: e }, 'fuel-from-news failed')
    return null
  }
}

/** '2026-12-05' -> '5 December' */
export const nextLabel = (ymd: string) => `${Number(ymd.slice(8, 10))} ${MONTHS[Number(ymd.slice(5, 7)) - 1]!.replace(/^./, (c) => c.toUpperCase())}`

export async function collectRates(): Promise<{ points: RatePoint[]; snapshots: RateSnapshot[] }> {
  const now = new Date().toISOString()
  const points: RatePoint[] = []
  const snapshots: RateSnapshot[] = []

  const [fx, open, spot, fuel] = await Promise.all([fetchMarketFx(), fetchOpenMarket(), fetchGoldSpot(), fetchFuelFromNews()])

  if (fx) {
    points.push({ series: 'usd_interbank', value: fx.usdPkr, unit: 'PKR', source: 'exchangerate-api.com (mid-market)', observedAt: now })
  }
  if (open?.USD) {
    points.push({ series: 'usd_open_buy', value: open.USD.buy, unit: 'PKR', source: 'forex.pk open market', observedAt: now })
    points.push({ series: 'usd_open_sell', value: open.USD.sell, unit: 'PKR', source: 'forex.pk open market', observedAt: now })
  }
  if (fx || open) {
    const names: Record<string, string> = { USD: 'US Dollar', SAR: 'Saudi Riyal', AED: 'UAE Dirham', GBP: 'British Pound', EUR: 'Euro', CAD: 'Canadian Dollar', AUD: 'Australian Dollar' }
    snapshots.push({
      key: 'usd-pkr',
      table: Object.keys(names)
        .filter((c) => fx?.perUnit[c] || open?.[c])
        .map((c) => ({
          label: `${names[c]} (${c})`,
          values: {
            ...(fx?.perUnit[c] ? { market: fx.perUnit[c]! } : {}),
            ...(open?.[c] ? { buy: open[c]!.buy, sell: open[c]!.sell } : {}),
          },
        })),
    })
  }
  if (spot && fx) {
    const table = goldTable(spot, fx.usdPkr)
    points.push({ series: 'gold_24k_tola', value: table[0]!.values.tola, unit: 'PKR/tola', source: 'International spot × PKR (estimate)', observedAt: now })
    points.push({ series: 'gold_22k_tola', value: table[1]!.values.tola, unit: 'PKR/tola', source: 'International spot × PKR (estimate)', observedAt: now })
    snapshots.push({ key: 'gold', table })
  }
  if (fuel?.petrol) {
    points.push({ series: 'petrol_super', value: fuel.petrol, unit: 'PKR/litre', source: 'Govt notification (effective-date reports, else 2+ outlets)', observedAt: now })
  }
  if (fuel?.hsd) {
    points.push({ series: 'hsd', value: fuel.hsd, unit: 'PKR/litre', source: 'Govt notification as reported by 2+ outlets', observedAt: now })
  }
  if (fuel?.petrol || fuel?.hsd) {
    snapshots.push({
      key: 'petrol',
      table: [
        ...(fuel.petrol ? [{ label: 'Petrol (Super)', values: { price: fuel.petrol } }] : []),
        // "petrol price from tomorrow in pakistan" is a real search (autocomplete pk, 4 Dec 2026)
        ...(fuel.petrolNext ? [{ label: `Petrol (Super) from ${nextLabel(fuel.petrolNext.from)} (announced)`, values: { price: fuel.petrolNext.value } }] : []),
        ...(fuel.hsd ? [{ label: 'High Speed Diesel', values: { price: fuel.hsd } }] : []),
      ],
    })
  }
  return { points, snapshots }
}

const LAST_KEY = (s: string) => `zaviya:rates:last:${s}`
const KEEP_MS = 6 * 3_600_000

/** Store a point only when the value moved or the last stored one is stale, so charts stay meaningful. */
export async function dedupePoints(points: RatePoint[], redis?: Redis): Promise<RatePoint[]> {
  if (!redis) return points
  const out: RatePoint[] = []
  for (const p of points) {
    const raw = await redis.get(LAST_KEY(p.series)).catch(() => null)
    const last = raw ? (JSON.parse(raw) as { value: number; at: number }) : null
    if (last && last.value === p.value && Date.now() - last.at < KEEP_MS) continue
    out.push(p)
    await redis.set(LAST_KEY(p.series), JSON.stringify({ value: p.value, at: Date.now() })).catch(() => undefined)
  }
  return out
}

export async function fetchRatePoints(_env: WorkerEnv, redis?: Redis): Promise<{ points: RatePoint[]; snapshots: RateSnapshot[] }> {
  const { points, snapshots } = await collectRates()
  return { points: await dedupePoints(points, redis), snapshots }
}

export async function postRatePoints(payload: PayloadClient, data: { points: RatePoint[]; snapshots: RateSnapshot[] }): Promise<void> {
  if (!data.points.length && !data.snapshots.length) return
  try {
    await payload.postDataPoints(data.points, data.snapshots)
  } catch (e) {
    logger.warn({ count: data.points.length, err: e instanceof Error ? e.message : e }, 'data-point post failed')
  }
}
