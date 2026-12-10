import { notFound } from 'next/navigation'
import type { FAQ, Locale } from '@zaviya/shared'
import { parseLocale } from '@/lib/locale'
import { localePath } from '@/lib/i18n'
import { buildPageMetadata } from '@/lib/seo'
import { namesPath, names, nameBySlug, parseLetterSlug, RESERVED_SLUGS, namesLastmod, type NameEntry } from '@/lib/baby-names-data'
import { genderText, hubText, letterText, listFaqs, nameText, quranText, roleText, UI, type Gender, type PageText } from '@/lib/baby-names-text'
import { HubPage, ListPage, NamePage } from '@/components/names/NamesPages'

/** Route glue for /baby-names/**: metadata and the page for each route, shared by the thin app/ route files. */

type P<T = object> = { params: Promise<{ locale: string } & T> }

const meta = (locale: Locale, text: PageText, path: string) =>
  buildPageMetadata({
    locale,
    title: text.title,
    description: text.description,
    enPath: path,
    urPath: `/ur${path}`,
    absoluteTitle: true,
    modifiedTime: namesLastmod(),
  })

const hubCounts = () => {
  const l = names()
  return { boys: l.boys.length, girls: l.girls.length, quran: l.quran.length }
}

export async function hubMetadata({ params }: P) {
  return meta(parseLocale((await params).locale), hubText(parseLocale((await params).locale), hubCounts()), namesPath.hub())
}
export async function HubRoute({ params }: P) {
  const locale = parseLocale((await params).locale)
  return <HubPage locale={locale} l={names()} text={hubText(locale, hubCounts())} faqs={listFaqs(locale, 'hub')} />
}

const genderText2 = (locale: Locale, g: Gender) => {
  const l = names()
  const rows = g === 'boy' ? l.boys : l.girls
  return { rows, text: genderText(locale, g, rows.length, rows, l.letters[g].size) }
}
export const genderMetadata = (g: Gender) =>
  async function metadata({ params }: P) {
    const locale = parseLocale((await params).locale)
    return meta(locale, genderText2(locale, g).text, namesPath.gender(g))
  }
export const GenderRoute = (g: Gender) =>
  async function Route({ params }: P) {
    const locale = parseLocale((await params).locale)
    const { rows, text } = genderText2(locale, g)
    return (
      <ListPage locale={locale} l={names()} text={text} faqs={listFaqs(locale, g === 'boy' ? 'boys' : 'girls')} rows={rows} gender={g} selfPath={localePath(locale, namesPath.gender(g))} crumbTail={[{ label: g === 'boy' ? UI[locale].boys : UI[locale].girls }]} />
    )
  }

const letterData = (locale: Locale, g: Gender, slug: string) => {
  const letter = parseLetterSlug(slug)
  const rows = letter ? names().letters[g].get(letter) : undefined
  if (!letter || !rows) notFound()
  return { letter, rows, text: letterText(locale, g, letter, rows.length, rows) }
}
export const letterMetadata = (g: Gender) =>
  async function metadata({ params }: P<{ letter: string }>) {
    const p = await params
    const locale = parseLocale(p.locale)
    const { letter, text } = letterData(locale, g, p.letter)
    return meta(locale, text, namesPath.letter(g, letter))
  }
export const LetterRoute = (g: Gender) =>
  async function Route({ params }: P<{ letter: string }>) {
    const p = await params
    const locale = parseLocale(p.locale)
    const { letter, rows, text } = letterData(locale, g, p.letter)
    const u = UI[locale]
    return (
      <ListPage
        locale={locale}
        l={names()}
        text={text}
        faqs={listFaqs(locale, 'letter')}
        rows={rows}
        gender={g}
        letter={letter}
        selfPath={localePath(locale, namesPath.letter(g, letter))}
        crumbTail={[{ label: g === 'boy' ? u.boys : u.girls, href: localePath(locale, namesPath.gender(g)) }, { label: letter }]}
      />
    )
  }

const quranData = (locale: Locale) => {
  const rows = names().quran
  if (!rows.length) notFound()
  const people = rows.filter((r) => r.quran?.role).length
  return { rows, text: quranText(locale, { total: rows.length, people, words: rows.length - people }) }
}
export async function quranMetadata({ params }: P) {
  const locale = parseLocale((await params).locale)
  return meta(locale, quranData(locale).text, namesPath.quran())
}
export async function QuranRoute({ params }: P) {
  const locale = parseLocale((await params).locale)
  const { rows, text } = quranData(locale)
  return <ListPage locale={locale} l={names()} text={text} faqs={listFaqs(locale, 'quran')} rows={rows} quranMode selfPath={localePath(locale, namesPath.quran())} crumbTail={[{ label: UI[locale].quran }]} />
}

function nameFaqs(locale: Locale, n: NameEntry): FAQ[] {
  const ur = locale === 'ur'
  const out: FAQ[] = []
  if (n.meaning) {
    out.push(
      ur
        ? { q: `${n.name} نام کا کیا مطلب ہے؟`, a: `ویکی لغت کے مطابق: ${n.meaning}۔ یہ معنی انگریزی میں نقل کیا گیا ہے، ہم نے اپنی طرف سے نہیں لکھا۔` }
        : { q: `What does the name ${n.name} mean?`, a: `Wiktionary gives: ${n.meaning}. This is quoted from the source, not written by us.` },
    )
  } else if (n.quran?.role) {
    out.push(
      ur
        ? { q: `${n.name} کون ہیں؟`, a: `${roleText('ur', n.quran.role)}۔` }
        : { q: `Who is ${n.name} in the Quran?`, a: `${roleText('en', n.quran.role)}. The name occurs ${n.quran.count} times; first at ${n.quran.refs[0]}.` },
    )
  }
  out.push(
    n.quran
      ? ur
        ? { q: `کیا ${n.name} قرآن میں ہے؟`, a: `جی، ${n.quran.count} بار۔ پہلی آیات: ${n.quran.refs.join('، ')}۔` }
        : { q: `Is ${n.name} in the Quran?`, a: `Yes: the word ${n.quran.lemma} occurs ${n.quran.count} times in the Quran (first verses: ${n.quran.refs.join(', ')}), per the Quranic Arabic Corpus.` }
      : ur
        ? { q: `کیا ${n.name} قرآن میں ہے؟`, a: 'ہمارے ماخذ (قرآنی عربی کارپس) میں یہ لفظ اسی شکل میں نہیں ملا۔' }
        : { q: `Is ${n.name} in the Quran?`, a: 'We did not find this exact Arabic word in the Quranic Arabic Corpus, so no Quran reference is shown.' },
  )
  return out
}

const nameData = (slug: string) => {
  if (RESERVED_SLUGS.includes(slug)) notFound()
  const n = nameBySlug(slug)
  if (!n) notFound()
  return n
}
export async function nameMetadata({ params }: P<{ name: string }>) {
  const p = await params
  const locale = parseLocale(p.locale)
  const n = nameData(p.name)
  return meta(locale, nameText(locale, n), namesPath.name(n.slug))
}
export async function NameRoute({ params }: P<{ name: string }>) {
  const p = await params
  const locale = parseLocale(p.locale)
  const n = nameData(p.name)
  return <NamePage locale={locale} l={names()} n={n} text={nameText(locale, n)} faqs={nameFaqs(locale, n)} />
}
