# SEO keyword plan: how zaviya.pk gets to 5,000 Google views a day

Owner: Claude (main session). Version 2, 2 Dec 2026. Read with `docs/EDITOR-RULES.md` and `~/.zaviya-agents/shared/seo-learnings.md`.
Every number below has a source and a date; update them, do not guess them.

---

## 1. Diagnosis (2 Dec 2026)

| Measure | Value | Source |
|---|---|---|
| Pages indexed by Google | **417** | GSC Page indexing, last update 27 Nov |
| Discovered, not indexed | **42,199**, jumped from ~5K in the last week of November | same, trend chart |
| Crawled, not indexed | 155 | same |
| Clicks, 3 months | 95 (8.8K impressions, CTR 1.1%, average position 8.8) | GSC Performance |
| Google page views, 7 days | 13 of ~1,450 | `zaviya_pageviews` (source = google) |
| Indexable URLs we offer | ~3,155 main sitemap + 3,919 products + category pages | live sitemaps |

### Root causes, in order of damage

1. **Crawl trap: `/compare-products/<a>/<b>`.** Every product page linked to 4-5 "compare with" pairs, and the product
   sitemap listed 3,000 more. With ~70,000 products, that is millions of possible pairs. Google found 40,000+ of them
   ("Anex sandwich maker vs Anex toaster") and queued them ahead of our real pages. These pages were **indexable**.
   *Fixed 2 Dec (PR 309): noindex, `Disallow` in robots.txt, out of the sitemap, links `nofollow`.*
2. **Thin pages dilute site quality.** Google rates a site as a whole. Thousands of one-store product pages (already
   noindex) and ~2,000 `/prices/item/...` pages built from one listing make the average page look thin.
3. **Stale answers on money pages.** `/results/bise-sukkur/class-9` said "Not announced yet, last updated 4 November" in
   December. Category pages said "Laptops from Rs 164" (a cable filed as a laptop). Searchers bounce and Google learns.
   *Fixed 2 Dec: robust "from" price (PR 309) and the results watch (PR 310).*
4. **Titles did not match searches.** Product titles were the store's 150-character listing name; categories said
   "Laptops prices in Pakistan: from Rs 164 | Zaviya". *Fixed 2 Dec (PR 309), see section 5.*
5. **Young domain, almost no links.** Real, slow fix: section 8.

---

## 2. How Google ranking works (what we act on)

Google does three separate things. A page must pass each one.

| Step | Google asks | What decides it | What we control |
|---|---|---|---|
| **Crawl** | Is this URL worth fetching today? | Crawl budget: site popularity (links), server speed, how many earlier URLs were useful vs junk | No traps, clean sitemaps with true `lastmod`, fast pages, internal links to the pages that matter |
| **Index** | Does this page add something the index lacks? | Unique facts, depth, not a copy of another page, site-wide quality | One page per intent, real data (all stores, history, official source), noindex thin pages |
| **Rank** | For this exact search, which page answers best? | Relevance (words in title/H1/first lines), usefulness vs the other 10 results, trust (links, brand searches, E-E-A-T), freshness for time-bound searches, searcher behaviour (clicks and no return to Google) | Title = the search; answer in line 1; complete table; date and source; FAQ from "People also ask"; fast mobile page |

**Meta keywords are ignored by Google** (since 2009). Title, H1, first paragraph, structured data, internal anchor text
and the description (for click rate) are what matter.

### How a young site wins

- **Long tail first.** "samsung a17 price in pakistan pta" has fewer searches than "mobile prices", but the top 10 are weak.
  Thousands of such searches add up.
- **Freshness searches reset.** On result day, petrol price day, or a notification day, Google prefers the newest
  correct page. We must be first and correct.
- **Be the best answer on the page.** For a price search: every store side by side, PTA/non-PTA/JV, price history,
  "good time to buy". Competitors (qeemat, mega, priceoye) show one store or stale prices.
- **Never target what we cannot win yet:** "9th class result" (ilmkidunya, result.pk own it for 10+ years).

---

## 3. Keyword research method (free tools only)

| Source | How | What it gives |
|---|---|---|
| Google autocomplete, Pakistan | `suggestqueries.google.com/complete/search?client=firefox&gl=pk&hl=en&q=<seed>`; seed + a..z, 0..9 | Real searches, ordered by popularity |
| Search Console | Queries, last 28 days, position 5-30, impressions > 10 | Searches where we already appear: the fastest wins |
| Google Trends PK | Past 7 days, rising | Spikes to catch early |
| "People also ask" / related searches | Open the SERP | FAQ questions and variants |
| Calendar | Section 7 | Searches that come back every year |

**Scoring a keyword (0-3 each, act on 6+):** demand (autocomplete position, Trends) · weakness of the top 3 (stale, one
store, wrong, slow) · our fit (do we have the data?) · effort (template change vs new data source).

**One page per intent.** "macbook price in pakistan" and "macbook air m4 price in pakistan" are different intents
(category vs model). "macbook price in pakistan under 1 lakh" is a budget page. Never two pages for one intent.

Live list: `~/.zaviya-agents/shared/keywords.md` (keyword | intent | our page | top 3 | our rank | checked).

### Seed keywords found 2 Dec (autocomplete, gl=pk)

- Results: "9th class result 2026 lahore board", "sukkur board result 2026 class 9", "result 2026 2nd annual",
  "roll number slip 2nd annual 2026", "date sheet 2027 class 9/10/12"
- Phones: "samsung a07/a17/a57 price in pakistan", "iphone 17 price in pakistan pta / non pta / jv"
- Laptops: "macbook price in pakistan", "macbook price in pakistan under 1 lakh / under 50 000"
- Rates: "petrol price in pakistan 2 december 2026", "petrol price in pakistan tomorrow", gold, dollar
- Government: "bisp 8171 web portal", "prize bond check online 750", "prize bond schedule 2026"
- Seasonal: "winter vacation in punjab 2026 notification", Sindh, KP, Islamabad

---

## 4. What we build, by page type

### 4.1 Product pages `/product/<id>` (indexed when 2+ stores)
- Title: `<clean name> Price in Pakistan (<Month Year>): Rs <best>`; H1 `<clean name> price in Pakistan`. **Done (PR 309).**
- Next: PTA / non-PTA / JV rows for phones; "lowest in 30 days" line; Product + AggregateOffer schema check;
  specs table in plain text; 3-5 FAQs from "People also ask".

### 4.2 Results `/results/<board>/<class>`
- **Results watch (PR 310):** every 30 minutes it opens each board's site and Google News. A new official result link
  marks the exam announced with its source; news is stored as a signal for the editor. Boards that answer get
  "checked today". Sites blocked from our EU server (FBISE, Faisalabad, Rawalpindi, Sukkur) rely on news signals.
- On result day: page update within 30 minutes, a short news story linking to it, GSC indexing request, home band link.
- Add pass percentage, position holders and gazette link only from the board.
- **Data gap:** Sindh, KP and Balochistan boards have no exam rows for 2026; fill them from official notices with a source.
- Next result spike: **Punjab supplementary 9th/10th, expected 8 Dec 2026, 9 boards.**

### 4.3 Category pages `/prices/c/...`
- Title `<Category> Price in Pakistan (<Month Year>): from Rs X`; "from" price ignores items under 20% of the median;
  intro with count, typical price; "By budget" links. **Done (PR 309).**

### 4.4 Budget pages `/prices/c/<category>/under-<rupees>` (new, PR 309)
- "Laptops under Rs 1 lakh in Pakistan (December 2026): N options". Fixed steps 15k-5 lakh; only with 5+ real products.
- Next: a written "best picks" paragraph per budget for the top 10 searches (phones, laptops, ACs, LED TVs, bikes).

### 4.5 Rate pages (gold, dollar, petrol)
- Already #1-2 for some fee/rate tools. Next: dated titles ("Petrol price in Pakistan today, 2 December 2026"),
  "tomorrow" answer near the 15th and month-end (OGRA review dates), history table.

### 4.6 News
- Max 40 stories/day (cap since 5 Nov). Each must name its source and add one fact.
- Explainers of searched questions ("BISP 8171 payment check December 2026") beat rewrites.

### 4.7 Pages to keep out of Google
- `/compare-products/*` (done), single-store products (already noindex), filtered/sorted lists (already noindex).
- To review: `/prices/item/*` (2,033 indexed URLs from one listing each): merge into `/product/` or noindex the thin ones.

---

## 5. On-page checklist (every page we want ranked)

1. Title ≤ 60 characters, starts with the search ("Samsung A17 price in Pakistan"), has the month or date when it changes.
2. Meta description ≤ 155 characters with the answer (price, date, count) so the click is worth it.
3. One H1 that repeats the search; first sentence answers it with a number and a source.
4. A table or list with the full answer (all stores, all boards, all cities).
5. "Last checked <time>" from real data, never a made-up time.
6. FAQ: 3-5 questions from "People also ask", answered from our data.
7. Internal links: from the home band, the parent hub and related pages, with the search words as anchor text.
8. Structured data true to the page (Product/Offer, BreadcrumbList, FAQPage only when shown, NewsArticle).
9. Mobile: first answer visible without scrolling; page under 2.5 s.

---

## 6. Technical hygiene

- robots.txt: block traps (`/compare-products/`, search, `?q=`). Sitemaps: only indexable URLs with true `lastmod`.
- Watch GSC "Discovered, not indexed": after PR 309 it should fall over 2-6 weeks as Google drops the blocked URLs.
- Server: keep 5xx at 0; first byte < 600 ms on money pages (edge cache on /prices since PR 306).
- Request indexing (URL inspection) for at most ~10 new or fixed money pages a day.

---

## 7. Pakistan search calendar

| Month | Searches |
|---|---|
| Dec | Supplementary SSC results (Punjab ~8 Dec), winter vacations, petrol 15th/31st, prize bond draws, date sheets 2027 |
| Jan-Feb | Supplementary HSSC results (~12 Jan), date sheets, roll number slips |
| Mar-May | Board exams, roll slips, admissions, Ramadan timings, Eid holidays |
| Jun | Budget, tax, salary increase, petrol 1 Jul |
| Jul-Oct | **Matric and inter results (the year's biggest spike)**, MDCAT, university admissions |
| All year | Gold, dollar, petrol, BISP 8171, prize bond results, jobs, new phone launches |

---

## 8. Authority and brand (T1 "zaviya")

Real only: Medium/LinkedIn posts by the team with a "Zaviya" link, Google Business Profile, Bing Webmaster, press and
partner mentions, data others cite (price index, results tables). No bought links.

---

## 9. Operating loop

**Daily (Claude, main session; the `zaviya-keyword-desk` routine stays OFF until Claude switches it on):**
1. GSC: queries at position 5-30; Page indexing once a week.
2. Results watch signals (`/api/pipeline/results/signals`): confirm news signals, update exams with sources.
3. Pick 3-5 keywords (score 6+), improve or build their pages, request indexing.
4. Rank check of 10 tracked keywords; one line in `seo-learnings.md` (what moved, why we think so).

**Weekly:** indexed count, discovered count, Google views/day, clicks; change method when a test fails twice.

### Targets (measured, not promised)

| By | Indexed pages | Google views/day | Leading signal |
|---|---|---|---|
| 16 Dec 2026 | 600+ | 20+ | discovered-not-indexed falling; supplementary result days |
| 15 Jan 2027 | 1,500+ | 100+ | budget and model price pages appearing in GSC queries |
| 31 Mar 2027 | 3,000+ | 500+ | date sheets, roll slips, phones |
| Aug 2027 (results season) | 5,000+ | 5,000 on result days | results watch first on announcement |

If indexed pages do not rise by 16 Dec, the next suspect is site quality (section 1, cause 2): prune `/prices/item` and
single-listing pages harder before building anything new.
