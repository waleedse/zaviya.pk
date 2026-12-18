import { logger } from '../logger.js'
import { ZAVIYA_USER_AGENT } from '../ingest/extract.js'
import { extractOgImage } from './reference.js'

/**
 * News hero = the real photo from the source article (owner decision 19 Dec 2026: licence risk is the owner's, news
 * outlets need no licence in Pakistan). Tries each source article's og:image / twitter:image, official sources
 * (PID, ISPR, *.gov.pk) first. Logos, default share images and anything under MIN_WIDTH are rejected.
 */
export const MIN_SOURCE_PHOTO_WIDTH = 600
const MAX_BYTES = 8 * 1024 * 1024
const MIN_BYTES = 15_000
const MAX_ITEMS = 4

export interface SourcePhotoItem {
  url: string
  source: { name: string; trustTier: 1 | 2 | 3 }
}

export interface SourcePhoto {
  bytes: Buffer
  mime: string
  width: number
  height: number
  imageUrl: string
  pageUrl: string
  outlet: string
  credit: string
}

/** Decoded pixel size from the file header (JPEG, PNG, WebP); null when unreadable */
export function imageSize(b: Buffer): { width: number; height: number } | null {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue }
      const marker = b[i + 1]!
      if (marker === 0xff) { i++; continue }
      if (marker >= 0xd0 && marker <= 0xd9) { i += 2; continue }
      const len = b.readUInt16BE(i + 2)
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) }
      }
      i += 2 + len
    }
    return null
  }
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16)
    if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
    if (kind === 'VP8L') {
      const v = b.readUInt32LE(21)
      return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 }
    }
    if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 }
  }
  return null
}

const BAD_NAME = /(^|[\/_.-])(logo|default|placeholder|sprite|favicon|icon|avatar|blank|no[-_]?image|share[-_]?(image|default)|social[-_]?(default|share)|fallback|brand)([\/_.\-0-9]|$)/i

/** Logo / default share image / placeholder, judged from the URL alone */
export function looksLikeGenericImage(imageUrl: string): boolean {
  try {
    const u = new URL(imageUrl)
    return BAD_NAME.test(u.pathname) || /\.(svg|gif|ico)$/i.test(u.pathname)
  } catch {
    return true
  }
}

const OFFICIAL_HOST = /(^|\.)(pid\.gov\.pk|ispr\.gov\.pk|[a-z0-9-]+\.gov\.pk|gov\.pk)$/i

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
}

/** Official handouts first (PID, ISPR, *.gov.pk), then the higher trust tier, then source order */
export function orderSourceItems<T extends SourcePhotoItem>(items: T[]): T[] {
  const rank = (it: T) => (OFFICIAL_HOST.test(hostOf(it.url)) ? 0 : it.source.trustTier)
  return items.map((it, i) => ({ it, i })).sort((a, b) => rank(a.it) - rank(b.it) || a.i - b.i).map((x) => x.it)
}

async function getImage(url: string, f: typeof fetch): Promise<{ data: Buffer; mime: string } | null> {
  const res = await f(url, { headers: { 'User-Agent': ZAVIYA_USER_AGENT }, redirect: 'follow', signal: AbortSignal.timeout(12_000) })
  const mime = res.headers.get('content-type')?.split(';')[0]?.trim() ?? ''
  if (!res.ok || !/^image\/(jpeg|png|webp)$/.test(mime)) return null
  const data = Buffer.from(await res.arrayBuffer())
  if (data.length < MIN_BYTES || data.length > MAX_BYTES) return null
  return { data, mime }
}

async function ogOf(pageUrl: string, f: typeof fetch): Promise<string | null> {
  const page = await f(pageUrl, { headers: { 'User-Agent': ZAVIYA_USER_AGENT }, redirect: 'follow', signal: AbortSignal.timeout(10_000) })
  if (!page.ok) return null
  return extractOgImage((await page.text()).slice(0, 300_000), page.url || pageUrl)
}

export async function findSourcePhoto(
  items: SourcePhotoItem[],
  opts: { fetchImpl?: typeof fetch; minWidth?: number } = {},
): Promise<SourcePhoto | null> {
  const f = opts.fetchImpl ?? fetch
  const minWidth = opts.minWidth ?? MIN_SOURCE_PHOTO_WIDTH
  const homeOg = new Map<string, string | null>()
  const seen = new Set<string>()
  for (const item of orderSourceItems(items).slice(0, MAX_ITEMS)) {
    try {
      if (!/^https?:\/\//.test(item.url)) continue
      const imageUrl = await ogOf(item.url, f)
      if (!imageUrl || seen.has(imageUrl)) continue
      seen.add(imageUrl)
      if (looksLikeGenericImage(imageUrl)) { logger.debug({ imageUrl }, 'source photo: generic image name, skipped'); continue }
      // The outlet's home page share image is its default card, not this story's photo
      const origin = new URL(item.url).origin
      if (!homeOg.has(origin)) homeOg.set(origin, await ogOf(origin + '/', f).catch(() => null))
      if (homeOg.get(origin) === imageUrl) { logger.debug({ imageUrl }, 'source photo: same as outlet home page, skipped'); continue }
      const img = await getImage(imageUrl, f)
      if (!img) continue
      const size = imageSize(img.data)
      if (!size || size.width < minWidth || size.width < size.height * 0.8) { logger.debug({ imageUrl, size }, 'source photo: too small or portrait, skipped'); continue }
      return { bytes: img.data, mime: img.mime, ...size, imageUrl, pageUrl: item.url, outlet: item.source.name, credit: `Photo: ${item.source.name}` }
    } catch (e) {
      logger.debug({ url: item.url, err: e instanceof Error ? e.message : e }, 'source photo lookup failed')
    }
  }
  return null
}
