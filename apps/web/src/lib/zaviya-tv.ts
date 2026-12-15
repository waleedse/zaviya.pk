import { unstable_cache } from 'next/cache'
import { getPayloadClient } from './payload'
import { watchUrl, ZAVIYA_TV_CHANNEL_ID } from './zaviya-tv-urls'

/**
 * Zaviya TV documentaries on zaviya.pk (15 Dec 2026). The channel RSS feed is the proof a video is public; the
 * `youtube-videos` collection only adds admin overrides (hide, pin, tags). A video that is only in the collection is never shown.
 */

export const ZAVIYA_TV_FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${ZAVIYA_TV_CHANNEL_ID}`
const REVALIDATE_SECONDS = 1800

export type FeedVideo = { videoId: string; title: string; published: string; link: string }
export type ZaviyaTvVideo = { videoId: string; title: string; published: string; pinned: boolean; tags: string[] }
export type VideoRow = {
  videoId: string
  title?: string | null
  active?: boolean | null
  pinned?: boolean | null
  isShort?: boolean | null
  notShort?: boolean | null
  tags?: string | null
}
/** A feed video plus what the Short check said (true = Short). */
export type CheckedFeedVideo = FeedVideo & { autoShort: boolean }


const ID_RE = /^[A-Za-z0-9_-]{11}$/

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')
}

/** Parses the channel Atom feed. Never throws; bad entries are skipped. */
export function parseFeed(xml: string): FeedVideo[] {
  const out: FeedVideo[] = []
  try {
    for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
      const block = m[1]!
      const videoId = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(block)?.[1]?.trim()
      const title = /<title>([\s\S]*?)<\/title>/.exec(block)?.[1]
      if (!videoId || !ID_RE.test(videoId) || !title) continue
      const published = /<published>([^<]+)<\/published>/.exec(block)?.[1]?.trim() ?? ''
      const link = /<link[^>]*\bhref="([^"]+)"/.exec(block)?.[1] ?? watchUrl(videoId)
      out.push({ videoId, title: decodeXml(title).trim(), published, link: decodeXml(link) })
    }
  } catch {
    return []
  }
  return out
}

/** Cheap pre-filter: the feed link or title already says Short. */
export function looksLikeShort(v: Pick<FeedVideo, 'title' | 'link'>): boolean {
  return v.link.includes('/shorts/') || /#shorts?\b/i.test(v.title)
}

/**
 * The feed links Shorts as watch?v= too, so ask YouTube: /shorts/<id> answers 200 for a Short and redirects to /watch for a
 * long video. Any error counts as a long video (fail soft; the admin flags can still hide or force it).
 */
export async function detectShort(videoId: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const res = await fetchImpl(`https://www.youtube.com/shorts/${videoId}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
    })
    return res.status === 200
  } catch {
    return false
  }
}

export async function loadFeed(fetchImpl: typeof fetch = fetch): Promise<CheckedFeedVideo[]> {
  try {
    const res = await fetchImpl(ZAVIYA_TV_FEED, { next: { revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(8000) } as RequestInit)
    if (!res.ok) return []
    const entries = parseFeed(await res.text()).slice(0, 15)
    return await Promise.all(
      entries.map(async (e) => ({ ...e, autoShort: looksLikeShort(e) || (await detectShort(e.videoId, fetchImpl)) })),
    )
  } catch {
    return []
  }
}

const parseTags = (s?: string | null): string[] =>
  (s ?? '')
    .split(/[,\n]/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)

/**
 * Feed videos + admin rows. Hidden: active=false, isShort=true, or auto-detected Short unless notShort is ticked.
 * Pinned first, then newest. Rows with no feed entry are ignored.
 */
export function mergeVideos(feed: CheckedFeedVideo[], rows: VideoRow[]): ZaviyaTvVideo[] {
  const byId = new Map(rows.map((r) => [r.videoId, r]))
  const out: ZaviyaTvVideo[] = []
  for (const f of feed) {
    const row = byId.get(f.videoId)
    if (row?.active === false) continue
    if (row?.isShort) continue
    if (f.autoShort && !row?.notShort) continue
    out.push({
      videoId: f.videoId,
      title: row?.title?.trim() || f.title,
      published: f.published,
      pinned: Boolean(row?.pinned),
      tags: parseTags(row?.tags),
    })
  }
  return out.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.published.localeCompare(a.published))
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Picks `count` videos for a page. Topic hints (title, tags, category) are matched against the video tags; with no match it
 * is a pinned-weighted pick. Deterministic per path + hour, so ISR and hydration always agree.
 */
export function selectVideos(videos: ZaviyaTvVideo[], opts: { path: string; hints?: string[]; count: number; now?: Date }): ZaviyaTvVideo[] {
  const hour = Math.floor((opts.now ?? new Date()).getTime() / 3_600_000)
  const hint = (opts.hints ?? []).join(' ').toLowerCase().replace(/[-_]/g, ' ')
  const score = (v: ZaviyaTvVideo) => v.tags.filter((t) => hint.includes(t.replace(/[-_]/g, ' '))).length
  const pool = [...videos]
  const picked: ZaviyaTvVideo[] = []
  while (picked.length < opts.count && pool.length > 0) {
    const best = Math.max(...pool.map(score))
    const cands = best > 0 ? pool.filter((v) => score(v) === best) : pool
    // with no topic match, pinned videos get 3 tickets and the others 1
    const tickets = cands.flatMap((v) => (best === 0 && v.pinned ? [v, v, v] : [v]))
    const pick = tickets[hash(`${opts.path}|${hour}|${picked.length}`) % tickets.length]!
    picked.push(pick)
    pool.splice(pool.indexOf(pick), 1)
  }
  return picked
}

async function loadRows(): Promise<VideoRow[]> {
  try {
    const payload = await getPayloadClient()
    const res = await payload.find({ collection: 'youtube-videos', limit: 500, depth: 0, pagination: false })
    return res.docs as unknown as VideoRow[]
  } catch {
    return []
  }
}

const cachedFeed = unstable_cache(() => loadFeed(), ['zaviya-tv-feed'], { revalidate: REVALIDATE_SECONDS })
const cachedRows = unstable_cache(loadRows, ['zaviya-tv-rows'], { revalidate: 600 })

/** Videos to show, or [] on any failure. */
export async function getZaviyaTvVideos(): Promise<ZaviyaTvVideo[]> {
  try {
    const [feed, rows] = await Promise.all([cachedFeed(), cachedRows()])
    return mergeVideos(feed, rows)
  } catch {
    return []
  }
}

export async function pickZaviyaTv(opts: { path: string; hints?: string[]; count: number }): Promise<ZaviyaTvVideo[]> {
  return selectVideos(await getZaviyaTvVideos(), opts)
}
