/**
 * "Gone" stories (SEO reset 2, 12 Dec 2026). An article with `seo.gone` answers HTTP 410 on its en and /ur/ URL.
 *
 * A Next.js page cannot set its own status (notFound() is 404 only), so src/proxy.ts answers 410 before the page renders.
 * The proxy knows the gone slugs from /api/gone-slugs, cached in memory for 10 minutes (one cheap query per process per
 * 10 minutes, nothing per request). No Payload or database import here: the proxy must stay light.
 */
import type { Locale } from '@zaviya/shared'

export const GONE_TTL_MS = 10 * 60_000
const RETRY_AFTER_FAIL_MS = 60_000

export type GoneSlugs = { en: string[]; ur: string[] }

/** "/pakistan/some-slug" or "/ur/pakistan/some-slug" -> locale and slug; anything else (tools, hubs, assets) is not an article URL. */
export function articlePathParts(pathname: string): { locale: Locale; slug: string }[] {
  const parts = pathname.replace(/\/+$/, '').split('/').slice(1)
  const safe = (s: string) => {
    try {
      return decodeURIComponent(s)
    } catch {
      return s
    }
  }
  if (parts.length === 3 && parts[0] === 'ur') return [{ locale: 'ur', slug: safe(parts[2]!) }]
  if (parts.length === 2) return [{ locale: 'en', slug: safe(parts[1]!) }]
  return []
}

export class GoneCache {
  private en = new Set<string>()
  private ur = new Set<string>()
  private expires = 0
  private inflight: Promise<void> | null = null

  constructor(
    private load: () => Promise<GoneSlugs>,
    private now: () => number = Date.now,
    private ttl = GONE_TTL_MS,
  ) {}

  private async refresh(): Promise<void> {
    try {
      const d = await this.load()
      this.en = new Set(d.en)
      this.ur = new Set(d.ur)
      this.expires = this.now() + this.ttl
    } catch {
      // Keep serving the last known set (empty at first): a failed lookup must never take pages down. Try again in a minute.
      this.expires = this.now() + RETRY_AFTER_FAIL_MS
    } finally {
      this.inflight = null
    }
  }

  async isGone(pathname: string): Promise<Locale | null> {
    const candidates = articlePathParts(pathname)
    if (!candidates.length) return null
    if (this.now() >= this.expires) {
      this.inflight ??= this.refresh()
      await this.inflight
    }
    for (const c of candidates) if ((c.locale === 'ur' ? this.ur : this.en).has(c.slug)) return c.locale
    return null
  }
}

async function loadFromApp(): Promise<GoneSlugs> {
  const port = process.env.PORT ?? '3000'
  const res = await fetch(`http://127.0.0.1:${port}/api/gone-slugs`, { signal: AbortSignal.timeout(5000), cache: 'no-store' })
  if (!res.ok) throw new Error(`gone-slugs ${res.status}`)
  return (await res.json()) as GoneSlugs
}

export const goneCache = new GoneCache(loadFromApp)

const TOOLS: [string, string, string][] = [
  ['/petrol-price-today-pakistan', 'Petrol price today', 'پیٹرول کی قیمت'],
  ['/gold-rate-today-pakistan', 'Gold rate today', 'سونے کا ریٹ'],
  ['/results', 'Board results', 'بورڈ نتائج'],
  ['/namaz-timings', 'Namaz timings', 'نماز کے اوقات'],
  ['/passport-fee-pakistan', 'Passport fee', 'پاسپورٹ فیس'],
]

/** A small, useful 410 page: what happened and where to go next. */
export function goneHtml(locale: Locale): string {
  const ur = locale === 'ur'
  const p = ur ? '/ur' : ''
  const link = (href: string, label: string) => `<li><a href="${href}">${label}</a></li>`
  const title = ur ? 'یہ خبر ہٹا دی گئی ہے' : 'This story was removed'
  const lead = ur ? 'یہ خبر اب زاویہ پر دستیاب نہیں۔ یہ صفحات دیکھیں:' : 'This story is no longer on Zaviya. Try these instead:'
  const items = [
    link(p || '/', ur ? 'ہوم' : 'Home'),
    link(`${p}/latest`, ur ? 'تازہ ترین' : 'Latest news'),
    ...TOOLS.map(([href, en, u]) => link(ur ? `/ur${href}` : href, ur ? u : en)),
  ].join('')
  return `<!doctype html><html lang="${ur ? 'ur' : 'en'}" dir="${ur ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Zaviya</title></head><body style="font-family:system-ui,sans-serif;max-width:40rem;margin:3rem auto;padding:0 1rem;line-height:1.6"><h1>${title}</h1><p>${lead}</p><ul>${items}</ul></body></html>`
}

export function goneResponse(locale: Locale): Response {
  return new Response(goneHtml(locale), {
    status: 410,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=600' },
  })
}
