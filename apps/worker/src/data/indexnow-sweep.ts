/**
 * Announces every sitemap page whose lastmod changed to IndexNow. Until 22 Dec 2026 only indexable articles and
 * appliance pages were announced, so Bing and ChatGPT never heard about results, vacation, rate and fee pages.
 * The sitemap lastmod is the last real content change, so a page is sent once per change.
 */
export const SENT_KEY = 'indexnow:sent'
export const PER_PING = 100
/** Home and news sections change with every story: at most one announcement per 6 hours */
export const LISTING_GAP_MS = 6 * 3_600_000

type Request = <T>(method: string, path: string, body?: unknown, opts?: { timeoutMs?: number; retries?: number }) => Promise<T>
interface Kv {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<unknown>
}
/** url -> [lastmod sent, time sent] */
type Sent = Record<string, [string, number]>

export function parseSitemap(xml: string): { url: string; lastmod: string }[] {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].flatMap((m) => {
    const url = m[1]!.match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1]?.replace(/&amp;/g, '&')
    return url ? [{ url, lastmod: m[1]!.match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/)?.[1] ?? '' }] : []
  })
}

export function changedPages(pages: { url: string; lastmod: string }[], sent: Sent, now: number): { url: string; lastmod: string }[] {
  // Listings carry the newest story's time, the same value as the home page
  const newestStory = pages.find((p) => new URL(p.url).pathname === '/')?.lastmod
  return pages.filter(({ url, lastmod }) => {
    const last = sent[url]
    if (!last) return true
    if (last[0] === lastmod) return false
    return lastmod !== newestStory || now - last[1] >= LISTING_GAP_MS
  })
}

export async function runIndexNowSweep(deps: { request: Request; kv: Kv; sitemapUrl: string; fetchFn?: typeof fetch; now?: () => number }) {
  const res = await (deps.fetchFn ?? fetch)(deps.sitemapUrl, { signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`sitemap ${res.status}`)
  const pages = parseSitemap(await res.text())
  // An empty sitemap is a fault upstream; keep the state so the next run does not announce everything again
  if (!pages.length) throw new Error('sitemap has no urls')
  let sent: Sent = {}
  try {
    sent = JSON.parse((await deps.kv.get(SENT_KEY)) ?? '{}') as Sent
  } catch {}
  const now = (deps.now ?? Date.now)()
  const changed = changedPages(pages, sent, now)
  // Forget pages that left the sitemap
  const listed = new Set(pages.map((p) => p.url))
  const next: Sent = Object.fromEntries(Object.entries(sent).filter(([u]) => listed.has(u)))
  let announced = 0
  for (let i = 0; i < changed.length; i += PER_PING) {
    const batch = changed.slice(i, i + PER_PING)
    // Throws when the ping was not accepted: those pages stay unsent and go out on the next run
    await deps.request('POST', '/api/pipeline/indexnow', { urls: batch.map((p) => p.url) }, { retries: 1 })
    for (const p of batch) next[p.url] = [p.lastmod, now]
    await deps.kv.set(SENT_KEY, JSON.stringify(next))
    announced += batch.length
  }
  return { pages: pages.length, announced, urls: changed.slice(0, 20).map((p) => p.url) }
}
