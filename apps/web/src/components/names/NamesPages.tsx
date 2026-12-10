import Link from 'next/link'
import { Baby } from 'lucide-react'
import type { FAQ, Locale } from '@zaviya/shared'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { localePath } from '@/lib/i18n'
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/seo'
import { namesPath, nameBySlug, type NameEntry, type Loaded } from '@/lib/baby-names-data'
import { quranUrl, roleText, SOURCE_LINKS, UI, wiktionaryUrl, type PageText } from '@/lib/baby-names-text'

/** Server-rendered pages for the baby-names section: plain HTML tables and <details> FAQs, no client JS. */

const COLOR = '#c2410c'

type Crumb = { label: string; href?: string }

function Faqs({ faqs, locale }: { faqs: FAQ[]; locale: Locale }) {
  return (
    <section className="my-10 max-w-[860px]">
      <h2 className="mb-4 font-display text-h2 font-extrabold">{locale === 'ur' ? 'قارئین کے سوالات' : 'Questions readers ask'}</h2>
      <div className="space-y-2.5">
        {faqs.map((f, i) => (
          <details key={i} open={i === 0} className="rounded-2xl border border-border bg-surface px-5 py-3">
            <summary className="cursor-pointer text-[1.05rem] font-bold">{f.q}</summary>
            <p className="mt-2 leading-relaxed">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

function Credits({ locale, generatedOn }: { locale: Locale; generatedOn: string }) {
  const u = UI[locale]
  return (
    <section className="my-10 max-w-[860px] text-sm text-fg-muted">
      <h2 className="mb-2 font-display text-lg font-extrabold text-fg">{u.sources}</h2>
      <p>{u.sourceNote}</p>
      <ul className="mt-2 list-disc ps-5">
        {Object.values(SOURCE_LINKS).map((s) => (
          <li key={s.name}>
            <a href={s.url} rel="noopener nofollow" className="underline">
              {s.name}
            </a>{' '}
            ({s.licence})
          </li>
        ))}
      </ul>
      <p className="mt-2">
        {u.updated}: {generatedOn}
      </p>
    </section>
  )
}

function Refs({ n, max = 3 }: { n: NameEntry; max?: number }) {
  if (!n.quran) return <>{UI.en.none}</>
  return (
    <>
      {n.quran.refs.slice(0, max).map((r, i) => (
        <span key={r}>
          {i > 0 && ', '}
          <a href={quranUrl(r)} rel="noopener nofollow" className="underline">
            {r}
          </a>
        </span>
      ))}
    </>
  )
}

export function NameTable({ rows, locale, quranMode = false }: { rows: NameEntry[]; locale: Locale; quranMode?: boolean }) {
  const u = UI[locale]
  const showUrdu = rows.some((r) => r.urdu)
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start text-[0.95rem]">
        <thead>
          <tr className="border-b border-border text-fg-muted">
            <th scope="col" className="py-2 pe-4 text-start">{u.name}</th>
            <th scope="col" className="py-2 pe-4 text-start">{u.arabic}</th>
            <th scope="col" className="py-2 pe-4 text-start">{u.usedFor}</th>
            {showUrdu && <th scope="col" className="py-2 pe-4 text-start">{u.urdu}</th>}
            <th scope="col" className="py-2 pe-4 text-start">{quranMode ? u.who : u.meaning}</th>
            <th scope="col" className="py-2 text-start">{u.quranCol}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((n) => (
            <tr key={`${n.slug}-${n.gender}`} className="border-b border-border/60 align-top">
              <th scope="row" className="py-2 pe-4 text-start font-bold">
                {nameBySlug(n.slug) ? (
                  <Link href={localePath(locale, namesPath.name(n.slug))} className="hover:text-accent hover:underline">
                    {n.name}
                  </Link>
                ) : (
                  n.name
                )}
                {n.variants.length > 0 && <span className="block text-xs font-normal text-fg-muted">{n.variants.join(', ')}</span>}
              </th>
              <td lang="ar" dir="rtl" className="py-2 pe-4 font-urdu-sans text-xl">{n.arabic}</td>
              <td className="py-2 pe-4">{n.gender === 'both' ? u.both : n.gender === 'girl' ? u.girl : u.boy}</td>
              {showUrdu && (
                <td lang="ur" dir="rtl" className="py-2 pe-4 font-urdu-sans text-xl">{n.urdu || u.none}</td>
              )}
              <td className="py-2 pe-4">
                {n.meaning ?? roleText(locale, n.quran?.role)}
                {quranMode && n.quran && (
                  <span className="block text-xs text-fg-muted">
                    {n.quran.kind === 'name' ? u.nameKind : u.wordKind} · {n.quran.count} {u.times}
                  </span>
                )}
              </td>
              <td className="py-2">
                <Refs n={n} />
                {quranMode && n.quran && n.quran.count > 3 && ` (+${n.quran.count - 3})`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LetterNav({ locale, l, gender, current }: { locale: Locale; l: Loaded; gender: 'boy' | 'girl'; current?: string }) {
  const letters = [...l.letters[gender].keys()].sort()
  if (!letters.length) return null
  const u = UI[locale]
  return (
    <nav aria-label={u.byLetter} className="my-6">
      <h2 className="mb-2 font-display text-lg font-extrabold">{u.byLetter}</h2>
      <ul className="flex flex-wrap gap-2">
        {letters.map((x) => (
          <li key={x}>
            <Link
              href={localePath(locale, namesPath.letter(gender, x))}
              aria-current={x === current ? 'page' : undefined}
              className={`inline-block min-w-9 rounded-lg border border-border px-3 py-1 text-center font-bold hover:border-accent ${x === current ? 'bg-accent text-white' : 'bg-surface'}`}
            >
              {x}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Shell({
  locale,
  text,
  crumbs,
  selfPath,
  faqs,
  generatedOn,
  stats,
  children,
}: {
  locale: Locale
  text: PageText
  crumbs: Crumb[]
  /** URL path of this page: the last breadcrumb in the JSON-LD (the visible one is plain text) */
  selfPath: string
  faqs: FAQ[]
  generatedOn: string
  stats?: { label: string; value: React.ReactNode }[]
  children: React.ReactNode
}) {
  const ld = [
    breadcrumbJsonLd(crumbs.map((c) => ({ name: c.label, url: c.href ?? selfPath }))),
    faqJsonLd(faqs),
  ]
  return (
    <div className="pb-10">
      <JsonLd data={ld} />
      <PageHero title={text.h1} description={<span className="block max-w-[70ch]">{text.intro}</span>} crumbs={crumbs.map((c, i) => (i === crumbs.length - 1 ? { label: c.label } : c))} icon={Baby} color={COLOR} stats={stats} />
      <div className="container-wide mt-8">
        {children}
        <Faqs faqs={faqs} locale={locale} />
        <Credits locale={locale} generatedOn={generatedOn} />
      </div>
    </div>
  )
}

const baseCrumbs = (locale: Locale): Crumb[] => [
  { label: UI[locale].home, href: localePath(locale, '/') },
  { label: UI[locale].names, href: localePath(locale, namesPath.hub()) },
]

export function HubPage({ locale, l, text, faqs }: { locale: Locale; l: Loaded; text: PageText; faqs: FAQ[] }) {
  const u = UI[locale]
  const crumbs = [baseCrumbs(locale)[0]!, { label: u.names, href: localePath(locale, namesPath.hub()) }]
  const cards = [
    { href: namesPath.gender('boy'), label: u.boys, n: l.boys.length },
    { href: namesPath.gender('girl'), label: u.girls, n: l.girls.length },
    { href: namesPath.quran(), label: u.quran, n: l.quran.length },
  ]
  return (
    <Shell locale={locale} text={text} crumbs={crumbs} selfPath={localePath(locale, namesPath.hub())} faqs={faqs} generatedOn={l.generatedOn}>
      <ul className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <li key={c.href}>
            <Link href={localePath(locale, c.href)} className="block rounded-2xl border border-border bg-surface p-5 hover:border-accent">
              <span className="block font-display text-xl font-extrabold">{c.label}</span>
              <span className="text-fg-muted">{c.n}</span>
            </Link>
          </li>
        ))}
      </ul>
      {(['boy', 'girl'] as const).map((g) => (
        <LetterNav key={g} locale={locale} l={l} gender={g} />
      ))}
    </Shell>
  )
}

export function ListPage({
  locale,
  l,
  text,
  faqs,
  rows,
  gender,
  letter,
  quranMode,
  crumbTail,
  selfPath,
}: {
  locale: Locale
  l: Loaded
  text: PageText
  faqs: FAQ[]
  rows: NameEntry[]
  gender?: 'boy' | 'girl'
  letter?: string
  quranMode?: boolean
  crumbTail: Crumb[]
  selfPath: string
}) {
  return (
    <Shell locale={locale} text={text} crumbs={[...baseCrumbs(locale), ...crumbTail]} selfPath={selfPath} faqs={faqs} generatedOn={l.generatedOn}>
      {gender && <LetterNav locale={locale} l={l} gender={gender} current={letter} />}
      <NameTable rows={rows} locale={locale} quranMode={quranMode} />
    </Shell>
  )
}

export function NamePage({ locale, l, n, text, faqs }: { locale: Locale; l: Loaded; n: NameEntry; text: PageText; faqs: FAQ[] }) {
  const u = UI[locale]
  const g = n.gender === 'girl' ? 'girl' : 'boy'
  const genderCrumb = { label: g === 'girl' ? u.girls : u.boys, href: localePath(locale, namesPath.gender(g)) }
  const letter = n.name.charAt(0).toUpperCase()
  const related = (g === 'girl' ? l.girls : l.boys).filter((x) => x.slug !== n.slug && x.name.charAt(0).toUpperCase() === letter && l.withPage.includes(x)).slice(0, 8)
  const rows: [string, React.ReactNode][] = [
    [u.arabic, <span key="a" lang="ar" dir="rtl" className="font-urdu-sans text-2xl">{n.arabic}</span>],
  ]
  if (n.urdu) rows.push([u.urdu, <span key="u" lang="ur" dir="rtl" className="font-urdu-sans text-2xl">{n.urdu}</span>])
  rows.push([u.gender, n.gender === 'both' ? u.both : g === 'girl' ? u.girl : u.boy])
  if (n.variants.length) rows.push([u.otherSpellings, n.variants.join(', ')])
  if (n.romanization) rows.push([u.transliteration, <span key="r" dir="ltr">{n.romanization}</span>])
  if (n.meaning && n.meaningSource) rows.push([u.meaningFrom, <a key="m" href={wiktionaryUrl(n.arabic.replace(/[ً-ْٰ]/g, ''))} rel="noopener nofollow" className="underline">{u.src[n.meaningSource]}</a>])
  if (n.quran) {
    rows.push([u.mentions, `${n.quran.count} ${u.times} (${n.quran.kind === 'name' ? u.nameKind : u.wordKind})`])
    rows.push([u.quranRefs, <Refs key="q" n={n} max={6} />])
    if (n.quran.role) rows.push([u.who, roleText(locale, n.quran.role)])
  }
  rows.push([u.origin, n.origin])
  return (
    <Shell locale={locale} text={text} crumbs={[...baseCrumbs(locale), genderCrumb, { label: n.name, href: localePath(locale, namesPath.name(n.slug)) }]} selfPath={localePath(locale, namesPath.name(n.slug))} faqs={faqs} generatedOn={l.generatedOn}>
      <h2 className="mb-3 font-display text-h2 font-extrabold">{u.details}</h2>
      <dl className="grid max-w-[720px] grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-4 gap-y-2 border-t border-border pt-3">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-fg-muted">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 font-display text-lg font-extrabold">{u.related}</h2>
          <ul className="flex flex-wrap gap-2">
            {related.map((r) => (
              <li key={r.slug}>
                <Link href={localePath(locale, namesPath.name(r.slug))} className="inline-block rounded-lg border border-border bg-surface px-3 py-1 hover:border-accent">
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Shell>
  )
}
