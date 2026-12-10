import Link from 'next/link'
import type { Locale } from '@zaviya/shared'
import { hasOwnPage, namesPath, type NameEntry } from '@/lib/baby-names-data'
import { UI } from '@/lib/baby-names-text'
import { localePath } from '@/lib/i18n'

/** Card for one sourced name (site search). The meaning is the source's wording; the full row with its source is on the name's page or list. */
export function NameCard({ n, locale }: { n: NameEntry; locale: Locale }) {
  const u = UI[locale]
  const href = localePath(locale, hasOwnPage(n) ? namesPath.name(n.slug) : namesPath.gender(n.gender === 'girl' ? 'girl' : 'boy'))
  return (
    <Link href={href} className="flex w-full flex-col gap-1.5 rounded-2xl border-[1.5px] border-orange-100 bg-surface p-4 text-start hover:border-orange-500 dark:border-border">
      <span className="flex items-center justify-between gap-2">
        <b className="font-display text-xl">{n.name}</b>
        <span dir="rtl" lang="ar" className="font-urdu-sans text-xl leading-[1.6] text-orange-800 dark:text-orange-300">
          {n.arabic}
        </span>
      </span>
      {n.meaning && <span className="block text-sm text-fg-muted">{n.meaning}</span>}
      <span className="flex items-center gap-2 text-xs text-fg-subtle">
        {u.usedFor}: {n.gender === 'both' ? u.both : n.gender === 'girl' ? u.girl : u.boy}
        {n.quran && <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{locale === 'ur' ? 'قرآنی' : 'QURAN'}</span>}
      </span>
    </Link>
  )
}
