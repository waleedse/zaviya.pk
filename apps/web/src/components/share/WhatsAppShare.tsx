import type { Locale } from '@zaviya/shared'
import { absoluteUrl } from '@/lib/seo'
import { shareText } from '@/lib/share-text'

const WA_PATH =
  'M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 2.4 1 2.9.8 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z'

/** The wa.me link: short fact line, brand, then the page URL tagged so the visit counts as source "whatsapp" (classifySource). */
export function whatsappShareHref(fact: string, path: string): string {
  const url = absoluteUrl(path)
  const tagged = `${url}${url.includes('?') ? '&' : '?'}utm_source=whatsapp&utm_medium=share`
  return `https://wa.me/?text=${encodeURIComponent(shareText(fact, tagged))}`
}

/**
 * One-tap WhatsApp share, a plain server-rendered link (no JS). People forward our pages on WhatsApp
 * (about 70% of result-day views had no referrer), and utm_source=whatsapp makes those visits measurable.
 */
export function WhatsAppShare({ fact, path, locale = 'en', className }: { fact: string; path: string; locale?: Locale; className?: string }) {
  return (
    <a
      href={whatsappShareHref(fact, path)}
      target="_blank"
      rel="noopener noreferrer"
      className={`mt-4 inline-flex items-center gap-2 rounded-full bg-[#128c4a] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#0f7a40] ${className ?? ''}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
        <path d={WA_PATH} />
      </svg>
      {locale === 'ur' ? 'واٹس ایپ پر شیئر کریں' : 'WhatsApp par share karein'}
    </a>
  )
}
