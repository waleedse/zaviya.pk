import type { FAQ, Locale } from '@zaviya/shared'
import type { NameEntry } from '@/lib/baby-names-data'

/**
 * Titles, headings, answer-first intros and FAQs for the baby-names pages (EN + UR).
 * Only page chrome is translated. Name meanings are English quotes from the source: we never translate them
 * (no licensed Urdu meaning source was found, and machine translation is not allowed).
 */

export type Gender = 'boy' | 'girl'
const isUr = (l: Locale) => l === 'ur'

export const SOURCE_LINKS = {
  wiktionary: { name: 'Wiktionary', licence: 'CC BY-SA 4.0', url: 'https://en.wiktionary.org/' },
  kaikki: { name: 'kaikki.org (Wiktextract)', licence: 'CC BY-SA 4.0', url: 'https://kaikki.org/' },
  corpus: { name: 'Quranic Arabic Corpus', licence: 'GNU GPL v3', url: 'https://corpus.quran.com/' },
} as const

export const quranUrl = (ref: string): string => `https://quran.com/${ref.replace(':', '/')}`
export const wiktionaryUrl = (arabicPlain: string): string => `https://en.wiktionary.org/wiki/${encodeURIComponent(arabicPlain)}#Arabic`

const genderEn = (g: Gender) => (g === 'boy' ? 'Boy' : 'Girl')
const genderUr = (g: Gender) => (g === 'boy' ? 'لڑکوں' : 'لڑکیوں')
const sample = (list: NameEntry[], n = 4) => list.slice(0, n).map((x) => x.name).join(', ')

export interface PageText {
  title: string
  description: string
  h1: string
  intro: string
}

export function hubText(l: Locale, c: { boys: number; girls: number; quran: number }): PageText {
  return isUr(l)
    ? {
        title: 'مسلم بچوں کے نام: لڑکوں اور لڑکیوں کے نام، قرآنی نام',
        description: `لڑکوں اور لڑکیوں کے ${c.boys + c.girls} مسلم نام، عربی املا اور انگریزی معنی کے ساتھ۔ قرآن سے لیے گئے نام سورہ اور آیت کے حوالے سے۔`,
        h1: 'مسلم بچوں کے نام معنی کے ساتھ',
        intro: `یہاں ${c.boys} لڑکوں اور ${c.girls} لڑکیوں کے نام ہیں۔ ہر نام کے ساتھ عربی املا اور انگریزی معنی ہے جو ویکی لغت سے لیا گیا ہے، اپنی طرف سے کوئی معنی نہیں لکھا گیا۔ ${c.quran} نام قرآن کے حوالے (سورہ:آیت) کے ساتھ الگ صفحے پر ہیں۔`,
      }
    : {
        title: 'Muslim Baby Names with Meaning: Boys, Girls, Quran',
        description: `${c.boys + c.girls} Muslim boy and girl names with Arabic spelling and a sourced English meaning, plus ${c.quran} names from the Quran with surah:ayah. Meanings are copied from Wiktionary, never invented.`,
        h1: 'Muslim Baby Names with Meaning (Boys, Girls, Quran)',
        intro: `This list has ${c.boys} Muslim boy names and ${c.girls} girl names. Each has its Arabic spelling and an English meaning copied from Wiktionary; we never write a meaning ourselves. ${c.quran} names also come with their Quran reference (surah:ayah).`,
      }
}

export function genderText(l: Locale, g: Gender, count: number, examples: NameEntry[], letters: number): PageText {
  return isUr(l)
    ? {
        title: `مسلم ${genderUr(g)} کے نام A سے Z، معنی اور قرآنی حوالہ`,
        description: `${count} مسلم ${genderUr(g)} کے نام عربی املا اور انگریزی معنی کے ساتھ، حروف کے لحاظ سے فہرستیں اور قرآنی حوالے۔`,
        h1: `مسلم ${genderUr(g)} کے نام A سے Z معنی کے ساتھ`,
        intro: `${count} مسلم ${genderUr(g)} کے نام، ہر ایک کے ساتھ عربی املا اور ویکی لغت سے لیا گیا انگریزی معنی۔ مثالیں: ${sample(examples)}۔ ${letters} حروف کی الگ فہرستیں نیچے ہیں۔`,
      }
    : {
        title: `Muslim ${genderEn(g)} Names A to Z with Meaning and Quran Ayah`,
        description: `${count} Muslim ${g} names in A to Z order with Arabic spelling, a sourced English meaning and the Quran reference where the name occurs in the Quran.`,
        h1: `Muslim ${genderEn(g)} Names A to Z with Meaning (Arabic, Quran)`,
        intro: `There are ${count} Muslim ${g} names below, each with its Arabic spelling and an English meaning copied from Wiktionary. Examples: ${sample(examples)}. Where a name is also a word or person in the Quran, the surah:ayah is shown. ${letters ? `Jump to a letter page: ${letters} letters have their own list.` : ''}`,
      }
}

export function letterText(l: Locale, g: Gender, letter: string, count: number, examples: NameEntry[]): PageText {
  return isUr(l)
    ? {
        title: `${letter} سے شروع ہونے والے مسلم ${genderUr(g)} کے نام معنی کے ساتھ`,
        description: `${letter} سے شروع ہونے والے ${count} مسلم ${genderUr(g)} کے نام، عربی املا، انگریزی معنی اور قرآنی حوالے کے ساتھ۔`,
        h1: `${letter} سے شروع ہونے والے مسلم ${genderUr(g)} کے نام`,
        intro: `${letter} سے شروع ہونے والے ${count} مسلم ${genderUr(g)} کے نام۔ مثالیں: ${sample(examples)}۔ ہر نام کے ساتھ عربی املا اور ویکی لغت سے انگریزی معنی ہے۔`,
      }
    : {
        title: `Muslim ${genderEn(g)} Names Starting with ${letter} with Meaning`,
        description: `${count} Muslim ${g} names starting with ${letter}: Arabic spelling, sourced English meaning and Quran reference. ${sample(examples, 3)} and more.`,
        h1: `Muslim ${genderEn(g)} Names Starting with ${letter} with Meaning (Arabic, Quran)`,
        intro: `There are ${count} Muslim ${g} names starting with ${letter} here, for example ${sample(examples)}. Each has its Arabic spelling and an English meaning copied from Wiktionary, plus the Quran reference where the name occurs in the Quran.`,
      }
}

export function quranText(l: Locale, c: { total: number; people: number; words: number }): PageText {
  return isUr(l)
    ? {
        title: 'قرآن سے اسلامی نام، سورہ اور آیت کے حوالے کے ساتھ',
        description: `قرآن مجید میں آنے والے ${c.total} نام اور الفاظ، ہر ایک کے ساتھ سورہ:آیت، عربی املا اور معنی۔`,
        h1: 'قرآن کے نام: لڑکوں اور لڑکیوں کے اسلامی نام حوالے کے ساتھ',
        intro: `قرآن میں مذکور ${c.people} شخصیات کے نام اور ${c.words} عام قرآنی الفاظ جو نام کے طور پر رکھے جاتے ہیں۔ ہر نام کے ساتھ سورہ:آیت اور قرآن میں آنے کی تعداد ہے، جو قرآنی عربی کارپس سے لی گئی ہے۔`,
      }
    : {
        title: 'Islamic Names from the Quran with Meaning and Ayah',
        description: `${c.total} Islamic boy and girl names found in the Quran, each with surah:ayah, Arabic spelling, number of mentions and a sourced meaning. Data: Quranic Arabic Corpus.`,
        h1: 'Islamic Names from the Quran (Boy and Girl Names with Ayah Reference)',
        intro: `These ${c.total} names appear in the Quran: ${c.people} are people named in the verses and ${c.words} are ordinary Quranic words used as names. Each row gives the surah:ayah and how many times the word occurs, taken from the Quranic Arabic Corpus.`,
      }
}

const ROLE_EN: Record<string, string> = {
  prophet: 'Prophet named in the Quran',
  'prophet-name': 'Name of the Messenger foretold by Isa (61:6)',
  imran: 'Father of Maryam named in the Quran (3:35)',
  luqman: 'The wise man for whom Surah 31 is named',
  zaid: 'Zayd, the only companion named in the Quran (33:37)',
  angel: 'Angel named in the Quran',
  maryam: 'Maryam, mother of Isa; Surah 19 is named after her',
}
const ROLE_UR: Record<string, string> = {
  prophet: 'قرآن میں مذکور نبی',
  'prophet-name': 'عیسیٰ علیہ السلام کی بشارت میں آنے والے رسول کا نام (61:6)',
  imran: 'حضرت مریم کے والد، قرآن میں مذکور (3:35)',
  luqman: 'وہ دانا شخص جن کے نام پر سورہ 31 ہے',
  zaid: 'زید، قرآن میں نام سے مذکور واحد صحابی (33:37)',
  angel: 'قرآن میں مذکور فرشتہ',
  maryam: 'مریم، والدہ عیسیٰ؛ سورہ 19 ان کے نام پر ہے',
}
export const roleText = (l: Locale, role?: string): string => (role ? (isUr(l) ? ROLE_UR : ROLE_EN)[role] ?? '' : '')

export function nameText(l: Locale, n: NameEntry): PageText {
  const g = n.gender === 'girl' ? 'girl' : 'boy'
  const meaningLine = n.meaning ? n.meaning.split(';')[0]!.trim() : roleText('en', n.quran?.role)
  if (isUr(l)) {
    return {
      title: `${n.name} نام کا مطلب (${n.arabic}): مسلم ${n.gender === 'both' ? 'بچوں' : genderUr(g)} کا نام`,
      description: `${n.name} (${n.arabic}): ${n.meaning ?? roleText('ur', n.quran?.role)}${n.quran ? ` قرآن میں ${n.quran.refs[0]}۔` : ''}`,
      h1: `${n.name} (${n.arabic}) نام کا مطلب`,
      intro: n.meaning
        ? `${n.name} (${n.arabic}) مسلم ${n.gender === 'both' ? 'لڑکوں اور لڑکیوں' : genderUr(g)} کا نام ہے۔ ویکی لغت کے مطابق اس کا انگریزی معنی: ${n.meaning}۔`
        : `${n.name} (${n.arabic}): ${roleText('ur', n.quran?.role)}۔`,
    }
  }
  const who = n.gender === 'both' ? 'boys and girls' : `${g}s`
  return {
    title: `${n.name} Name Meaning (${n.arabic}): Muslim ${n.gender === 'both' ? 'Baby' : genderEn(g)} Name`,
    description: `${n.name} (${n.arabic}) means ${meaningLine.replace(/\.$/, '')}. Arabic spelling${n.quran ? ', Quran reference' : ''}${n.variants.length ? ` and other spellings (${n.variants.join(', ')})` : ''}.`,
    h1: `${n.name} Name Meaning in Islam (${n.arabic})`,
    intro: n.meaning
      ? `${n.name} (${n.arabic}) is a Muslim name for ${who}. Wiktionary gives its meaning as: ${n.meaning}.${n.quran ? ` The word occurs ${n.quran.count} times in the Quran, first at ${n.quran.refs[0]}.` : ''}`
      : `${n.name} (${n.arabic}) is a Muslim name for ${who}. ${roleText('en', n.quran?.role)}. It occurs ${n.quran?.count ?? 0} times in the Quran, first at ${n.quran?.refs[0] ?? ''}.`,
  }
}

export function listFaqs(l: Locale, kind: 'boys' | 'girls' | 'letter' | 'quran' | 'hub'): FAQ[] {
  if (isUr(l)) {
    return [
      { q: 'ناموں کے معنی کہاں سے لیے گئے ہیں؟', a: 'ہر معنی ویکی لغت (Wiktionary) کی متعلقہ اندراج سے نقل کیا گیا ہے اور صفحے کے آخر میں ماخذ درج ہے۔ ہم اپنی طرف سے کوئی معنی نہیں لکھتے۔' },
      { q: 'اردو معنی کیوں نہیں دیے گئے؟', a: 'ہمیں اردو معنی کا کوئی ایسا ماخذ نہیں ملا جس کے استعمال کی اجازت ہو، اور مشینی ترجمہ ہم نہیں کرتے۔ اس لیے معنی انگریزی میں ہیں اور جہاں ویکی لغت میں اردو املا ملا وہ الگ دیا گیا ہے۔' },
      { q: 'نام رکھنے سے پہلے معنی کی تصدیق کیسے کریں؟', a: 'کسی معتبر عالم یا مستند لغت سے معنی اور تلفظ کی تصدیق کر لیں، خاص طور پر ان ناموں کی جن میں عبد کے بعد اللہ کا کوئی صفاتی نام ہو۔' },
    ]
  }
  const q: FAQ[] = [
    { q: 'Where do the name meanings come from?', a: 'Every meaning is copied from the matching Wiktionary entry (via kaikki.org) and the page credits it. We never write or generate a meaning ourselves; a name without a sourced meaning is left out of the lists.' },
    { q: 'Why is there no Urdu meaning?', a: 'We could not find an Urdu source of name meanings that we are allowed to reuse, and we do not machine-translate. Meanings are in English. Where Wiktionary has an Urdu-script spelling of the name it is shown.' },
    { q: 'How are the Quran references found?', a: 'We matched each name against the word-by-word grammar of the Quran in the Quranic Arabic Corpus. A name is marked as a Quran name only when the same Arabic word, with the same vowels, occurs in the text; the surah:ayah links open the verse.' },
  ]
  if (kind === 'quran') q.push({ q: 'Is every name here a name of a person in the Quran?', a: 'No. Prophets and other people named in the verses are marked with their role. Words such as Noor (light) or Huda (guidance) are ordinary Quranic words that Muslims use as names; the table says which is which.' })
  else q.push({ q: 'Should I confirm a meaning before naming my child?', a: 'Yes. For many names the meaning shown is the dictionary meaning of the Arabic word the name comes from, and a word can have several senses. Check the meaning and pronunciation with a scholar or a standard Arabic dictionary, especially for names built with Abd (servant of) plus a name of Allah.' })
  return q
}

export const UI = {
  en: {
    home: 'Home', names: 'Baby names', boys: 'Boy names', girls: 'Girl names', quran: 'Names from the Quran',
    name: 'Name', usedFor: 'Used for', arabic: 'Arabic', urdu: 'Urdu spelling', meaning: 'Meaning (English)', quranCol: 'Quran (surah:ayah)', who: 'Who / meaning',
    sources: 'Sources and licences', updated: 'Data updated', byLetter: 'By first letter', related: 'More names', allNames: 'All', none: '-',
    meaningFrom: 'Meaning source', details: 'Details', gender: 'Used for', boy: 'Boy', girl: 'Girl', both: 'Boy or girl', otherSpellings: 'Other spellings',
    transliteration: 'Transliteration', mentions: 'Mentions in the Quran', quranRefs: 'First verses', origin: 'Origin', times: 'times',
    src: { 'name-entry': 'Wiktionary name entry', 'word-entry': 'Wiktionary: dictionary meaning of the Arabic word', 'english-etymology': 'Wiktionary English etymology' },
    sourceNote: 'Meanings are quoted from Wiktionary (CC BY-SA 4.0) via kaikki.org. Quran references and counts come from the Quranic Arabic Corpus (GPL v3). We do not write or translate meanings.',
    wordKind: 'Quranic word', nameKind: 'Named in the Quran',
  },
  ur: {
    home: 'ہوم', names: 'بچوں کے نام', boys: 'لڑکوں کے نام', girls: 'لڑکیوں کے نام', quran: 'قرآنی نام',
    name: 'نام', usedFor: 'استعمال', arabic: 'عربی', urdu: 'اردو املا', meaning: 'معنی (انگریزی)', quranCol: 'قرآن (سورہ:آیت)', who: 'کون / معنی',
    sources: 'ماخذ اور لائسنس', updated: 'ڈیٹا اپ ڈیٹ', byLetter: 'پہلے حرف سے', related: 'مزید نام', allNames: 'تمام', none: '-',
    meaningFrom: 'معنی کا ماخذ', details: 'تفصیل', gender: 'استعمال', boy: 'لڑکا', girl: 'لڑکی', both: 'لڑکا یا لڑکی', otherSpellings: 'دیگر انگریزی املا',
    transliteration: 'رومن تلفظ', mentions: 'قرآن میں تعداد', quranRefs: 'پہلی آیات', origin: 'اصل', times: 'بار',
    src: { 'name-entry': 'ویکی لغت، نام کا اندراج', 'word-entry': 'ویکی لغت: عربی لفظ کا لغوی معنی', 'english-etymology': 'ویکی لغت، انگریزی اشتقاق' },
    sourceNote: 'معنی ویکی لغت (CC BY-SA 4.0) سے kaikki.org کے ذریعے نقل کیے گئے ہیں۔ قرآنی حوالے اور تعداد قرآنی عربی کارپس (GPL v3) سے ہیں۔ ہم معنی نہ لکھتے ہیں نہ ترجمہ کرتے ہیں۔',
    wordKind: 'قرآنی لفظ', nameKind: 'قرآن میں مذکور',
  },
} as const
