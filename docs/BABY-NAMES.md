# Muslim baby names section (/baby-names)

Built 11 Dec 2026 for T0 (Google traffic). Targets long-tail Pakistani queries: "muslim boy names starting with a",
"islamic names from quran", "girl name with meaning". Waleed's hard rule: **never invent or generate a name meaning.**

## Pages (English and Urdu chrome; the Urdu URLs are noindex while `NEXT_PUBLIC_URDU_ENABLED` is off, like the rest of the site)

| URL | Rule |
| --- | --- |
| `/baby-names` | hub: counts, letter links |
| `/baby-names/boys`, `/baby-names/girls` | table of every name with a sourced meaning and Arabic spelling |
| `/baby-names/boys/starting-with-a` ... | only when the letter has **15 or more** names (`MIN_LETTER_NAMES`) |
| `/baby-names/quran` | names with a verse reference and a meaning or a stated role |
| `/baby-names/<name>` | only when the name has real content (`hasOwnPage`): Arabic + (meaning or Quranic role) + at least 2 of: Quran verses, role, transliteration, Urdu spelling, other spellings. Otherwise it is a table row only, never a thin page. |

Code: `apps/web/src/lib/baby-names-data.ts` (loader and rules), `baby-names-text.ts` (titles, intros, FAQs EN+UR),
`components/names/` (server components, plain HTML tables, `<details>` FAQs, no client JS), sitemap in `app/(frontend)/sitemap.ts`
(lastmod = the day the data file was built; it changes only when the data changes). Tests: `apps/web/tests/int/babyNames.int.spec.ts`.
The old unsourced list (`lib/baby-names.ts`) and its client finder were deleted on 11 Dec; site search now reads this dataset, so no unsourced name meaning is shown anywhere on the site.

## Data

`apps/web/src/data/baby-names.json` (versioned, `generatedOn`), built by `scripts/baby-names/build.py`. Every name carries
`meaningSource` (which kind of Wiktionary entry the text came from). A name with no sourced meaning does not ship, unless it is a
person named in the Quran with a stated role (prophets, angels, Maryam, Imran, Luqman, Zaid).

### Sources and licences

| Source | Used for | Licence |
| --- | --- | --- |
| Wiktionary (en.wiktionary.org), extracted by kaikki.org / Wiktextract (Arabic dump 30 Oct 2026; English entries of Category "English male/female/unisex given names from Arabic", fetched 11 Dec; Urdu dump) | name list, English spellings, vowelled Arabic, transliteration, **all meanings**, Urdu-script spelling | CC BY-SA 4.0 (and GFDL). Attribution is on every page; the JSON is a derived dataset and stays CC BY-SA. |
| Quranic Arabic Corpus v0.4 morphology (corpus.quran.com, via the quran-morphology text fork) | Quran word occurrences, counts and surah:ayah | GNU GPL v3. Credited on every page. We publish only the derived facts (verse numbers and counts). |

Not used: Tanzil (we do not reproduce any Quran text or translation), any Urdu translation of the Quran.

### Where each meaning comes from (`meaningSource`)

1. `name-entry`: the Arabic Wiktionary name entry itself says "meaning ...".
2. `english-etymology`: the English Wiktionary entry quotes the gloss of the Arabic source word.
3. `word-entry`: the Arabic dictionary entry of the same vowelled word (first senses, adjective entries first). This is the
   dictionary meaning of the word the name comes from, and a word can have other senses. The UI says so and the FAQ tells parents to confirm.

Editorial review: up to 29 rows whose sense is plainly not a name meaning (e.g. Fajr "sinning", Kanza "sweater", bare Abdul and Umayya "slave"; Abdul exists only in compounds) lose their
meaning (`DROP_MEANING` in build.py, each with the reason). We never replace a dropped meaning with one of ours.

### Urdu meanings: not offered

No Urdu source of name meanings with a licence we can reuse was found (Urdu Wiktionary glosses are English; Urdu baby-name sites are
copyrighted; machine translation is forbidden). The pages show the English meaning, and the Urdu-script spelling where the Urdu Wiktionary has the name (44 names).
The query "with meaning in Urdu" is therefore only partly answered; adding a licensed Urdu source later is a data change only.

### Quran matching

A name is marked "Quranic word" only when its vowelled Arabic equals the vowelled lemma of a noun in the Corpus (so Umar does not match
the word "lifetime"). Persons named in the Quran come from the hand list `QURAN_PERSONS` (lemma, spelling, role); the role text only
says what the verses cited state (prophet, angel, father of Maryam ...).

## Rebuild

```
python3 -I scripts/baby-names/build.py --ar-full kaikki.org-dictionary-Arabic.jsonl --en-names en_names.jsonl \
  --ur-names ur_names.jsonl --quran quran-morphology.txt --date YYYY-MM-DD --out apps/web/src/data/baby-names.json
```

Downloads are untrusted data: keep them outside the repo, run the script with `-I`. The English entries file is made by listing the
three Wiktionary categories through the MediaWiki API and fetching each word's kaikki.org JSONL page (about 390 small requests).

## Honest limits (11 Dec 2026)

- 220 names ship (193 with a meaning, 74 with a Quran reference, 31 Quran persons). Girl names are few (52) because the open sources
  hold far fewer girl names; no girl letter reaches 15, so no girl letter pages exist yet.
- Meanings are English only. The `word-entry` meanings are dictionary senses, not parent-checked name meanings.
- More names need another licensed source (a licensed Urdu names book, or a human-reviewed list). Do not fill the gap with LLM output.

## Gender ("Used for")

Gender is whatever Wiktionary says. When it lists the same Arabic word as both a boy name and a girl name (under any English spelling,
e.g. Nasim/Nassim), the name is one entry marked "Boy or girl" and appears on both lists. We never pick a side from our own idea of
Pakistani usage. The tables have a "Used for" column.
