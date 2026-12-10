#!/usr/bin/env python3
"""
Build apps/web/src/data/baby-names.json from open sources (see docs/BABY-NAMES.md).

HARD RULE: no meaning is written or generated here. Every `meaning` is text copied from a Wiktionary entry
(via the kaikki.org Wiktextract dump) and carries the kind of entry it came from. If the sources have no meaning
for a name, the name gets none and stays off the pages.

Inputs (download once; untrusted data, only parsed, never executed; run this with `python3 -I`):
  --ar-full   kaikki.org-dictionary-Arabic.jsonl           (Wiktionary, CC BY-SA 4.0)
  --en-names  lines of the English dump matching "given names from (Arabic|Persian|...)"  (optional)
  --ur-names  lines of the Urdu dump matching "given names"                              (optional)
  --quran     quran-morphology.txt  (Quranic Arabic Corpus v0.4 morphology, GPL v3)
"""
import argparse
import json
import re
import sys
import unicodedata

# Wiktionary entries that are not Muslim baby names (places, other-religion saints) with the reason.
EXCLUDE = {
    'نانسي': 'Nancy: the French city',
    'ميثوديوس': 'Methodius: Christian saint',
    'باخوم': 'Pachomius: Coptic saint',
}


def skel(s):
    """Consonant skeleton, lenient about alef/ya/ta marbuta/Urdu letter variants. Used for matching only."""
    s = ''.join(c for c in unicodedata.normalize('NFC', s) if unicodedata.category(c) != 'Mn').replace('ـ', '')
    for a, b in (('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ٱ', 'ا'), ('ى', 'ي'), ('ی', 'ي'), ('ے', 'ي'), ('ئ', 'ي'),
                 ('ؤ', 'و'), ('ة', 'ه'), ('ہ', 'ه'), ('ۃ', 'ه'), ('ھ', 'ه'), ('ک', 'ك'), ('ء', '')):
        s = s.replace(a, b)
    return re.sub(r'\s+', ' ', s).strip()


def vowelled(s):
    """Vowel-aware key: drops sukun, tanween, dagger alef, maddah; keeps fatha/damma/kasra/shadda."""
    s = unicodedata.normalize('NFC', s)
    s = re.sub('[ً-ٍْٰٓـ]', '', s)
    for a, b in (('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ٱ', 'ا'), ('ى', 'ي'), ('ة', 'ه'), ('ء', '')):
        s = s.replace(a, b)
    return s


def cats_of(d):
    out = set()
    for s in d.get('senses', []):
        for c in s.get('categories', []):
            out.add(c['name'] if isinstance(c, dict) else c)
    return out


def head_vowelled(d):
    for h in d.get('head_templates', []):
        v = h.get('args', {}).get('1')
        if v and re.search('[ً-ْ]', v):
            return v
    for f in d.get('forms', []):
        if 'canonical' in f.get('tags', []) and re.search('[ً-ْ]', f['form']):
            return f['form']
    return ''


def romanization(d):
    for f in d.get('forms', []):
        if 'romanization' in f.get('tags', []):
            return f['form']
    return ''


BAD_GLOSS = re.compile(r'(?i)\b(alternative|plural of|dual of|singulative|elative|diminutive|feminine|masculine|inflection|verbal noun|participle|nisba|form of|spelling of|relative adjective|collective)\b')

# Persons named in the Quran (Quranic Arabic Corpus tags them PN). Spelling, gender and the one-line role are ours;
# the role is only used for the 25 prophets and persons whose identity is stated in the verses cited.
# (lemma, English spelling, gender, role)
QURAN_PERSONS = [
    ('آدَم', 'Adam', 'boy', 'prophet'), ('إِدْرِيس', 'Idris', 'boy', 'prophet'), ('نُوح', 'Nuh', 'boy', 'prophet'),
    ('هُود', 'Hud', 'boy', 'prophet'), ('صالِح', 'Salih', 'boy', 'prophet'), ('إِبْراهِيم', 'Ibrahim', 'boy', 'prophet'),
    ('لُوط', 'Lut', 'boy', 'prophet'), ('إِسْماعِيل', 'Ismail', 'boy', 'prophet'), ('إِسْحاق', 'Ishaq', 'boy', 'prophet'),
    ('يَعْقُوب', 'Yaqub', 'boy', 'prophet'), ('يُوسُف', 'Yusuf', 'boy', 'prophet'), ('أَيُّوب', 'Ayyub', 'boy', 'prophet'),
    ('شُعَيْب', 'Shuaib', 'boy', 'prophet'), ('مُوسَى', 'Musa', 'boy', 'prophet'), ('هارُون', 'Harun', 'boy', 'prophet'),
    ('داوُد', 'Dawud', 'boy', 'prophet'), ('سُلَيْمان', 'Sulaiman', 'boy', 'prophet'), ('إِلْياس', 'Ilyas', 'boy', 'prophet'),
    ('الْيَسَع', 'Alyasa', 'boy', 'prophet'), ('يُونُس', 'Yunus', 'boy', 'prophet'), ('زَكَرِيّا', 'Zakariya', 'boy', 'prophet'),
    ('يَحْيَى', 'Yahya', 'boy', 'prophet'), ('عِيسَى', 'Isa', 'boy', 'prophet'), ('مُحَمَّد', 'Muhammad', 'boy', 'prophet'),
    ('أَحْمَد', 'Ahmad', 'boy', 'prophet-name'), ('عِمْران', 'Imran', 'boy', 'imran'), ('لُقْمان', 'Luqman', 'boy', 'luqman'),
    ('زَيْد', 'Zaid', 'boy', 'zaid'), ('جِبْرِيل', 'Jibril', 'boy', 'angel'), ('مِيكال', 'Mikail', 'boy', 'angel'),
    ('مَرْيَم', 'Maryam', 'girl', 'maryam'),
]

# Editorial removals (11 Dec 2026 review of every row that got a meaning). The source meaning is the dictionary sense of the
# Arabic word, and for these names its first sense is plainly a different word or not a name at all, so the meaning is dropped
# (never replaced by one of ours). The name stays only if it is a Quran person/word with a verse.
DROP_MEANING = {
    'Fajr': 'first sense is a homograph (sinning); the name means dawn but we do not write meanings',
    'Kanza': 'first sense is "sweater"', 'Dawma': 'palm species', 'Faransis': 'ethnonym "Frenchmen"', 'Yunan': 'ethnonym "Greeks"',
    'Jon': 'bay, inlet: not the name', 'Qambar': 'a musical instrument', 'Hanbal': 'fur garment', 'Thamir': 'first sense is a plant',
    'Shahla': 'first sense "want": wrong word', 'Latifa': 'first sense is "joke"', 'Leila': 'first sense "ecstasy of wine"',
    'Ziryab': 'gold; jay', 'Nazrul': 'a vow: different name', 'Baqir': 'first sense "opener, gate"', 'Barak': 'Wiktionary: he who is blessed (unclear, single-source)',
    'Bismillah': 'a phrase, not a name', 'Imad': 'first sense "baptism"', 'Nadia': 'entry only repeats the name', 'Hashim': 'entry only repeats the name',
    'Kawthar': 'source says the meaning is uncertain', 'Saed': 'first sense "forearm"', 'Jabir': 'first sense "bonesetter"', 'Faheem': 'verb gloss "to understand"',
    'Sariyah': 'first sense is a night party of men',
    'Abdul': 'only sense is "slave, bondservant": Abdul is used only as the start of a compound (Abdullah, Abdul Rahman), never alone',
    'Umayya': 'only sense is "servant, slave": not a name meaning', 'Arbad': 'first sense "dingy, blackish"', 'Imtenan': 'abstract noun, single-source',
}
BAD_PART = re.compile(r'(?i)\b(sex|adultery|bedmate|penis|gen\. et spp|Polypterus|Chamaerops|Punica|Garrulus|Rosa canina)\b')

NAME_TOKEN = re.compile(r"^[A-Z][A-Za-z'’\-]*(?: [A-Za-z'’\-]+)?$")


def english_spellings(gloss):
    """'a female given name, Samira, Samirah, and Sameera, from X' -> ['Samira','Samirah','Sameera'] (spellings the source states)."""
    m = re.match(r'^an? (?:male |female |unisex )?given name(?: from \w+)?,\s*(.*)$', gloss)
    if not m:
        return []
    rest = re.split(r', (?:from|equivalent|feminine|masculine|meaning|short|variant|also|a |an )|\bmeaning\b', m.group(1))[0]
    rest = rest.replace(', and ', ', ').replace(' and ', ', ')
    return [t.strip() for t in rest.split(',') if NAME_TOKEN.match(t.strip())]


TRANSLIT = {'š': 'sh', 'ṯ': 'th', 'ḏ': 'dh', 'ġ': 'gh', 'ḫ': 'kh', 'ǧ': 'j', 'ğ': 'j', 'ʿ': '', 'ʕ': '', 'ʾ': '', 'ʔ': '', "'": '', '’': '', 'ʼ': ''}


def plain_spelling(rom):
    """'ʿabd al-ḥafīẓ' -> 'Abd Al Hafiz': a mechanical, sound-for-sound spelling from the source's transliteration (no meaning involved)."""
    t = ''.join(TRANSLIT.get(c, c) for c in rom.lower())
    t = ''.join(c for c in unicodedata.normalize('NFD', t) if unicodedata.category(c) != 'Mn')
    t = re.sub(r'[^a-z \-]', '', t).replace('-', ' ')
    t = ' '.join(w.capitalize() for w in t.split())
    return t if re.match(r'^[A-Z][a-z]+(?: [A-Z][a-z]+)*$', t) else ''


def quoted_meaning(text):
    m = re.search(r'meaning [“"]([^”"]{2,80})[”"]', text)
    return m.group(1) if m else ''


def load_jsonl(path):
    with open(path, encoding='utf8') as fh:
        for line in fh:
            line = line.strip()
            if line:
                try:
                    yield json.loads(line)
                except ValueError:
                    continue


def load_quran(path):
    """lemma skeleton -> {lemma, vow, pn, count, refs[]} from noun segments (names are nouns)."""
    out = {}
    with open(path, encoding='utf8') as fh:
        for line in fh:
            p = line.rstrip('\n').split('\t')
            if len(p) < 4 or p[2] != 'N':
                continue
            tags = p[3].split('|')
            lem = next((t[4:] for t in tags if t.startswith('LEM:')), None)
            if not lem:
                continue
            s, a, _w, _seg = p[0].split(':')
            ref = f'{s}:{a}'
            e = out.setdefault(skel(lem), {'lemma': lem, 'vow': vowelled(lem), 'pn': False, 'count': 0, 'refs': []})
            e['count'] += 1
            e['pn'] = e['pn'] or 'PN' in tags
            if ref not in e['refs']:
                e['refs'].append(ref)
    return out


def english_entry(d):
    """An English Wiktionary given name borrowed from Arabic -> (vowelled Arabic, quoted gloss) or None."""
    gl = d['senses'][0]['glosses'][0] if d.get('senses') else ''
    lines = [x for x in (d.get('etymology_text') or '').split('\n') if x.strip()]
    prose = lines[-1] if lines else ''
    m = re.search(r'Arabic ([؀-ۿ ]+?) \(([^()]*?)\)', prose)
    if not m or 'Arabic' not in (gl + prose) or re.search(r'Germanic|Hebrew|Greek|Latin', gl):
        return None
    arabic = m.group(1).strip()
    if not re.search('[ً-ْ]', arabic):
        return None
    quote = ''
    if '+' not in prose:
        q = re.search(r'[“"]([^”"]{2,80})[”"]', m.group(2))
        quote = q.group(1) if q else ''
    return arabic, quote or quoted_meaning(gl)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ar-full', required=True)
    ap.add_argument('--en-names')
    ap.add_argument('--ur-names')
    ap.add_argument('--quran', required=True)
    ap.add_argument('--date', required=True, help='YYYY-MM-DD: becomes the honest lastmod of the pages')
    ap.add_argument('--out', required=True)
    a = ap.parse_args()

    quran = load_quran(a.quran)

    ar_names, siblings = {}, {}
    for d in load_jsonl(a.ar_full):
        w = d.get('word', '')
        cs = cats_of(d)
        if d.get('pos') == 'name' and ('Arabic male given names' in cs or 'Arabic female given names' in cs):
            ar_names.setdefault(w, []).append(d)
        elif d.get('pos') in ('adj', 'noun') and ' ' not in w:
            siblings.setdefault(skel(w), []).append(d)

    urdu_by_skel = {}
    if a.ur_names:
        for d in load_jsonl(a.ur_names):
            if d.get('pos') == 'name':
                urdu_by_skel.setdefault(skel(d['word']), d['word'])

    def word_meaning(voc):
        """First sense of the Arabic dictionary entry with the same vowelled spelling."""
        entries = [e for e in siblings.get(skel(voc), []) if head_vowelled(e) and vowelled(head_vowelled(e)) == vowelled(voc)]
        entries.sort(key=lambda e: 0 if e.get('pos') == 'adj' else 1)  # names are mostly adjectives (Karim, Jamil) or nouns used as names
        for e in entries:
            parts = []
            for s in (e.get('senses') or [])[:2]:
                g = (s.get('glosses') or [''])[0]
                if g and not BAD_GLOSS.search(g) and not re.search(r'[؀-ۿ]|given name|surname|\bname\b', g) and g not in parts:
                    parts.append(g)
            text = '; '.join(parts)
            if text and len(text) < 110:
                return text
        return ''

    cands = {}

    def add(gender, name, variants, arabic, rom, meaning, msrc):
        key = (skel(arabic), gender)
        c = cands.get(key)
        if c is None:
            cands[key] = c = {'name': name, 'variants': [], 'gender': gender, 'arabic': arabic, 'romanization': rom, 'meaning': '', 'meaningSource': ''}
        elif name != c['name'] and name not in c['variants']:
            c['variants'].append(name)
        for v in variants:
            if v != c['name'] and v not in c['variants']:
                c['variants'].append(v)
        if not c['romanization'] and rom:
            c['romanization'] = rom
        if meaning and not c['meaning']:
            c['meaning'], c['meaningSource'] = meaning, msrc

    for w, entries in ar_names.items():
        if w in EXCLUDE:
            continue
        d = entries[0]
        cs = set().union(*[cats_of(e) for e in entries])
        male, female = 'Arabic male given names' in cs, 'Arabic female given names' in cs
        gloss = d['senses'][0]['glosses'][0]
        voc = head_vowelled(d)
        spell = english_spellings(gloss)
        if not spell:
            ps = plain_spelling(romanization(d))
            if not ps or ' ' in ps:
                continue
            spell = [ps]
        meaning, msrc = quoted_meaning(gloss), 'name-entry'
        if not meaning and voc:
            meaning, msrc = word_meaning(voc), 'word-entry'
        for g in (['boy'] if male and not female else ['girl'] if female and not male else ['boy', 'girl']):
            add(g, spell[0], spell[1:], voc or w, romanization(d), meaning, msrc)

    if a.en_names:
        for d in load_jsonl(a.en_names):
            r = english_entry(d)
            if not r:
                continue
            arabic, quote = r
            gs = d.get('_genders', [])
            meaning, msrc = (quote, 'english-etymology') if quote else (word_meaning(arabic), 'word-entry')
            for g in (['boy'] if gs == ['male'] else ['girl'] if gs == ['female'] else ['boy', 'girl']):
                add(g, d['word'], [], arabic, '', meaning, msrc)

    # same spelling and gender from different Arabic words: keep the one that has a meaning
    best = {}
    for c in cands.values():
        k = (c['name'].lower(), c['gender'])
        if k not in best or (c['meaning'] and not best[k]['meaning']):
            best[k] = c

    # Gender stays as Wiktionary has it. When it lists the same Arabic word as a boy name and as a girl name (under any English
    # spelling), the name is 'both' (shown as "Boy or girl"); we never pick a side ourselves.
    merged = {}
    for (_nm, _g), c in sorted(best.items()):
        k = skel(c['arabic'])
        if k not in merged:
            merged[k] = c
            continue
        m = merged[k]
        if m['gender'] != c['gender']:
            m['gender'] = 'both'
        if c['name'] != m['name'] and c['name'] not in m['variants']:
            m['variants'].append(c['name'])
        for v in c['variants']:
            if v != m['name'] and v not in m['variants']:
                m['variants'].append(v)
        if c['meaning'] and not m['meaning']:
            m['meaning'], m['meaningSource'] = c['meaning'], c['meaningSource']

    persons = {skel(p[0]): p for p in QURAN_PERSONS}
    rows, taken = [], set()
    for _k, c in sorted(merged.items(), key=lambda kv: kv[1]['name'].lower()):
        qe = quran.get(skel(c['arabic']))
        hit = None
        person = persons.get(skel(c['arabic']))
        if person and qe:
            # persons named in the Quran: our spelling (the one Pakistan uses most) leads; the source's spelling stays as a variant
            if c['name'] != person[1]:
                c['variants'] = [c['name']] + [v for v in c['variants'] if v != person[1]]
                c['name'] = person[1]
            hit = {'lemma': qe['lemma'], 'kind': 'name', 'count': qe['count'], 'refs': qe['refs'][:6], 'role': person[3]}
        elif qe and qe['vow'] == vowelled(c['arabic']):
            hit = {'lemma': qe['lemma'], 'kind': 'word', 'count': qe['count'], 'refs': qe['refs'][:6]}
        c['quran'] = hit
        c['urdu'] = urdu_by_skel.get(skel(c['arabic']), '')
        c['origin'] = 'Arabic'
        taken.add(skel(c['arabic']))
        rows.append(c)
    # persons named in the Quran that the name sources do not have: kept with role and verses, no meaning
    for lemma, eng, gender, role in QURAN_PERSONS:
        qe = quran.get(skel(lemma))
        if not qe:
            print('MISSING quran person', lemma, file=sys.stderr)
            continue
        if skel(lemma) in taken:
            continue
        rows.append({'name': eng, 'variants': [], 'gender': gender, 'arabic': qe['lemma'], 'romanization': '', 'meaning': '', 'meaningSource': '',
                     'quran': {'lemma': qe['lemma'], 'kind': 'name', 'count': qe['count'], 'refs': qe['refs'][:6], 'role': role},
                     'urdu': urdu_by_skel.get(skel(lemma), ''), 'origin': 'Arabic'})

    for r in rows:
        if r['name'] in DROP_MEANING:
            r['meaning'], r['meaningSource'] = '', ''
        elif r['meaning']:
            parts = [p.strip() for p in r['meaning'].split(';') if p.strip() and not BAD_PART.search(p) and p.strip().lower() != r['name'].lower()]
            r['meaning'] = '; '.join(parts)
            if not parts:
                r['meaningSource'] = ''

    # a name without a sourced meaning and without a Quran role is never shown anywhere: it does not ship
    rows = [r for r in rows if r['meaning'] or (r['quran'] and r['quran'].get('role'))]

    used = {}
    out = []
    for r in sorted(rows, key=lambda x: (x['name'].lower(), x['gender'])):
        base = re.sub(r'[^a-z0-9]+', '-', r['name'].lower()).strip('-')
        slug = base if base not in used else f"{base}-{r['gender']}"
        i = 2
        while slug in used:
            slug = f'{base}-{i}'
            i += 1
        used[slug] = 1
        o = {'slug': slug, 'name': r['name'], 'variants': r['variants'], 'gender': r['gender'], 'arabic': r['arabic']}
        if r['urdu']:
            o['urdu'] = r['urdu']
        if r['romanization']:
            o['romanization'] = r['romanization']
        if r['meaning']:
            o['meaning'] = r['meaning']
            o['meaningSource'] = r['meaningSource']
        if r['quran']:
            o['quran'] = r['quran']
        o['origin'] = r['origin']
        out.append(o)
    with open(a.out, 'w', encoding='utf8') as fh:
        json.dump({'version': 1, 'generatedOn': a.date, 'names': out}, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    print(len(out), 'names;', sum(1 for r in out if 'meaning' in r), 'with meaning;', sum(1 for r in out if 'quran' in r), 'quran', file=sys.stderr)


if __name__ == '__main__':
    main()
