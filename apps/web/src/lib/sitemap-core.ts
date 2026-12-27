import type { MetadataRoute } from 'next'
import { CATEGORIES, DATA_PAGES } from '@zaviya/shared'
import { PK_CITIES } from './prayer-times'
import { vacationRegionPath, vacationsHubPath, VACATION_REGIONS } from './vacations'
import { INTER_DATE_SHEET_PATH, INTER_SUPPLEMENTARY_PATH, MATRIC_DATE_SHEET_PATH, MATRIC_FEE_PATH, MATRIC_SUPPLEMENTARY_PATH, resultsPath } from './result-boards'
import { DATE_SHEET_UPDATED } from './date-sheet-2027'
import { MATRIC_FEE_UPDATED } from './matric-admission-fee-2027'
import { INTER_DATE_SHEET_UPDATED } from './inter-date-sheet-2027'
import { REDIRECT_SOURCES } from './redirects'
import { CORE_TOOL_LASTMOD, CORE_TOOL_PATHS, NAMAZ_SITEMAP_CITY_COUNT, URDU_SITEMAP_PATHS, urduIndexable } from './index-scope'

export type SitemapEntry = MetadataRoute.Sitemap[number]

/** English pages that always exist: home, about, category hubs, rates, tools, namaz hub and top cities, vacations. */
export function staticCoreEntries(siteUrl: string): SitemapEntry[] {
  const at = (path: string, changeFrequency: SitemapEntry['changeFrequency'], priority: number): SitemapEntry => ({
    url: path === '/' ? siteUrl : `${siteUrl}${path}`,
    changeFrequency,
    priority,
  })
  const out: SitemapEntry[] = [at('/', 'hourly', 1), at('/about', 'monthly', 0.7)]
  for (const c of CATEGORIES) out.push(at(`/${c.slug}`, 'hourly', 0.8))
  for (const d of DATA_PAGES) out.push(at(`/${d.slug}`, 'daily', 0.9))
  for (const p of CORE_TOOL_PATHS) {
    const e = at(p, p.includes('prize-bond') ? 'daily' : 'weekly', 0.9)
    const lm = CORE_TOOL_LASTMOD[p]
    out.push(lm ? { ...e, lastModified: lm } : e)
  }
  // Namaz timings: the hub (it shows the first city) and the next nine biggest cities only
  out.push(at('/namaz-timings', 'daily', 0.9))
  for (const c of PK_CITIES.slice(1, NAMAZ_SITEMAP_CITY_COUNT)) out.push(at(`/namaz-timings/${c.slug}`, 'daily', 0.8))
  out.push(at(vacationsHubPath(), 'daily', 0.9))
  for (const r of VACATION_REGIONS) out.push(at(vacationRegionPath(r.slug), 'daily', 0.8))
  out.push(at(resultsPath(), 'daily', 0.9))
  out.push(at(MATRIC_SUPPLEMENTARY_PATH, 'hourly', 0.9))
  out.push(at(INTER_SUPPLEMENTARY_PATH, 'hourly', 0.9))
  out.push({ ...at(MATRIC_DATE_SHEET_PATH, 'daily', 0.9), lastModified: DATE_SHEET_UPDATED })
  out.push({ ...at(MATRIC_FEE_PATH, 'daily', 0.9), lastModified: MATRIC_FEE_UPDATED })
  out.push({ ...at(INTER_DATE_SHEET_PATH, 'daily', 0.9), lastModified: INTER_DATE_SHEET_UPDATED })
  return out
}

/** The Urdu pages that are indexed and render in Urdu: each points at its English twin and back. */
export function urduCoreEntries(siteUrl: string): SitemapEntry[] {
  return URDU_SITEMAP_PATHS.filter(urduIndexable).flatMap((ur) => {
    const en = ur === '/ur' ? '/' : ur.replace(/^\/ur/, '')
    const languages = { en: en === '/' ? siteUrl : `${siteUrl}${en}`, ur: `${siteUrl}${ur}`, 'x-default': en === '/' ? siteUrl : `${siteUrl}${en}` }
    return [
      { url: languages.en, changeFrequency: 'daily' as const, priority: 0.9, alternates: { languages } },
      { url: languages.ur, changeFrequency: 'daily' as const, priority: 0.8, alternates: { languages } },
    ]
  })
}

/**
 * Last gate: English URLs once, and an /ur/ URL only when the Urdu policy lists it. Alternates may only name indexable pages.
 * Anything else is dropped here so a new code path can never put a noindex or redirecting page back into the sitemap.
 */
export function enforceSitemapPolicy(entries: SitemapEntry[]): SitemapEntry[] {
  const seen = new Set<string>()
  const out: SitemapEntry[] = []
  for (const e of entries) {
    const path = e.url.replace(/^https?:\/\/[^/]+/, '') || '/'
    if ((path === '/ur' || path.startsWith('/ur/')) && !urduIndexable(path)) continue
    if (REDIRECT_SOURCES.has(path)) continue
    if (seen.has(e.url)) continue
    seen.add(e.url)
    const langs = e.alternates?.languages as Record<string, string> | undefined
    if (langs) {
      const kept = Object.fromEntries(Object.entries(langs).filter(([, u]) => urduIndexable(u.replace(/^https?:\/\/[^/]+/, '') || '/') || !/^https?:\/\/[^/]+\/ur(\/|$)/.test(u)))
      out.push({ ...e, alternates: Object.keys(kept).length > 1 ? { languages: kept } : undefined })
    } else out.push(e)
  }
  return out
}
