'use client'

import type { Locale } from '@zaviya/shared'
import { trackShare } from '@/components/article/ShareBar'
import { thumbUrl, watchUrl, ZAVIYA_TV_CHANNEL_URL } from '@/lib/zaviya-tv-urls'

export type TvCard = { videoId: string; title: string }

/**
 * Zaviya TV documentaries (15 Dec 2026). Each card is one plain link to YouTube in a new tab: no iframe, no YouTube script.
 * The click is counted first-party (zaviya_share_clicks, source 'youtube_video_click') with a beacon that survives the new tab.
 * The videos are chosen on the server, so there is nothing random here and no hydration mismatch.
 */
export function ZaviyaTvVideos({ videos, locale, path }: { videos: TvCard[]; locale: Locale; path: string }) {
  if (videos.length === 0) return null
  const isUr = locale === 'ur'
  return (
    <aside className="my-8" aria-label="Zaviya TV">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">{isUr ? 'زویا ٹی وی پر دیکھیں' : 'Watch on Zaviya TV'}</h2>
        <a href={ZAVIYA_TV_CHANNEL_URL} target="_blank" rel="noopener" className="text-sm font-bold text-accent hover:underline">
          Zaviya TV
        </a>
      </div>
      <div className={videos.length > 1 ? 'grid gap-4 sm:grid-cols-2' : 'max-w-xl'}>
        {videos.map((v) => (
          <a
            key={v.videoId}
            href={watchUrl(v.videoId)}
            target="_blank"
            rel="noopener"
            onClick={() => trackShare('youtube_video', path)}
            className="group block overflow-hidden rounded-[22px] border border-border bg-surface"
          >
            <span className="relative block aspect-video bg-surface-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbUrl(v.videoId)}
                alt=""
                width={480}
                height={360}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/70 text-white transition group-hover:scale-105">
                  <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </span>
            </span>
            <span className="block p-3">
              <span className="block text-xs font-bold uppercase tracking-wide text-fg-muted">Zaviya TV</span>
              <span className="mt-1 block font-bold leading-snug">{v.title}</span>
            </span>
          </a>
        ))}
      </div>
    </aside>
  )
}
