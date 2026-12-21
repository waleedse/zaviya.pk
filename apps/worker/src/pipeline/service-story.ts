/**
 * Service stories: news a reader can act on (a job, a visa rule, a scholarship, a result, a last date, a scheme, a price).
 *
 * Why (22 Dec 2026): all pipeline stories are noindex unless somebody opts them in, and nobody did: 0 of 188 stories of
 * 16-20 Dec could be found in Google, Bing or ChatGPT search. The stories people do open are service stories (jobs
 * abroad, visas, scholarships, schemes, prize bonds, results). So the worker now opts these in by itself, within the cap.
 */
const SERVICE =
  /\b(jobs?|vacanc(?:y|ies)|recruit(?:ment|ing)?|hiring|internships?|scholarships?|admissions?|fellowships?|registration|register|apply|applications?|applicants|last date|deadline|date ?sheets?|exam schedule|mock exams?|roll number|merit lists?|results?|visas?|work permits?|blue card|passports?|cnic|nicop|b-form|pakid|sims?|driving licen[cs]es?|attestation|token tax|prize bonds?|petrol prices?|diesel prices?|gold (?:rates?|prices?)|dollar rate|milk price|electricity (?:tariff|bills?|price)|load ?shedding|(?:winter|summer|school) (?:vacations?|holidays)|public holidays?|laptops?|chromebooks?|macbooks?|e-bikes?|bisp|8171|(?:loan|housing|relief|subsidy|bike|taxi) schemes?|traffic plan|roads? closed|flights? (?:start|resume)|helpline)\b/i

/** The same words in crime, court, politics and ceremony stories: nothing there for the reader to do. */
const NOT_SERVICE =
  /\b(arrest(?:s|ed)?|remand|murder|killed|dead|dies|blast|attack(?:s|ed)?|terror\w*|suspects?|busts?|gang|smuggl\w*|court|lhc|ihc|high court|protests?|sit-ins?|condemns?|praises?|vows?|slams?|criticis\w*|talks|summit|convocation|mou|wickets?|quarterly results|profit)\b/i

/** Same floor as MIN_SERVICE_WORDS in apps/web/src/lib/index-policy.ts */
export const MIN_SERVICE_WORDS = 300
export const countWords = (s: string): number => s.split(/\s+/).filter(Boolean).length

/** Desks whose stories are not about doing something in Pakistan */
const NOT_SERVICE_DESKS = new Set(['cricket', 'sports', 'world', 'entertainment'])

export function isServiceStory(title: string | null | undefined, words: number, category?: string | null): boolean {
  if (!title || words < MIN_SERVICE_WORDS || NOT_SERVICE_DESKS.has(category ?? '')) return false
  return SERVICE.test(title) && !NOT_SERVICE.test(title)
}
