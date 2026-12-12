import type { MetadataRoute } from 'next'
import { DATA_PAGES, CATEGORIES } from '@zaviya/shared'
import { getPayloadClient } from '@/lib/payload'
import { siteUrl as getSiteUrl } from '@/lib/seo'
import { urduEnabled } from '@/lib/i18n'
import { PK_CITIES } from '@/lib/prayer-times'
import { sitemapArticleCutoff } from '@/lib/crawl-cache'
import { getArchiveDays, getStoryDigests } from '@/lib/queries'
import { archivePath } from '@/lib/archive'
import { phoneSitemapEntries } from '@/lib/phones/sitemap'
import { offerSitemapEntries } from '@/lib/offers/sitemap'
import { applianceSitemapEntries } from '@/lib/appliances/sitemap'
import { boardPath, classPath, resultsPath } from '@/lib/result-boards'
import { closuresPath, vacationRegionPath, vacationsHubPath, VACATION_REGIONS } from '@/lib/vacations'
import { RATE_FAMILIES, rateDayPath, rateHistoryPath } from '@/lib/rate-history'
import { getRateDays } from '@/lib/rate-history-data'
import { allPaths as namesAllPaths, namesLastmod } from '@/lib/baby-names-data'
import { nextReviewFacts, nextReviewUpdatedAt, pendingReviewDate } from '@/lib/petrol-next-review'
import { getBoards } from '@/lib/results-data'
import { dailyStorySlug, DIGEST_MIN, WEB_STORY_DAYS, webStoriesPath } from '@/lib/web-stories'

export const revalidate = 600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl()
  const payload = await getPayloadClient()
  const entries: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: 'hourly', priority: 1 },
    { url: `${siteUrl}/ur`, changeFrequency: 'hourly', priority: 1 },
  ]

  for (const c of CATEGORIES) {
    const languages = { en: `${siteUrl}/${c.slug}`, ur: `${siteUrl}/ur/${c.slug}` }
    entries.push({ url: languages.en, changeFrequency: 'hourly', priority: 0.8, alternates: { languages } })
    entries.push({ url: languages.ur, changeFrequency: 'hourly', priority: 0.8, alternates: { languages } })
  }

  for (const d of DATA_PAGES) {
    entries.push({
      url: `${siteUrl}/${d.slug}`,
      changeFrequency: 'daily',
      priority: 0.9,
    })
  }

  // Daily tools: namaz timings for every city and the baby names finder.
  entries.push({ url: `${siteUrl}/namaz-timings`, changeFrequency: 'daily', priority: 0.9 })
  for (const c of PK_CITIES.slice(1)) {
    entries.push({ url: `${siteUrl}/namaz-timings/${c.slug}`, changeFrequency: 'daily', priority: 0.8 })
  }
  // Baby names (English only in the sitemap): hub, boys, girls, Quran, letter pages with 15+ names, and names with enough content.
  // lastmod = the day the names data file was built, so it moves only when the data really changes.
  const namesMod = new Date(namesLastmod())
  for (const p of namesAllPaths()) {
    entries.push({ url: `${siteUrl}${p}`, lastModified: namesMod, changeFrequency: 'monthly', priority: p === '/baby-names' ? 0.8 : 0.6 })
  }
  entries.push({ url: `${siteUrl}/prize-bond-schedule`, changeFrequency: 'weekly', priority: 0.8 })
  for (const d of [100, 200, 750, 1500]) entries.push({ url: `${siteUrl}/prize-bond-list/rs-${d}`, changeFrequency: 'daily', priority: 0.9 })
  entries.push({ url: `${siteUrl}/passport-fee-pakistan`, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/cnic-fee-pakistan`, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/driving-licence-fee-punjab`, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/token-tax-punjab`, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/chicken-price-pakistan`, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/fuel-relief-9771-pakistan`, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/atl-filer-status-check-pakistan`, changeFrequency: 'monthly', priority: 0.8 })
  entries.push({ url: `${siteUrl}/bisp-8171-pakistan`, changeFrequency: 'daily', priority: 0.9 })
  entries.push({ url: `${siteUrl}/loan-emi-calculator-pakistan`, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/sbp-policy-rate`, changeFrequency: 'daily', priority: 0.9 })
  entries.push({ url: `${siteUrl}/income-tax-return-deadline-pakistan`, changeFrequency: 'daily', priority: 0.9 })
  entries.push({ url: `${siteUrl}/aqi-pakistan`, changeFrequency: 'hourly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/weather`, changeFrequency: 'hourly', priority: 0.9 })
  for (const c of PK_CITIES) {
    entries.push({ url: `${siteUrl}/weather/${c.slug}`, changeFrequency: 'hourly', priority: 0.8 })
  }
  entries.push({ url: `${siteUrl}/riyal-dirham-rate-pakistan`, changeFrequency: 'daily', priority: 0.9 })
  entries.push(...(await phoneSitemapEntries(siteUrl)))
  entries.push(...(await applianceSitemapEntries(siteUrl)))
  entries.push(...(await offerSitemapEntries(siteUrl)))
  entries.push({ url: `${siteUrl}/latest`, changeFrequency: 'hourly', priority: 0.8 })
  entries.push({ url: `${siteUrl}/web-stories`, changeFrequency: 'hourly', priority: 0.6 })
  entries.push({ url: `${siteUrl}/widgets`, changeFrequency: 'monthly', priority: 0.6 })

  entries.push({ url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.7 })
  entries.push({ url: `${siteUrl}/ur/about`, changeFrequency: 'monthly', priority: 0.5 })

  const pages = await payload.find({ collection: 'pages', limit: 50, depth: 0 })
  // /p/about redirects to /about, so it stays out of the sitemap
  for (const p of pages.docs.filter((d) => d.slug !== 'about')) {
    entries.push({ url: `${siteUrl}/p/${p.slug}`, changeFrequency: 'monthly', priority: 0.5 })
    entries.push({ url: `${siteUrl}/ur/p/${p.slug}`, changeFrequency: 'monthly', priority: 0.5 })
  }

  const articles = await payload.find({
    collection: 'articles',
    where: {
      and: [{ _status: { equals: 'published' } }, { workflow: { not_equals: 'retracted' } },
        // ZAV-229: only the last 7 days; older stories are reached through the hubs, tags and /latest
        { publishedAt: { greater_than_equal: sitemapArticleCutoff() } },
          // Thin rewrites are noindex (5 Nov): a sitemap must not list them
          { 'seo.noindex': { not_equals: true } },
          { 'seo.gone': { not_equals: true } },
          // a story canonicalised to another page (seo.canonical) is not its own page: keep it out too
          { 'seo.canonical': { exists: false } },
      ],
    },
    locale: 'all',
    limit: 5000,
    depth: 1,
    overrideAccess: true,
  })

  for (const a of articles.docs) {
    const cat = typeof a.category === 'object' && a.category ? (a.category as { slug: string }).slug : 'news'
    const slug = a.slug as Record<string, string> | string | undefined
    const enSlug = typeof slug === 'object' ? slug.en : typeof slug === 'string' ? slug : undefined
    const urSlug = typeof slug === 'object' ? slug.ur : undefined
    const lastMod = a.updatedAt ?? a.publishedAt ?? new Date()
    if (enSlug) {
      entries.push({
        url: `${siteUrl}/${cat}/${enSlug}`,
        lastModified: lastMod,
        changeFrequency: 'daily',
        priority: 0.7,
        alternates: {
          languages: {
            en: `${siteUrl}/${cat}/${enSlug}`,
            ...(urSlug ? { ur: `${siteUrl}/ur/${cat}/${urSlug}` } : {}),
            'x-default': `${siteUrl}/${cat}/${enSlug}`,
          },
        },
      })
    }
    if (urSlug) {
      entries.push({
        url: `${siteUrl}/ur/${cat}/${urSlug}`,
        lastModified: lastMod,
        changeFrequency: 'daily',
        priority: 0.7,
        alternates: {
          languages: {
            ur: `${siteUrl}/ur/${cat}/${urSlug}`,
            ...(enSlug ? { en: `${siteUrl}/${cat}/${enSlug}` } : {}),
          },
        },
      })
    }
  }

  // Web Stories (ZAV-242): the daily digests and the breaking stories of the last 7 days
  for (const day of await getStoryDigests(WEB_STORY_DAYS)) {
    if (day.top.length >= DIGEST_MIN) entries.push({ url: `${siteUrl}${webStoriesPath(dailyStorySlug(day.date))}`, changeFrequency: 'daily', priority: 0.6 })
    for (const a of day.breaking) entries.push({ url: `${siteUrl}${webStoriesPath(a.slug)}`, lastModified: a.updatedAt ?? a.publishedAt, changeFrequency: 'daily', priority: 0.6 })
  }

  // Daily archive hubs (ZAV-281): lastmod = last publish of that day
  entries.push({ url: `${siteUrl}${archivePath()}`, changeFrequency: 'hourly', priority: 0.6 })
  for (const day of await getArchiveDays()) {
    entries.push({ url: `${siteUrl}${archivePath(day.date)}`, lastModified: day.lastPublishedAt, changeFrequency: 'daily', priority: 0.5 })
  }

  // Results hub, one page per board and class, winter vacations and school closures (English only)
  entries.push({ url: `${siteUrl}${resultsPath()}`, changeFrequency: 'daily', priority: 0.9 })
  entries.push({ url: `${siteUrl}/results/matric-supplementary-result-2026`, changeFrequency: 'hourly', priority: 0.9 })
  for (const b of await getBoards()) {
    entries.push({ url: `${siteUrl}${boardPath(b.slug)}`, changeFrequency: 'daily', priority: 0.8 })
    for (const c of b.classes) entries.push({ url: `${siteUrl}${classPath(b.slug, c)}`, changeFrequency: 'daily', priority: 0.7 })
  }
  entries.push({ url: `${siteUrl}${vacationsHubPath()}`, changeFrequency: 'daily', priority: 0.9 })
  for (const r of VACATION_REGIONS) entries.push({ url: `${siteUrl}${vacationRegionPath(r.slug)}`, changeFrequency: 'daily', priority: 0.8 })
  entries.push({ url: `${siteUrl}${closuresPath()}`, changeFrequency: 'hourly', priority: 0.8 })

  // Dated rate pages: only days that have data
  for (const f of RATE_FAMILIES) {
    const days = await getRateDays(f)
    if (!days.length) continue
    entries.push({ url: `${siteUrl}${rateHistoryPath(f)}`, changeFrequency: 'daily', priority: 0.6 })
    for (const d of days) entries.push({ url: `${siteUrl}${rateDayPath(f, d.date)}`, changeFrequency: 'monthly', priority: 0.5 })
    // The next price-review date renders a pending page without data (petrol only): list it, lastmod = its last visible change
    if (f.key === 'petrol') {
      const review = pendingReviewDate(new Date(), days.map((d) => d.date))
      const facts = nextReviewFacts(review, days)
      if (facts && !days.some((d) => d.date === review)) {
        entries.push({ url: `${siteUrl}${rateDayPath(f, review)}`, lastModified: nextReviewUpdatedAt(facts), changeFrequency: 'daily', priority: 0.8 })
      }
    }
  }

  // lastmod of hubs = newest article change (a lastmod of "now" on every fetch is ignored by Google)
  const hubMod = articles.docs.reduce<string | undefined>((m, a) => {
    const t = (a.updatedAt ?? a.publishedAt) as string | undefined
    return t && (!m || t > m) ? t : m
  }, undefined)
  if (hubMod) {
    const hubs = new Set([siteUrl, `${siteUrl}/ur`, ...CATEGORIES.flatMap((c) => [`${siteUrl}/${c.slug}`, `${siteUrl}/ur/${c.slug}`])])
    for (const e of entries) if (hubs.has(e.url)) e.lastModified = hubMod
  }

  if (urduEnabled()) return entries
  // English-only mode: list English URLs only, without Urdu alternates.
  return entries
    .filter((e) => !e.url.startsWith(`${siteUrl}/ur`))
    .map((e) => (e.alternates ? { ...e, alternates: undefined } : e))
}
