/**
 * Permanent (308) redirects. next.config.ts serves them and the sitemap gate drops their sources, so a redirecting URL
 * can never sit in sitemap.xml (14 Dec 2026: /tech-telecom/e-passport-fee-in-pakistan was 301'd on 11 Dec but still listed).
 */
export const PERMANENT_REDIRECTS: { source: string; destination: string }[] = [
  { source: '/sbp-policy-rate-pakistan', destination: '/sbp-policy-rate' },
  { source: '/aqi-today-pakistan', destination: '/aqi-pakistan' },
  { source: '/ur/aqi-today-pakistan', destination: '/ur/aqi-pakistan' },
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
]

export const REDIRECT_SOURCES = new Set(PERMANENT_REDIRECTS.map((r) => r.source))
