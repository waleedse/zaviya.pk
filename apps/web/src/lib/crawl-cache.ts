/** ZAV-229: edge caching for HTML and the sitemap window, kept in one place so it can be tested. */

/**
 * Cloudflare stamped its 4 h default max-age on pages that only had s-maxage, and a 60 s edge TTL made Googlebot hit
 * the slow origin most of the time. Browsers always revalidate; the edge keeps a page 5 min and may serve it up to 60 s
 * stale while it refreshes, so breaking news on the home page is never older than about 6 min.
 */
// 9 Dec 2026 (SEO Rank Fixer audit + curl as Googlebot): after the 5 min edge TTL, articles took 1.4-3.1 s from the origin
// (cached 0.44 s). A day of stale-while-revalidate lets Cloudflare answer at once with the last copy and refresh it in the
// background, so crawlers never wait; pages stay fresh within ~5 min for anyone after the first request past expiry.
export const HTML_CACHE_CONTROL = 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400'

/**
 * Prices pages change at most a few times a day, but a cold render takes 3-8 s (1 Dec: /prices first load 8.1 s, cached
 * 0.4 s). Let the edge keep them 30 min and serve a stale copy for up to a day while it refreshes in the background,
 * so Google and readers almost never wait for the origin. Browsers still revalidate.
 */
export const PRICES_CACHE_CONTROL = 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400'

/** Prices paths that get PRICES_CACHE_CONTROL; listed after the HTML rule in next.config so they win. */
export const PRICES_HEADER_SOURCES = ['/prices', '/prices/:path*', '/ur/prices', '/ur/prices/:path*']

/**
 * Pages that change on an event (a result, a vacation notice, a new city rate list, the daily fuel price). 22-24 Dec 2026: the origin had the new
 * facts within minutes, but the public copy stayed old for up to 30 min. There is no Cloudflare purge token on the server,
 * so the edge keeps these pages one minute and may serve a stale copy for one more, never for a day.
 */
export const EVENT_CACHE_CONTROL = 'public, max-age=0, s-maxage=60, stale-while-revalidate=60'

/** Event paths that get EVENT_CACHE_CONTROL; listed after the prices rule in next.config so they win. */
export const EVENT_HEADER_SOURCES = ['/results', '/results/:path*', '/winter-vacations-2026-27', '/winter-vacations-2026-27/:path*', '/prices/rate-list/:path*', '/petrol-price-today-pakistan', '/banks-open-today-pakistan', '/school-closed-tomorrow-pakistan'].flatMap((p) => [p, `/ur${p}`])

/** Paths that must not get the HTML header: API, admin, build assets, embeds, share cards and anything with a file extension. */
export const HTML_HEADER_SOURCE = '/((?!api|admin|_next|embed|card|.*\\..*).*)'

/** sitemap.xml lists articles from the last 7 days; older ones stay reachable through category, tag and latest pages. */
export const SITEMAP_ARTICLE_DAYS = 7

export const sitemapArticleCutoff = (now: Date = new Date()): string =>
  new Date(now.getTime() - SITEMAP_ARTICLE_DAYS * 24 * 3600 * 1000).toISOString()
