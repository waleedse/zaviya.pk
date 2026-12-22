/**
 * Service stories: news a reader can act on (a job, a visa rule, a scholarship, a result, a last date, a scheme, a price).
 *
 * Why (22 Dec 2026): all pipeline stories are noindex unless somebody opts them in, and nobody did: 0 of 188 stories of
 * 16-20 Dec could be found in Google, Bing or ChatGPT search. The stories people do open are service stories (jobs
 * abroad, visas, scholarships, schemes, prize bonds, results). So the worker now opts these in by itself, within the cap.
 */
const SERVICE =
  /\b(jobs?|vacanc(?:y|ies)|recruit(?:ment|ing)?|hiring|internships?|scholarships?|admissions?|fellowships?|registration|register|apply|applications?|applicants|last date|deadline|date ?sheets?|exam schedule|mock exams?|roll number|merit lists?|results?|visas?|work permits?|blue card|passports?|cnic|nicop|b-form|pakid|sims?|driving licen[cs]es?|attestation|token tax|prize bonds?|petrol prices?|diesel prices?|gold (?:rates?|prices?)|dollar rate|milk price|electricity (?:tariff|bills?|price)|load ?shedding|(?:winter|summer|school) (?:vacations?|holidays)|(?:public|bank|consecutive) holidays?|holiday weekend|stipends?|laptops?|chromebooks?|macbooks?|e-bikes?|bisp|8171|(?:loan|housing|relief|subsidy|bike|taxi|solar) schemes?|traffic plan|roads? closed|flights? (?:start|resume)|helpline)\b/i

/** The same words in crime, court, politics and ceremony stories: nothing there for the reader to do. */
const NOT_SERVICE =
  /\b(arrest(?:s|ed)?|remand|murder|killed|dead|dies|blast|attack(?:s|ed)?|terror\w*|suspects?|busts?|gang|smuggl\w*|court|lhc|ihc|high court|protests?|sit-ins?|condemns?|praises?|vows?|slams?|criticis\w*|talks|summit|convocation|mou|wickets?|quarterly results|profit)\b/i

/** Same floor as MIN_SERVICE_WORDS in apps/web/src/lib/index-policy.ts */
export const MIN_SERVICE_WORDS = 300
export const countWords = (s: string): number => s.split(/\s+/).filter(Boolean).length

/** Desks whose stories are not about doing something in Pakistan */
const NOT_SERVICE_DESKS = new Set(['cricket', 'sports', 'world', 'entertainment'])

/** Same words, another country's readers: Indian exams, US deals, football managers' jobs. */
const FOREIGN =
  /\b(india|indian|indians|modi|delhi|mumbai|upsc|cbse|neet|bihar|rajasthan|kerala|uttar pradesh|bangladesh|nigeria|kenya|ghana|walmart|amazon|black friday|wall street|s&p|nasdaq|jobless claims|payrolls|premier league|manager|coach|bollywood|netflix)\b/i

/** "Headline - Outlet" (Google News) without the outlet: "Career Bridge" or "Rozee Jobs" must not make a story a service story. */
const withoutOutlet = (t: string): string => t.replace(/\s[-–|]\s[^-–|]{2,40}$/, '')

/**
 * A service story judged from the headline alone, before anything is written. It only decides the ORDER of work (triage, pitch,
 * writer, publish slot) inside the same daily cap; the model, the editor and QA still decide whether the story runs.
 */
export function isServiceTitle(title: string | null | undefined, category?: string | null): boolean {
  if (!title || NOT_SERVICE_DESKS.has(category ?? '')) return false
  const t = withoutOutlet(title)
  return SERVICE.test(t) && !NOT_SERVICE.test(t) && !FOREIGN.test(t)
}

/** A cluster is a service cluster when its headline, or most of its items, read like one. */
export function isServiceCluster(c: { headline?: string | null; items?: { title: string }[] }): boolean {
  if (isServiceTitle(c.headline)) return true
  const items = c.items ?? []
  const n = items.filter((i) => isServiceTitle(i.title)).length
  return n > 0 && n * 2 > items.length
}

/**
 * BullMQ priority on the write queue (lower first). 22 Dec 2026: the writer has about 90 calls per 5 h for triage, writing and
 * QA together and 970 jobs were waiting; approved scholarships, visa and job stories went stale behind ordinary ones.
 */
export function writePriority(o: { title?: string | null; category?: unknown; suggested?: unknown }): number {
  if (o.suggested === 'breaking' || isServiceTitle(o.title, typeof o.category === 'string' ? o.category : null)) return 1
  return o.suggested === 'high' ? 2 : 3
}

export function isServiceStory(title: string | null | undefined, words: number, category?: string | null): boolean {
  if (!title || words < MIN_SERVICE_WORDS || NOT_SERVICE_DESKS.has(category ?? '')) return false
  return SERVICE.test(title) && !NOT_SERVICE.test(title)
}
