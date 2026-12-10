/**
 * Sourced Muslim baby names (11 Dec 2026). Data: src/data/baby-names.json, built by scripts/baby-names/build.py
 * from Wiktionary (CC BY-SA 4.0, via kaikki.org) and the Quranic Arabic Corpus morphology (GPL v3). See docs/BABY-NAMES.md.
 *
 * HARD RULE: a meaning is never written or generated here. Every `meaning` in the JSON is copied from a Wiktionary
 * entry and carries `meaningSource`. Urdu meanings are not offered because no licensed Urdu source was found.
 * The older curated list in lib/baby-names.ts (home finder) has no per-name source and is not used by these pages.
 */
import raw from '@/data/baby-names.json'

export type NameGender = 'boy' | 'girl' | 'both'
export type MeaningSource = 'name-entry' | 'word-entry' | 'english-etymology'

export interface QuranInfo {
  /** The Quranic lemma (vowelled Arabic) */
  lemma: string
  /** name = a person or proper noun named in the Quran; word = an ordinary Quranic word used as a name */
  kind: 'name' | 'word'
  /** occurrences in the Quran */
  count: number
  /** first verses, "surah:ayah" */
  refs: string[]
  /** persons only: prophet, angel, ... (see build.py QURAN_PERSONS) */
  role?: string
}

export interface NameEntry {
  slug: string
  /** primary English spelling */
  name: string
  /** other English spellings given by the source */
  variants: string[]
  gender: NameGender
  /** vowelled Arabic as printed by the source */
  arabic: string
  /** Urdu-script spelling, only when the Urdu Wiktionary has the name */
  urdu?: string
  /** scholarly transliteration from the source (not a pronunciation guide in everyday letters) */
  romanization?: string
  /** English meaning, copied from the source; absent when no source states one */
  meaning?: string
  meaningSource?: MeaningSource
  quran?: QuranInfo
  origin: string
}

export interface NamesDataset {
  version: number
  /** day the data file was built: the honest lastmod of every names page */
  generatedOn: string
  names: NameEntry[]
}

export const DATASET = raw as unknown as NamesDataset

/** A letter page needs this many names, or it would be thin */
export const MIN_LETTER_NAMES = 15
/** A name page needs a meaning (or a Quranic role) plus this many extra facts */
export const MIN_PAGE_FACTS = 2

export const hasMeaning = (n: NameEntry): boolean => Boolean(n.meaning && n.meaningSource)

/** Rows allowed on the boy/girl/letter list pages: they must show a sourced meaning and Arabic spelling */
export const isListable = (n: NameEntry): boolean => hasMeaning(n) && Boolean(n.arabic)

/** Rows allowed on the Quran page: a Quranic reference and Arabic, with a meaning or a stated role */
export const isQuranRow = (n: NameEntry): boolean => Boolean(n.quran && n.quran.refs.length && n.arabic && (hasMeaning(n) || n.quran.role))

const facts = (n: NameEntry): number =>
  (n.quran?.refs.length ? 1 : 0) + (n.quran?.role ? 1 : 0) + (n.romanization ? 1 : 0) + (n.urdu ? 1 : 0) + (n.variants.length ? 1 : 0)

/** One page per name only when it has real content; otherwise the name stays a row on the list pages. */
export function hasOwnPage(n: NameEntry): boolean {
  return Boolean(n.arabic) && (hasMeaning(n) || Boolean(n.quran?.role)) && facts(n) >= MIN_PAGE_FACTS
}

export const forGender = (names: NameEntry[], g: 'boy' | 'girl'): NameEntry[] => names.filter((n) => n.gender === g || n.gender === 'both')

export function firstLetter(n: NameEntry): string {
  return n.name.charAt(0).toUpperCase()
}

export const byName = (a: NameEntry, b: NameEntry): number => a.name.localeCompare(b.name, 'en')

export interface Loaded {
  all: NameEntry[]
  listable: NameEntry[]
  boys: NameEntry[]
  girls: NameEntry[]
  quran: NameEntry[]
  withPage: NameEntry[]
  /** gender -> letter -> names, only letters with MIN_LETTER_NAMES or more */
  letters: { boy: Map<string, NameEntry[]>; girl: Map<string, NameEntry[]> }
  generatedOn: string
}

export function load(ds: NamesDataset = DATASET): Loaded {
  const all = [...ds.names].sort(byName)
  const listable = all.filter(isListable)
  const letterMap = (g: 'boy' | 'girl') => {
    const m = new Map<string, NameEntry[]>()
    for (const n of forGender(listable, g)) {
      const l = firstLetter(n)
      if (!/^[A-Z]$/.test(l)) continue
      m.set(l, [...(m.get(l) ?? []), n])
    }
    for (const [l, list] of [...m]) if (list.length < MIN_LETTER_NAMES) m.delete(l)
    return m
  }
  return {
    all,
    listable,
    boys: forGender(listable, 'boy'),
    girls: forGender(listable, 'girl'),
    quran: all.filter(isQuranRow),
    withPage: all.filter(hasOwnPage),
    letters: { boy: letterMap('boy'), girl: letterMap('girl') },
    generatedOn: ds.generatedOn,
  }
}

let cached: Loaded | undefined
export const names = (): Loaded => (cached ??= load())

export const nameBySlug = (slug: string): NameEntry | undefined => names().withPage.find((n) => n.slug === slug)

/** "a" -> "starting-with-a" and back; undefined for anything else */
export const letterSlug = (l: string): string => `starting-with-${l.toLowerCase()}`
export function parseLetterSlug(s: string): string | undefined {
  const m = /^starting-with-([a-z])$/.exec(s)
  return m ? m[1]!.toUpperCase() : undefined
}

export const NAMES_BASE = '/baby-names'
export const namesPath = {
  hub: () => NAMES_BASE,
  gender: (g: 'boy' | 'girl') => `${NAMES_BASE}/${g === 'boy' ? 'boys' : 'girls'}`,
  letter: (g: 'boy' | 'girl', l: string) => `${NAMES_BASE}/${g === 'boy' ? 'boys' : 'girls'}/${letterSlug(l)}`,
  quran: () => `${NAMES_BASE}/quran`,
  name: (slug: string) => `${NAMES_BASE}/${slug}`,
}

/** Paths that exist as pages (for the sitemap and tests): hub, boys, girls, quran, letters >= 15 names, names with enough content */
export function allPaths(l: Loaded = names()): string[] {
  const out: string[] = [namesPath.hub(), namesPath.gender('boy'), namesPath.gender('girl')]
  if (l.quran.length) out.push(namesPath.quran())
  for (const g of ['boy', 'girl'] as const) for (const letter of [...l.letters[g].keys()].sort()) out.push(namesPath.letter(g, letter))
  for (const n of l.withPage) out.push(namesPath.name(n.slug))
  return out
}

/** Slugs that must not be used by a name because a fixed page lives there */
export const RESERVED_SLUGS = ['boys', 'girls', 'quran']

/** Sitemap lastmod: the day the data file was built. It moves only when the data really changes. */
export const namesLastmod = (l: Loaded = names()): string => new Date(`${l.generatedOn}T00:00:00Z`).toISOString()
