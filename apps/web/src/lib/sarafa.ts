import type { Locale, RateTick } from '@zaviya/shared'

/**
 * Gold headline: the APGJSA Sarafa rate (what Pakistani searchers and news sites quote) when we hold a fresh one, else our
 * international-spot estimate. Pure functions, shared by the ticker, the gold page and the dated rate pages.
 *
 * The worker stores Sarafa rows in the same gold series as the spot estimate, told apart by `source`
 * ('APGJSA (Sarafa) via ProPakistani 10 Dec 2026 | https://...'; older hand-entered rows read 'APGJSA via Business Recorder 6 Dec 2026').
 */

export const SARAFA_MAX_AGE_DAYS = 2

export interface SarafaRow {
  value: number
  source: string
  observedAt: string
}

export const isSarafaSource = (source: string | null | undefined): boolean => /^\s*APGJSA/i.test(source ?? '')

const pktDay = (ms: number) => new Date(ms + 5 * 3_600_000).toISOString().slice(0, 10)
const dayNumber = (ymd: string) => Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86_400_000)

/** At most 2 Pakistan calendar days old (a rate of 8 Dec is still the headline on 10 Dec, not on 11 Dec). */
export function isFreshSarafa(observedAt: string, nowMs: number): boolean {
  const t = Date.parse(observedAt)
  if (!Number.isFinite(t) || t > nowMs + 3_600_000) return false
  return dayNumber(pktDay(nowMs)) - dayNumber(pktDay(t)) <= SARAFA_MAX_AGE_DAYS
}

/** 'APGJSA (Sarafa) via ProPakistani 10 Dec 2026 | https://x' -> { outlet: 'ProPakistani', url: 'https://x' } */
export function parseSarafaSource(source: string): { outlet?: string; url?: string } {
  const [text, ...rest] = source.split(' | ')
  const url = rest.join(' | ').trim()
  const outlet = text!.match(/\bvia\s+(.+?)(?:\s+\d{1,2}\s+[A-Za-z]{3,9}\.?(?:\s+\d{4})?)?(?:\s*\(.*\))?\s*$/i)?.[1]?.trim()
  return { outlet: outlet || undefined, url: /^https?:\/\//i.test(url) ? url : undefined }
}

/** Newest first. The latest fresh Sarafa row of a series, or null. Later rows of the same day do not count as a "previous" rate. */
export function latestFreshSarafa(rows: SarafaRow[], nowMs: number): { row: SarafaRow; previous?: SarafaRow } | null {
  const sorted = rows.filter((r) => isSarafaSource(r.source)).sort((a, b) => Date.parse(b.observedAt) - Date.parse(a.observedAt))
  const row = sorted[0]
  if (!row || !isFreshSarafa(row.observedAt, nowMs)) return null
  const previous = sorted.find((r) => pktDay(Date.parse(r.observedAt)) < pktDay(Date.parse(row.observedAt)))
  return { row, previous }
}

export const SARAFA_TICK_LABEL: [string, string] = ['Gold 24K (Sarafa) / tola', 'سونا 24 قیراط (صرافہ) / تولہ']

/**
 * The gold ticker entry. `spot` is the estimate tick (always present when the gold series has data), `sarafaRows` the
 * stored APGJSA rows. Fresh Sarafa row -> it is the headline and the estimate becomes the second line; otherwise `spot` as is.
 */
export function pickGoldTick(spot: RateTick, sarafaRows: SarafaRow[], nowMs: number, locale: Locale = 'en'): RateTick {
  const best = latestFreshSarafa(sarafaRows, nowMs)
  if (!best) return spot
  const { row, previous } = best
  const change = previous ? row.value - previous.value : 0
  const history = sarafaRows
    .filter((r) => isSarafaSource(r.source))
    .sort((a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt))
    .slice(-14)
    .map((r) => r.value)
  const src = parseSarafaSource(row.source)
  return {
    ...spot,
    label: SARAFA_TICK_LABEL[locale === 'ur' ? 1 : 0],
    value: row.value,
    unit: 'PKR/tola',
    change: Math.round(change * 100) / 100,
    changePct: previous?.value ? Math.round((change / previous.value) * 10_000) / 100 : 0,
    observedAt: row.observedAt,
    spark: history,
    sarafa: { asOf: row.observedAt, outlet: src.outlet, url: src.url, spotEstimate: spot.value },
  }
}

/** '10 Dec 2026' (PKT day) */
export function sarafaDateLabel(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'ur' ? 'ur-PK' : 'en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))
}

/** Headline label of the gold page: "Sarafa rate (APGJSA), 10 Dec 2026" */
export function sarafaHeadlineLabel(asOf: string, locale: Locale): string {
  return locale === 'ur' ? `صرافہ ریٹ (APGJSA)، ${sarafaDateLabel(asOf, locale)}` : `Sarafa rate (APGJSA), ${sarafaDateLabel(asOf, locale)}`
}

/** The page's "Source:" line when the headline is the Sarafa rate. */
export function sarafaSourceText(outlet: string | undefined, locale: Locale): string {
  return locale === 'ur'
    ? `صرافہ ریٹ: آل پاکستان جیمز اینڈ جیولرز صرافہ ایسوسی ایشن (APGJSA)${outlet ? `، بحوالہ ${outlet}` : ''}۔ بین الاقوامی اسپاٹ تخمینہ: gold-api.com کی قیمت مارکیٹ ریٹ پر روپے میں۔`
    : `Sarafa rate: All Pakistan Gems and Jewellers Sarafa Association (APGJSA)${outlet ? `, as reported by ${outlet}` : ''}. International spot estimate: gold-api.com price converted to PKR at the market exchange rate.`
}

const TOLA_GRAMS = 11.6638

export interface GoldTableRow {
  label: string
  values: Record<string, number | string>
}

/**
 * The karat table worked out from the headline Sarafa rate, so the table, the calculator and the headline show one number.
 * The stored rows come from the spot estimate (22 Dec 2026: headline Rs 381,636, table Rs 374,659). Rows without a karat stay as they are.
 */
export function goldTableFromHeadline(rows: GoldTableRow[], tola24k: number): GoldTableRow[] {
  return rows.map((row) => {
    const karat = Number(row.label.match(/\b(24|22|21|18)\s*(?:k|karat|carat|قیراط)/i)?.[1])
    if (!karat || !(tola24k > 0)) return row
    const tola = (tola24k * karat) / 24
    const fresh: Record<string, number> = { tola: Math.round(tola), '10g': Math.round((tola / TOLA_GRAMS) * 10), gram: Math.round(tola / TOLA_GRAMS) }
    return { ...row, values: Object.fromEntries(Object.entries(row.values).map(([k, v]) => [k, fresh[k] ?? v])) }
  })
}
