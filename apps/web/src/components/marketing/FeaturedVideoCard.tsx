import { FEATURED_VIDEO, featuredVideoUrl } from '@/lib/featured-video'
import { cn } from '@/lib/utils'

/**
 * Lite click-to-play card: a lazy thumbnail with a fixed 16:9 box (no layout
 * shift, no YouTube iframe/JS on page load). Click opens the video on YouTube.
 */
export function FeaturedVideoCard({ locale, placement, className }: { locale: string; placement: string; className?: string }) {
  const v = FEATURED_VIDEO
  if (!v) return null
  const isUr = locale === 'ur'
  return (
    <a
      href={featuredVideoUrl(v, placement)}
      target="_blank"
      rel="noopener"
      className={cn('group block overflow-hidden rounded-[22px] border border-border bg-surface', className)}
      aria-label={`${v.title} (${v.channel}, YouTube)`}
    >
      <div className="relative aspect-video w-full bg-ink">
        {/* eslint-disable-next-line @next/next/no-img-element -- YouTube thumbnail, fixed 16:9 box */}
        <img
          src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
          alt=""
          width={480}
          height={360}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
          <span className="flex h-12 w-[68px] items-center justify-center rounded-2xl bg-[#ff0000] shadow-lg transition-transform group-hover:scale-110">
            <svg viewBox="0 0 24 24" className="h-6 w-6 fill-white">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>
        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-bold text-white" dir="ltr">
          {v.duration}
        </span>
      </div>
      <div className="p-4">
        <p className="eyebrow mb-1 text-fg-subtle">{isUr ? 'ہماری نئی ویڈیو' : 'New on Zaviya TV'}</p>
        <p className="font-display text-[15px] font-bold leading-snug group-hover:text-accent" dir="ltr">
          {v.title}
        </p>
        <p className="mt-2 text-[13px] font-bold text-[#cc0000]">{isUr ? 'یوٹیوب پر دیکھیں' : 'YouTube par dekhein'} ↗</p>
      </div>
    </a>
  )
}
