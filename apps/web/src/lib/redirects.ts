/**
 * Permanent (308) redirects. next.config.ts serves them and the sitemap gate drops their sources, so a redirecting URL
 * can never sit in sitemap.xml (14 Dec 2026: /tech-telecom/e-passport-fee-in-pakistan was 301'd on 11 Dec but still listed).
 */
export const PERMANENT_REDIRECTS: { source: string; destination: string }[] = [
  { source: '/sbp-policy-rate-pakistan', destination: '/sbp-policy-rate' },
  { source: '/lpg-price-pakistan', destination: '/lpg-price-today-pakistan' },
  { source: '/prices/lpg', destination: '/lpg-price-today-pakistan' },
  { source: '/aqi-today-pakistan', destination: '/aqi-pakistan' },
  { source: '/ur/aqi-today-pakistan', destination: '/ur/aqi-pakistan' },
  // 26 Dec 2026: the hand-edited chicken page stood still at 22 October; the PBS page updates itself every week
  { source: '/chicken-price-pakistan', destination: '/prices/meat-chicken-eggs/live-chicken-price' },
  { source: '/ur/chicken-price-pakistan', destination: '/prices/meat-chicken-eggs/live-chicken-price' },
  { source: '/zaviya-news', destination: '/about' },
  { source: '/ur/zaviya-news', destination: '/ur/about' },
  // One URL per query (11 Dec 2026): the two e-passport fee articles split 'e passport fee pakistan' with the fee tool page
  // (GSC: 66 vs 58 impressions). A canonical/noindex is only a hint; a 301 hands their signals to the tool page.
  { source: '/tech-telecom/e-passport-fee-in-pakistan', destination: '/passport-fee-pakistan' },
  { source: '/pakistan/pakistan-e-passport-fee-new-rates-validity-pages', destination: '/passport-fee-pakistan' },
  { source: '/tech-telecom/pakistan-e-passport-fee-new-rates-validity-pages', destination: '/passport-fee-pakistan' },
  // 12 Oct articles whose URL is the tool query itself, with October numbers (petrol Rs398, gold $4,206); noindexed, now 301.
  { source: '/pakistan/petrol-price-in-pakistan-today', destination: '/petrol-price-today-pakistan' },
  { source: '/business/gold-rate-in-pakistan-today-spot-gold-4206', destination: '/gold-rate-today-pakistan' },
  // 25 Dec 2026: removed on 13 Dec but still in Google's list, and a live page answers the same question.
  { source: '/trending/petrol-price-in-pakistan-today-cut-rs2-71-october-14', destination: '/petrol-price-today-pakistan' },
  { source: '/business/petrol-price-hike-in-pakistan-today', destination: '/petrol-price-today-pakistan' },
  { source: '/business/gold-rates-in-pakistan-rise-to-rs440836-per-tola', destination: '/gold-rate-today-pakistan' },
  { source: '/business/gold-price-pakistan-today-falls-rs3000-per-tola', destination: '/gold-rate-today-pakistan' },
  { source: '/business/sbp-interest-rate-pakistan-policy-meeting-october-26', destination: '/sbp-policy-rate' },
  { source: '/education-jobs/bise-sargodha-1st-year-result-2026-first-punjab-boards', destination: '/results/bise-sargodha/class-11' },
  { source: '/education-jobs/cm-it-internship-registration-punjab', destination: '/education-jobs/punjab-opens-pre-registration-cm-it-internship-program' },
  { source: '/pakistan/punjab-e-bike-scheme-1-3-million-registrations', destination: '/pakistan/punjab-e-bike-scheme-100000-bikes-distribution' },
  // 26 Dec 2026: three Basant stories, one page for the question. Two were removed on 13 Dec, the third left Google's list.
  { source: '/pakistan/lhc-dismisses-basant-plea-premature-10-day-celebrations', destination: '/basant-2027-lahore' },
  { source: '/pakistan/basant-2027-lahore-safety-rules-march-12-14', destination: '/basant-2027-lahore' },
  { source: '/pakistan/lahore-basant-2027-date-revised-march-12-14', destination: '/basant-2027-lahore' },
  // 27 Dec 2026: the story had the dates only, the page has the dates and every board's fee. The November fee story was removed on 13 Dec.
  { source: '/education-jobs/punjab-board-matric-admission-2027-fee-windows', destination: '/results/matric-admission-fee-2027' },
  { source: '/education-jobs/punjab-board-10th-class-fees-rise-march-2027', destination: '/results/matric-admission-fee-2027' },
  // 2 Jan 2027: the November story stopped at the last OGRA maximum; the LPG page has every month.
  { source: '/business/lpg-price-pakistan-today-falls-rs50-80-per-kg', destination: '/lpg-price-today-pakistan' },
]

export const REDIRECT_SOURCES = new Set(PERMANENT_REDIRECTS.map((r) => r.source))
