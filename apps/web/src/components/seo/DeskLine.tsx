import Link from 'next/link'
import type { Locale } from '@zaviya/shared'
import { localePath } from '@/lib/i18n'

const fmt = (d: string, locale: Locale) =>
  new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString(locale === 'ur' ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/**
 * Visible E-E-A-T line under the h1 (8 Dec 2026 SEO audit: no visible author or updated date on tool pages):
 * "Updated 16 November 2026 · Checked by Zaviya Desk against <official source>". `date` is the page's own data date
 * (asOf / readOn / updatedAt), never today's date.
 */
export function DeskLine({ date, source, locale = 'en' }: { date: string; source: string; locale?: Locale }) {
  const href = localePath(locale, '/author/zaviya-desk')
  const desk = locale === 'ur' ? 'زاویہ ڈیسک' : 'Zaviya Desk'
  return (
    <p className="max-w-[720px] text-sm text-fg-muted">
      {locale === 'ur' ? 'اپڈیٹ' : 'Updated'} <time dateTime={date.slice(0, 10)}>{fmt(date, locale)}</time> · {locale === 'ur' ? 'جانچ' : 'Checked by'}{' '}
      <Link href={href} className="font-semibold underline">
        {desk}
      </Link>{' '}
      {locale === 'ur' ? `بمقابلہ ${source}` : `against ${source}`}
    </p>
  )
}
