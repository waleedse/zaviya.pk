import { describe, expect, it } from 'vitest'
import {
  allPaths,
  DATASET,
  firstLetter,
  hasOwnPage,
  isListable,
  isQuranRow,
  letterSlug,
  load,
  MIN_LETTER_NAMES,
  namesLastmod,
  namesPath,
  parseLetterSlug,
  RESERVED_SLUGS,
  type NameEntry,
  type NamesDataset,
} from '../../src/lib/baby-names-data'
import { genderText, hubText, letterText, nameText } from '../../src/lib/baby-names-text'

const mk = (o: Partial<NameEntry> & { name: string }): NameEntry => ({
  slug: o.name.toLowerCase(),
  variants: [],
  gender: 'boy',
  arabic: 'عَرَبِيّ',
  origin: 'Arabic',
  ...o,
})
const ds = (names: NameEntry[]): NamesDataset => ({ version: 1, generatedOn: '2026-12-11', names })
const many = (letter: string, n: number, gender: 'boy' | 'girl' = 'boy') =>
  Array.from({ length: n }, (_, i) => mk({ name: `${letter}${'x'.repeat(i + 1)}`, gender, meaning: 'kind', meaningSource: 'word-entry' }))

describe('baby names rules (fixtures)', () => {
  it('lists only names with a sourced meaning and Arabic spelling', () => {
    expect(isListable(mk({ name: 'A', meaning: 'noble', meaningSource: 'word-entry' }))).toBe(true)
    expect(isListable(mk({ name: 'A', meaning: 'noble' }))).toBe(false) // a meaning without its source is never shown
    expect(isListable(mk({ name: 'A' }))).toBe(false)
    expect(isListable(mk({ name: 'A', arabic: '', meaning: 'noble', meaningSource: 'word-entry' }))).toBe(false)
  })

  it('creates a letter page only with 15 or more names', () => {
    const l = load(ds([...many('A', MIN_LETTER_NAMES), ...many('B', MIN_LETTER_NAMES - 1)]))
    expect([...l.letters.boy.keys()]).toEqual(['A'])
    expect(l.letters.girl.size).toBe(0)
    expect(allPaths(l)).toContain(namesPath.letter('boy', 'A'))
    expect(allPaths(l)).not.toContain(namesPath.letter('boy', 'B'))
  })

  it('a boy-or-girl name counts toward both genders', () => {
    const both = Array.from({ length: MIN_LETTER_NAMES }, (_, i) => mk({ name: `N${'y'.repeat(i + 1)}`, gender: 'both', meaning: 'light', meaningSource: 'word-entry' }))
    const l = load(ds(both))
    expect(l.letters.boy.has('N')).toBe(true)
    expect(l.letters.girl.has('N')).toBe(true)
  })

  it('gives a name its own page only with real content, never a thin page', () => {
    const base = { meaning: 'noble', meaningSource: 'word-entry' as const }
    expect(hasOwnPage(mk({ name: 'Thin', ...base }))).toBe(false) // meaning only
    expect(hasOwnPage(mk({ name: 'Thin', ...base, romanization: 'nabīl' }))).toBe(false) // one extra fact
    expect(hasOwnPage(mk({ name: 'Ok', ...base, romanization: 'nabīl', variants: ['Okk'] }))).toBe(true)
    expect(hasOwnPage(mk({ name: 'Ok', ...base, quran: { lemma: 'x', kind: 'word', count: 3, refs: ['2:1'] }, urdu: 'نبیل' }))).toBe(true)
    // no meaning: only a person named in the Quran with a stated role qualifies
    expect(hasOwnPage(mk({ name: 'NoMeaning', romanization: 'x', variants: ['y'] }))).toBe(false)
    expect(hasOwnPage(mk({ name: 'Adam', quran: { lemma: 'آدَم', kind: 'name', count: 25, refs: ['2:31'], role: 'prophet' }, romanization: 'ʔādam' }))).toBe(true)
    expect(hasOwnPage(mk({ name: 'NoArabic', arabic: '', ...base, romanization: 'x', variants: ['y'] }))).toBe(false)
  })

  it('pages are exactly the paths the sitemap gets', () => {
    const rich = mk({ name: 'Rich', meaning: 'noble', meaningSource: 'word-entry', romanization: 'nabīl', variants: ['Richh'] })
    const thin = mk({ name: 'Thin', meaning: 'noble', meaningSource: 'word-entry' })
    const l = load(ds([rich, thin]))
    const paths = allPaths(l)
    expect(paths).toContain(namesPath.name('rich'))
    expect(paths).not.toContain(namesPath.name('thin'))
    expect(l.listable.map((n) => n.name)).toContain('Thin') // thin names stay as table rows
  })

  it('quran rows need a verse reference and a meaning or a role', () => {
    const q = { lemma: 'x', kind: 'word' as const, count: 1, refs: ['2:1'] }
    expect(isQuranRow(mk({ name: 'A', quran: q }))).toBe(false)
    expect(isQuranRow(mk({ name: 'A', quran: q, meaning: 'noble', meaningSource: 'word-entry' }))).toBe(true)
    expect(isQuranRow(mk({ name: 'A', quran: { ...q, role: 'prophet' } }))).toBe(true)
    expect(isQuranRow(mk({ name: 'A', quran: { ...q, refs: [] }, meaning: 'noble', meaningSource: 'word-entry' }))).toBe(false)
  })

  it('letter slugs round-trip and reject anything else', () => {
    expect(letterSlug('A')).toBe('starting-with-a')
    expect(parseLetterSlug('starting-with-m')).toBe('M')
    expect(parseLetterSlug('starting-with-ab')).toBeUndefined()
    expect(parseLetterSlug('quran')).toBeUndefined()
    expect(firstLetter(mk({ name: 'ayaan' }))).toBe('A')
  })

  it('lastmod is the data build day, not the request time', () => {
    expect(namesLastmod(load(ds([])))).toBe('2026-12-11T00:00:00.000Z')
  })

  it('titles carry the query words and stay short', () => {
    const rows = many('A', 3)
    expect(letterText('en', 'boy', 'A', 20, rows).title).toBe('Muslim Boy Names Starting with A with Meaning')
    expect(letterText('en', 'girl', 'M', 20, rows).h1).toContain('Muslim Girl Names Starting with M with Meaning')
    expect(genderText('en', 'boy', 100, rows, 3).title.length).toBeLessThanOrEqual(65)
    expect(hubText('en', { boys: 1, girls: 1, quran: 1 }).title.length).toBeLessThanOrEqual(65)
    expect(letterText('ur', 'boy', 'A', 20, rows).h1).toContain('A')
  })
})

describe('baby names dataset', () => {
  const l = load()

  it('has names and every shown meaning carries its source', () => {
    expect(DATASET.names.length).toBeGreaterThan(100)
    for (const n of DATASET.names) {
      if (n.meaning) expect(n.meaningSource, n.name).toBeTruthy()
      if (n.meaningSource) expect(n.meaning, n.name).toBeTruthy()
    }
  })

  it('has unique slugs that never collide with fixed pages, and ASCII slugs', () => {
    const slugs = DATASET.names.map((n) => n.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const s of slugs) {
      expect(s).toMatch(/^[a-z0-9-]+$/)
      expect(RESERVED_SLUGS).not.toContain(s)
    }
  })

  it('leaves out names whose only sense is not a name meaning (bare Abdul, Umayya)', () => {
    const all = DATASET.names.map((n) => n.name)
    expect(all).not.toContain('Abdul')
    expect(all).not.toContain('Umayya')
    for (const n of DATASET.names) expect(n.meaning ?? '', n.name).not.toMatch(/\bslave\b/i)
  })

  it('keeps gender ambiguous when the source lists a name for both: one entry, "both"', () => {
    for (const n of DATASET.names) expect(['boy', 'girl', 'both']).toContain(n.gender)
    const nasim = DATASET.names.filter((n) => n.arabic.replace(/[ً-ْ]/g, '') === 'نسيم')
    expect(nasim).toHaveLength(1)
    expect(nasim[0]!.gender).toBe('both')
    expect(load().boys).toContain(nasim[0])
    expect(load().girls).toContain(nasim[0])
  })

  it('has no machine-translated Urdu meaning field at all', () => {
    for (const n of DATASET.names) expect(Object.keys(n)).not.toContain('meaningUr')
  })

  it('quran references look like surah:ayah within the Quran', () => {
    for (const n of DATASET.names) {
      for (const r of n.quran?.refs ?? []) {
        const m = /^(\d+):(\d+)$/.exec(r)
        expect(m, `${n.name} ${r}`).toBeTruthy()
        expect(Number(m![1])).toBeGreaterThanOrEqual(1)
        expect(Number(m![1])).toBeLessThanOrEqual(114)
      }
    }
  })

  it('every generated page rule holds on the real data', () => {
    for (const g of ['boy', 'girl'] as const) for (const [letter, rows] of l.letters[g]) expect(rows.length, `${g} ${letter}`).toBeGreaterThanOrEqual(MIN_LETTER_NAMES)
    for (const n of l.withPage) expect(hasOwnPage(n)).toBe(true)
    const paths = allPaths(l)
    expect(new Set(paths).size).toBe(paths.length)
    expect(l.quran.every(isQuranRow)).toBe(true)
  })

  it('page text builds for every name page in both languages', () => {
    for (const n of l.withPage) {
      for (const loc of ['en', 'ur'] as const) {
        const t = nameText(loc, n)
        expect(t.title.length).toBeGreaterThan(5)
        expect(t.intro).not.toMatch(/undefined|null/)
      }
    }
  })
})
