import type { Locale } from '@zaviya/shared'
import { pickZaviyaTv } from '@/lib/zaviya-tv'
import { ZaviyaTvVideos } from './ZaviyaTvVideos'

/** Server side: picks the videos (topic match, else pinned-weighted, stable per path and hour) and renders nothing on any failure. */
export async function ZaviyaTvSlot({ locale, path, hints, count = 1 }: { locale: Locale; path: string; hints?: string[]; count?: number }) {
  try {
    const picked = await pickZaviyaTv({ path, hints, count })
    return <ZaviyaTvVideos videos={picked.map((v) => ({ videoId: v.videoId, title: v.title }))} locale={locale} path={path} />
  } catch {
    return null
  }
}
