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
  return latestAgreement(values)?.value ?? null
}

/**
 * The agreeing group behind latestAgreedValue: for each value, the largest set of different outlets whose reports fall
 * within 6 hours of each other. 5 Dec 2026: PakWheels' weekly "Rs311" (12:54) and Auto Power's midnight "Rs311" (00:12)
 * are 12 h apart, so they do not agree. 18 Dec 2026: diesel Rs314 had 4 outlets within an hour of the 17 Dec 22:10 PKT
 * announcement, but Hamariweb restated it at 09:32 the next morning; anchoring the 6 h window on that newest report left
 * one outlet, 314 lost to the older 315 and the page showed diesel Rs315 (petrol also flipped 301 -> 306 for a run).
 */
export function latestAgreement(
  values: { value: number; outlet: string; at: number }[],
): { value: number; start: number; newest: number; outlets: number } | null {
  const W = 6 * 3_600_000
  const groups: { value: number; start: number; newest: number; outlets: number }[] = []
  for (const value of new Set(values.map((v) => v.value))) {
    const reps = values.filter((v) => v.value === value).sort((a, b) => a.at - b.at)
    let best: { start: number; outlets: number } | null = null
    for (const first of reps) {
      const inWin = reps.filter((r) => r.at >= first.at && r.at <= first.at + W)
      const outlets = new Set(inWin.map((r) => r.outlet)).size
      if (!best || outlets > best.outlets) best = { start: first.at, outlets }
    }
    if (best && best.outlets >= 2) groups.push({ value, start: best.start, newest: reps[reps.length - 1]!.at, outlets: best.outlets })
  }
  // a report counts as "newest" only to the hour, so two outlets an hour apart do not flip the answer
  groups.sort((a, b) => Math.floor(b.newest / 3_600_000) - Math.floor(a.newest / 3_600_000) || b.outlets - a.outlets)
  return groups[0] ?? null
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const pktDay = (ms: number) => new Date(ms + 5 * 3_600_000).toISOString().slice(0, 10)

/** "Petrol price in Pakistan from 5 December: Rs311" -> the day the price takes effect (YYYY-MM-DD, PKT). */
export function effectiveDate(text: string, publishedMs: number): string | null {
  const M = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
  // "from 4 December", "from 4th December 2026", "from Dec 4", "for December 4"
  const a = text.match(new RegExp(`\\b(?:from|for)\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s+${M}\\b(?:,?\\s+(\\d{4}))?`, 'i'))
  const b = a ? null : text.match(new RegExp(`\\b(?:from|for)\\s+${M}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`, 'i'))
  if (!a && !b) return null
  const day = Number(a ? a[1] : b![2])
  const mon = (a ? a[2] : b![1])!.toLowerCase().slice(0, 3)
  const yr = a ? a[3] : b![3]
  const month = MONTHS.findIndex((m) => m.startsWith(mon))
  if (month < 0 || day < 1 || day > 31) return null
  const pub = new Date(publishedMs + 5 * 3_600_000)
  let year = yr ? Number(yr) : pub.getUTCFullYear()
  if (!yr && month < pub.getUTCMonth() - 6) year += 1 // "from 1 January" written in late December
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * Announcements come the day before the price takes effect (4 Dec 2026: Re1 cut announced in the morning, in force from 5 Dec).
 * Reports that name their effective day win over undated ones: the price in force today is the one with the latest
 * effective day that is not in the future; a later one is the announced next price.
 */
export function datedFuel(
  values: { value: number; from: string; outlet?: string; at?: number }[],
  nowMs: number,
  undated: { value: number; outlet: string; at: number }[] = [],
): { current?: { value: number; from: string }; next?: { value: number; from: string } } {
  // 4 Dec 2026: Investify auto-posted "from 4 December: Rs312" at midnight while UrduPoint, Profit, Hamariweb and
  // Pakistan Today said 311 the night before. Per effective day: undated reports from the day before count as support,
  // the value with most outlets wins, and a tie goes to the value whose latest report came BEFORE that day began
  // (an announcement, not a restatement).
  const dayStart = (d: string) => Date.parse(`${d}T00:00:00+05:00`)
  const best = (from: string) => {
    const start = dayStart(from)
    const sup = new Map<number, { outlets: Set<string>; lastBefore: number }>()
    const add = (value: number, outlet: string, at: number | undefined) => {
      const e = sup.get(value) ?? { outlets: new Set<string>(), lastBefore: 0 }
      e.outlets.add(outlet)
      if (at !== undefined && at < start) e.lastBefore = Math.max(e.lastBefore, at)
      sup.set(value, e)
    }
    values.filter((v) => v.from === from).forEach((v, i) => add(v.value, v.outlet ?? `#${i}`, v.at))
    // 5 Dec 2026: the 22:06 announcement (petrol Rs313: Dawn, Geo, The News, Bol, WE News) had no "from <date>" wording,
    // and Investify's midnight "from 5 December: Rs311" was the only dated post. Undated reports made from noon the day
    // before are candidates of their own, not only support for a dated value.
    undated.filter((u) => u.at >= start - 12 * 3_600_000 && u.at < start + 86_400_000).forEach((u) => add(u.value, u.outlet, u.at))
    const ranked = [...sup.entries()].sort((a, b) => b[1].outlets.size - a[1].outlets.size || b[1].lastBefore - a[1].lastBefore)
    return { value: ranked[0]![0], from }
  }
  const today = pktDay(nowMs)
  const days = [...new Set(values.map((v) => v.from))].sort().reverse()
  const cur = days.find((d) => d <= today)
  const nxt = days.find((d) => d > today)
  return { current: cur ? best(cur) : undefined, next: nxt ? best(nxt) : undefined }
}

/**
 * The newest value 2+ outlets agree on, with the day it applies: Pakistani fuel prices are announced in the evening
 * (4 Dec 2026, 22:06 PKT: petrol Rs313, diesel Rs341) and apply from the next midnight; a morning report is that day's.
 */
export function agreedWithDay(values: { value: number; outlet: string; at: number }[]): { value: number; from: string } | null {
  const g = latestAgreement(values)
  if (!g) return null
  const value = g.value
  // the day follows the first report of the agreeing group (the announcement), not a next-morning restatement
  const at = g.start
  const pkt = new Date(at + 5 * 3_600_000)
  const from = pkt.getUTCHours() >= 12 ? pktDay(at + 24 * 3_600_000) : pktDay(at)
  return { value, from }
}

const DOWN = /\b(cuts?|reduc\w+|slash\w*|down|lower\w*|decreas\w+|drops?|dropped|falls?|cheaper)\b/i
const UP = /\b(hikes?|hiked|increas\w+|rais\w+|up|rises?|rose|jumps?|surges?)\b/i

/**
 * "Govt cuts diesel price by Re1, keeps petrol rate unchanged" -> -1. Only a clause that names diesel alone counts.
 * 22 Dec 2026: diesel went from Rs314 to Rs313, 10+ outlets headlined the Re1 cut, none of them the new level, and the
 * page stayed on Rs314 for half a day.
 */
export function dieselChange(title: string): number | null {
  const clauses = title.split(/,|;|\bwhile\b|\bbut\b|\band\b/i)
  let sign = 0
  for (const [i, c] of clauses.entries()) {
    // "diesel by Re1" after "petrol cut by Rs5" keeps the direction of the clause before it
    if (DOWN.test(c) !== UP.test(c)) sign = DOWN.test(c) ? -1 : 1
    const m = /\bby\s+(?:Rs|Re|PKR)\.?\s?(\d{1,2}(?:\.\d{1,2})?)(?![\d.])/i.exec(c)
    if (!m || !/diesel|\bhsd\b/i.test(c) || /petrol(?!eum)/i.test(c)) continue
    // "Petrol, diesel prices cut by Rs5": one amount for two fuels, not a diesel change we can trust
    if (i > 0 && /petrol/i.test(clauses[i - 1]!) && !/\b(unchanged|maintain\w*|keeps?|kept|steady|same)\b/i.test(clauses[i - 1]!) && !/\d/.test(clauses[i - 1]!)) return null
    return sign ? sign * Number(m[1]) : null
  }
  return null
}

/** Forecasts and tax talk are not the notified change: "petrol may fall by Rs3", "levy up by Rs10". */
const NOT_A_NOTICE = /\b(may|might|likely|expected|could|would|propos\w+|seeks?|demands?|recommend\w*|levy|subsidy|relief|margins?|weekly)\b/i

/**
 * "Petrol price raised by Rs2 per litre, diesel cut by Rs2" -> +2; "Petrol up, diesel down Rs2 per litre" -> +2.
 * 1 Jan 2027: petrol went from Rs306 to Rs308 after midnight, Dawn, Business Recorder and Pkrevenue headlined the change
 * without the level, and the page stayed on Rs306. Only a clause that names petrol alone counts.
 */
export function petrolChange(title: string): number | null {
  if (NOT_A_NOTICE.test(title)) return null
  const pair = pairChange(title)
  if (pair) return pair.petrol
  let sign = 0
  for (const c of title.split(/,|;|\bwhile\b|\bbut\b|\band\b/i)) {
    if (DOWN.test(c) !== UP.test(c)) sign = DOWN.test(c) ? -1 : 1
    const m = /\bby\s+(?:Rs|Re|PKR)\.?\s?(\d{1,2}(?:\.\d{1,2})?)(?![\d.])/i.exec(c)
    if (!m || !/petrol(?!eum)/i.test(c) || /diesel|\bhsd\b/i.test(c)) continue
    return sign ? sign * Number(m[1]) : null
  }
  return null
}

/** "Petrol up, diesel down Rs2 per litre": one amount, a direction for each fuel. */
export function pairChange(title: string): { petrol: number; hsd: number } | null {
  const m = /\bpetrol\s+(up|down)\s*(?:,|&|\band\b)\s*(?:diesel|hsd)\s+(up|down)\s+(?:by\s+)?(?:Rs|Re|PKR)\.?\s?(\d{1,2}(?:\.\d{1,2})?)(?![\d.])/i.exec(title)
  if (!m) return null
  const n = Number(m[3])
  return { petrol: m[1]!.toLowerCase() === 'up' ? n : -n, hsd: m[2]!.toLowerCase() === 'up' ? n : -n }
}

/**
 * Drops a dated report that only repeats the level of an earlier day and has no second outlet behind it.
 * Investify posts "from <today>: RsX" by itself at midnight with yesterday's level; dated today, it would block the change
 * announced for today (applyChanges only moves a level that is older than the change).
 */
export function dropRestated<T extends { value: number; from: string; outlet: string }>(dated: T[]): T[] {
  return dated.filter(
    (d) =>
      new Set(dated.filter((o) => o.from === d.from && o.value === d.value).map((o) => o.outlet)).size > 1 ||
      !dated.some((o) => o.from < d.from && o.value === d.value),
  )
}

/**
 * "Govt raises petrol, diesel prices by Re1 per litre" -> +1: one amount for both fuels.
 * 24 Dec 2026: diesel went from Rs313 to Rs314, the headlines gave the level of petrol only, and the page stayed on Rs313
 * for half a day. Weaker than a diesel-only headline: applyChanges uses it only for a day that has none.
 */
export function jointChange(title: string): number | null {
  const m = /\bpetrol\s*(?:,|&|\band\b)\s*(?:high[- ]speed\s+)?(?:diesel|hsd)\b([^,;|\d]*?)\bby\s+(?:Rs|Re|PKR)\.?\s?(\d{1,2}(?:\.\d{1,2})?)(?![\d.])/i.exec(title)
  if (!m) return null
  // the direction is in the words up to the amount ("raises petrol, diesel prices by"); both or none = unclear
  const lead = title.slice(0, m.index + m[0].length)
  if (DOWN.test(lead) === UP.test(lead)) return null
  return DOWN.test(lead) ? -Number(m[2]) : Number(m[2])
}

/**
 * Moves a known level by the changes announced after it. A change needs 2+ outlets with the same amount for the same day.
 * Reports from 18:00 PKT are the evening announcement (next day), before noon they restate today's; the afternoon is
 * ambiguous and ignored, so yesterday's cut is never applied twice.
 */
export function applyChanges(
  level: { value: number; from: string } | undefined,
  changes: { value: number; outlet: string; at: number; from?: string | null; joint?: boolean }[],
  nowMs: number,
): { value: number; from: string } | undefined {
  if (!level) return level
  const today = pktDay(nowMs)
  type Amounts = Map<number, Set<string>>
  const byDay = new Map<string, { own: Amounts; joint: Amounts }>()
  for (const c of changes) {
    const hour = new Date(c.at + 5 * 3_600_000).getUTCHours()
    const from = c.from ?? (hour >= 18 ? pktDay(c.at + 86_400_000) : hour < 12 ? pktDay(c.at) : null)
    if (!from || from <= level.from || from > today) continue
    const kinds = byDay.get(from) ?? { own: new Map(), joint: new Map() }
    const day = c.joint ? kinds.joint : kinds.own
    day.set(c.value, (day.get(c.value) ?? new Set<string>()).add(c.outlet))
    byDay.set(from, kinds)
  }
  let out = level
  for (const from of [...byDay.keys()].sort()) {
    const { own, joint } = byDay.get(from)!
    const [value, outlets] = [...(own.size ? own : joint).entries()].sort((a, b) => b[1].size - a[1].size)[0]!
    if (outlets.size >= 2) out = { value: Math.round((out.value + value) * 100) / 100, from }
  }
  return out
}

/** The level in force today: the later of the dated report and the undated agreement, never a future one. */
export function levelInForce(
  current: { value: number; from: string } | undefined,
  undated: { value: number; from: string } | null,
  nowMs: number,
): { value: number; from: string } | undefined {
  return undated && undated.from <= pktDay(nowMs) && (!current || undated.from > current.from) ? undated : current
}

/** Dated reports vs the newest undated agreement: the one that applies latest (but not in the future) is today's price. */
export function pickFuel(
  dated: { current?: { value: number; from: string }; next?: { value: number; from: string } },
  undated: { value: number; from: string } | null,
  nowMs: number,
): { current?: number; next?: { value: number; from: string } } {
  const today = pktDay(nowMs)
  const current = levelInForce(dated.current, undated, nowMs)
  let next = dated.next
  if (undated && undated.from > today && (!next || undated.from >= next.from)) next = undated
  const cur = current?.value
  return { current: cur, next: next && next.value !== cur ? next : undefined }
}

type Report = { value: number; outlet: string; at: number }

/** Petrol today and the announced next price: the reported level, moved by a change 2+ outlets announced after it. */
export function petrolInForce(
  dated: (Report & { from: string })[],
  undated: Report[],
  changes: Parameters<typeof applyChanges>[1],
  nowMs: number,
): { current?: number; next?: { value: number; from: string } } {
  const p = pickFuel(datedFuel(dated, nowMs, undated), agreedWithDay(undated), nowMs)
  const kept = dropRestated(dated)
  const moved = applyChanges(levelInForce(datedFuel(kept, nowMs, undated).current, agreedWithDay(undated), nowMs), changes, nowMs)
  const current = moved?.value ?? p.current
  return { current, next: p.next && p.next.value !== current ? p.next : undefined }
}

/**
 * The level reported in the news, or the one we already hold when the news has none or only an older one.
 * 1 Jan 2027: two outlets named diesel Rs311, but 11 hours apart; no agreement, no level, and the change to Rs309 had
 * nothing to move. Diesel vanished from the petrol page.
 */
export function newerLevel(
  news: { value: number; from: string } | undefined,
  held: { value: number; from: string } | null | undefined,
): { value: number; from: string } | undefined {
  return held && (!news || news.from < held.from) ? held : news
}

/** Google mixes dollar, gold and energy stories into the fuel feeds; they must not push fuel reports past the cap. */
export const isFuelTitle = (title: string): boolean => /petrol|diesel|\bhsd\b|\bfuel\b|پیٹرول|ڈیزل/i.test(title)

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

/**
 * Roundups restate old prices and are not announcements (6 Dec 2026: PakWheels "Weekly Fuel Price Trend: Petrol at Rs 311"
 * from 5 Dec afternoon outvoted Investify's "from 6 December: Rs313" and the page showed 311).
 */
export function isFuelRoundup(title: string): boolean {
  return (
    /\b(weekly|week'?s|trend|history|month(ly)?|last \d+ (days|weeks))\b/i.test(title) ||
    // year reviews name the peak of the year, not today's price (27 Dec 2026, see dropFarFromRecent)
    /\b(energy crisis|oil shock|year[- ]?ender|year in review|year[- ]end review|this year|in 20\d\d|20\d\d in|of 20\d\d|all[- ]time high|records?)\b/i.test(title)
  )
}

/**
 * A price far from what the last 10 days of reports say needs many outlets, not two.
 * 27-28 Dec 2026: Dunya ("Pakistan's 2026 energy crisis: petrol hits Rs458") and Samaa reviewed the year within minutes of
 * each other; two outlets agreed on April's peak and the page showed Rs458 instead of Rs305, again after each correction.
 * More than 12% off the median report counts only when 5+ outlets carry it within 6 hours, as a real jump always does.
 */
export function dropFarFromRecent<T extends { value: number; outlet: string; at: number }>(values: T[], all: { value: number; outlet: string; at: number }[] = values): T[] {
  if (!all.length) return values
  const sorted = all.map((v) => v.value).sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]!
  return values.filter((v) => Math.abs(v.value - median) <= median * 0.12 || (latestAgreement(all.filter((a) => a.value === v.value))?.outlets ?? 0) >= 5)
}

export async function fetchFuelFromNews(
  heldHsd?: { value: number; from: string } | null,
): Promise<{ petrol?: number; hsd?: number; hsdFrom?: string; petrolNext?: { value: number; from: string } } | null> {
  try {
    // Two searches: the 10-day "per litre" one, and a 3-day one that carries the dated level headlines
    // ("Petrol falls to Rs311 per litre, diesel rises to Rs342 from Dec 4", UrduPoint, 4 Dec 2026)
    const urls = [
      'https://news.google.com/rss/search?q=%22petrol+price%22+%22per+litre%22+Pakistan+when:10d&hl=en-PK&gl=PK&ceid=PK:en',
      'https://news.google.com/rss/search?q=petrol+diesel+price+Pakistan+when:3d&hl=en-PK&gl=PK&ceid=PK:en',
    ]
    const feeds = await Promise.all(
      urls.map(async (url) => {
        const res = await fetch(url, { headers: { 'User-Agent': ZAVIYA_USER_AGENT }, signal: AbortSignal.timeout(20_000) }).catch(() => null)
        return res?.ok ? (await rss.parseString(await res.text())).items ?? [] : []
      }),
    )
    const seen = new Set<string>()
    const items = feeds
      .flat()
      .filter((i) => i.isoDate && Date.now() - new Date(i.isoDate).getTime() < 10 * 86_400_000)
      .filter((i) => isFuelTitle(i.title ?? ''))
      .filter((i) => !seen.has(i.title ?? '') && seen.add(i.title ?? ''))
      .sort((a, b) => new Date(b.isoDate!).getTime() - new Date(a.isoDate!).getTime())
      .slice(0, 80)
    if (!items.length) return null
    const petrol: { value: number; outlet: string; at: number }[] = []
    const hsd: { value: number; outlet: string; at: number }[] = []
    const datedPetrol: { value: number; from: string; outlet: string; at: number }[] = []
    const datedHsd: { value: number; from: string; outlet: string; at: number }[] = []
    const hsdChanges: { value: number; outlet: string; at: number; from: string | null; joint?: boolean }[] = []
    const petrolChanges: typeof hsdChanges = []
    for (const i of items) {
      if (isFuelRoundup(i.title ?? '')) continue
      const outlet = (i.title ?? '').split(' - ').pop() ?? 'unknown'
      const found = extractFuelPrices(`${i.title ?? ''} ${i.contentSnippet ?? ''}`)
      const at = new Date(i.isoDate!).getTime()
      const from = effectiveDate(i.title ?? '', at)
      const change = pairChange(i.title ?? '')?.hsd ?? dieselChange(i.title ?? '')
      const joint = change ? null : jointChange(i.title ?? '')
      const petrolOwn = petrolChange(i.title ?? '')
      if (petrolOwn) petrolChanges.push({ value: petrolOwn, outlet, at, from })
      else if (joint && !NOT_A_NOTICE.test(i.title ?? '')) petrolChanges.push({ value: joint, outlet, at, from, joint: true })
      if (change) hsdChanges.push({ value: change, outlet, at, from })
      else if (joint) hsdChanges.push({ value: joint, outlet, at, from, joint: true })
      if (found.petrol && from) datedPetrol.push({ value: found.petrol, from, outlet, at })
      else if (found.petrol) petrol.push({ value: found.petrol, outlet, at })
      if (found.hsd && from) datedHsd.push({ value: found.hsd, from, outlet, at })
      else if (found.hsd) hsd.push({ value: found.hsd, outlet, at })
    }
    const now = Date.now()
    const allPetrol = [...petrol, ...datedPetrol]
    const allHsd = [...hsd, ...datedHsd]
    const nearPetrol = dropFarFromRecent(petrol, allPetrol)
    const nearHsd = dropFarFromRecent(hsd, allHsd)
    const p = petrolInForce(dropFarFromRecent(datedPetrol, allPetrol), nearPetrol, petrolChanges, now)
    if (p.next) logger.info({ next: p.next }, 'fuel: next petrol price announced')
    const newsHsd = levelInForce(datedFuel(dropRestated(dropFarFromRecent(datedHsd, allHsd)), now, nearHsd).current, agreedWithDay(nearHsd), now)
    const d = applyChanges(newerLevel(newsHsd, heldHsd), hsdChanges, now)
    return { petrol: p.current, hsd: d?.value, hsdFrom: d?.from, petrolNext: p.next }
  } catch (e) {
    logger.debug({ err: e }, 'fuel-from-news failed')
    return null
  }
}

/** '2026-12-05' -> '5 December' */
export const nextLabel = (ymd: string) => `${Number(ymd.slice(8, 10))} ${MONTHS[Number(ymd.slice(5, 7)) - 1]!.replace(/^./, (c) => c.toUpperCase())}`

/** The diesel level in force and the day it began, kept between runs. */
const HSD_KEY = 'zaviya:rates:fuel:hsd'

export async function collectRates(redis?: Redis): Promise<{ points: RatePoint[]; snapshots: RateSnapshot[] }> {
  const now = new Date().toISOString()
  const points: RatePoint[] = []
  const snapshots: RateSnapshot[] = []

  const heldRaw = await redis?.get(HSD_KEY).catch(() => null)
  const held = heldRaw ? (JSON.parse(heldRaw) as { value: number; from: string }) : null
  const [fx, open, spot, fuel] = await Promise.all([fetchMarketFx(), fetchOpenMarket(), fetchGoldSpot(), fetchFuelFromNews(held)])
  if (redis && fuel?.hsd && fuel.hsdFrom) await redis.set(HSD_KEY, JSON.stringify({ value: fuel.hsd, from: fuel.hsdFrom })).catch(() => undefined)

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
  const { points, snapshots } = await collectRates(redis)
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
