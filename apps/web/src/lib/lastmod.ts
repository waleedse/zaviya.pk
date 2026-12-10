/**
 * Sitemap <lastmod> helpers (10 Dec 2026). Google uses lastmod only when it is consistently and verifiably accurate,
 * so it must be the time the visible content really changed. `priceUpdatedAt` and Payload's `updatedAt` are bumped
 * by every daily price check even when the price is the same ("Last checked" on the page), which put 528 of 1,278
 * URLs on today's date in one batch. The honest signal is the price history: one row per real change.
 */

export interface PriceRow {
  date: string
  pricePkr: number
  /** phones keep one history per storage/RAM variant */
  variant?: string | null
}

const ms = (d: string) => Date.parse(d)

/**
 * ISO time of the last real price change: for each variant the date of the newest row whose price differs from the
 * row before it (or the first row, when the price never moved), then the newest across variants.
 * undefined when there is no history: the caller omits lastmod (better than a fake one).
 */
export function lastPriceChange(history: PriceRow[] | null | undefined): string | undefined {
  const groups = new Map<string, PriceRow[]>()
  for (const r of history ?? []) {
    if (!Number.isFinite(ms(r.date)) || !(r.pricePkr > 0)) continue
    const k = r.variant ?? ''
    const g = groups.get(k)
    if (g) g.push(r)
    else groups.set(k, [r])
  }
  let best: number | undefined
  for (const rows of groups.values()) {
    rows.sort((a, b) => ms(a.date) - ms(b.date))
    let changed = rows[0]!
    for (let i = 1; i < rows.length; i++) if (rows[i]!.pricePkr !== rows[i - 1]!.pricePkr) changed = rows[i]!
    const t = ms(changed.date)
    if (best === undefined || t > best) best = t
  }
  return best === undefined ? undefined : new Date(best).toISOString()
}

/** <lastmod> element for a product from its last real price change (epoch seconds, ms or ISO); '' (omitted) when unknown. The crawl time `updated_at` is never used. */
export function productLastmod(d: { price_changed_at?: number | string | null }): string {
  const v = d.price_changed_at
  const t = typeof v === 'number' ? new Date(v * (v < 1e12 ? 1000 : 1)) : v ? new Date(v) : null
  return t && !Number.isNaN(t.getTime()) ? `<lastmod>${t.toISOString()}</lastmod>` : ''
}

/** Newest of several ISO times; undefined when none is known */
export function newestOf(times: Iterable<string | null | undefined>): string | undefined {
  let best: number | undefined
  for (const t of times) {
    if (!t) continue
    const v = ms(t)
    if (Number.isFinite(v) && (best === undefined || v > best)) best = v
  }
  return best === undefined ? undefined : new Date(best).toISOString()
}
