import type { MetadataRoute } from 'next'
import { getPayloadClient } from '@/lib/payload'
import { siteUrl as getSiteUrl } from '@/lib/seo'
import { urduEnabled } from '@/lib/i18n'
import { applianceSitemapPages } from '@/lib/appliances/sitemap'
import { boardPath, classPath } from '@/lib/result-boards'
import { getBoards, getClosures, getExams, getNewOfficialLinks } from '@/lib/results-data'
import { closuresPath } from '@/lib/vacations'
import { PRICES_SITEMAP_STORE_CATEGORIES } from '@/lib/index-scope'
import { enforceSitemapPolicy, staticCoreEntries, urduCoreEntries, type SitemapEntry } from '@/lib/sitemap-core'
import { catHref } from '@/lib/search/hub-data'
import { childrenOf, getCategoryTree } from '@/lib/search/categories'

/**
 * SEO reset 3 (13 Dec 2026): ONE sitemap with only the pages we want ranked (about 100-150 URLs). Google ignored a
 * 1,096-URL sitemap full of rewrites, stories, archives, tags and product pages; the plan is a small, clean list with a
 * real lastmod. Plan: ~/.zaviya-agents/shared/SEO-RESET-PLAN-2026-12-12.md (step 4).
 * Not listed on purpose: web stories, daily archive hubs, /latest, /widgets, /p/ pages, tags, rate-day pages, baby names,
 * namaz/weather cities beyond the top ones, product / compare / mobile / price-item pages, and every noindex Urdu page.
 */
export const revalidate = 600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl()
  const payload = await getPayloadClient()
  const entries: SitemapEntry[] = [...staticCoreEntries(siteUrl)]

  // /prices hub, the categories people open, one rate list per city, then the biggest store categories
  try {
    const own = (await applianceSitemapPages()).map((p) => ({ url: `${siteUrl}${p.path}`, lastModified: p.lastmod }))
    const tree = await getCategoryTree()
    const store = childrenOf(tree, null).filter((c) => c.path !== 'Other' && c.products >= 3).map((c) => ({ url: `${siteUrl}${catHref(c.path)}`, lastModified: undefined as string | undefined }))
    entries.push({ url: `${siteUrl}/prices`, changeFrequency: 'daily', priority: 0.9 })
    for (const c of [...own, ...store.slice(0, PRICES_SITEMAP_STORE_CATEGORIES)]) {
      entries.push({ url: c.url, ...(c.lastModified ? { lastModified: c.lastModified } : {}), changeFrequency: 'daily', priority: 0.7 })
    }
  } catch (err) {
    console.error('sitemap: prices categories failed', err)
    entries.push({ url: `${siteUrl}/prices`, changeFrequency: 'daily', priority: 0.9 })
  }

  // Results: a page per board, and a class page only where a real exam row exists (result_exams)
  const [boards, exams, newLinks] = await Promise.all([getBoards(), getExams(), getNewOfficialLinks()])
  const examMod = new Map<string, string>()
  for (const e of exams) {
    const key = `${e.boardSlug}/${e.classLevel}`
    const t = e.updatedAt ?? e.checkedAt ?? ''
    const prev = examMod.get(key)
    if (prev === undefined || t > prev) examMod.set(key, t)
  }
  for (const b of boards) {
    const mods = b.classes.map((c) => examMod.get(`${b.slug}/${c}`) ?? '').concat(b.updatedAt ?? '', newLinks[b.slug]?.[0]?.foundAt ?? '').filter(Boolean).sort()
    const lastModified = mods.at(-1)
    entries.push({ url: `${siteUrl}${boardPath(b.slug)}`, ...(lastModified ? { lastModified } : {}), changeFrequency: 'daily', priority: 0.8 })
    for (const c of b.classes) {
      if (!examMod.has(`${b.slug}/${c}`)) continue
      const m = examMod.get(`${b.slug}/${c}`)
      entries.push({ url: `${siteUrl}${classPath(b.slug, c)}`, ...(m ? { lastModified: m } : {}), changeFrequency: 'daily', priority: 0.7 })
    }
  }

  // School closures: only when there is a real closure on record
  if ((await getClosures()).length > 0) entries.push({ url: `${siteUrl}${closuresPath()}`, changeFrequency: 'hourly', priority: 0.8 })

  // Stories we chose to index: not noindex, not gone, not canonicalised away, any age. English URLs only: Urdu stories are noindex.
  const articles = await payload.find({
    collection: 'articles',
    where: {
      and: [
        { _status: { equals: 'published' } },
        { workflow: { not_equals: 'retracted' } },
        { 'seo.noindex': { not_equals: true } },
        { 'seo.gone': { not_equals: true } },
        { 'seo.canonical': { exists: false } },
      ],
    },
    locale: 'all',
    limit: 1000,
    depth: 1,
    overrideAccess: true,
  })
  for (const a of articles.docs) {
    const cat = typeof a.category === 'object' && a.category ? (a.category as { slug: string }).slug : 'news'
    const slug = a.slug as Record<string, string> | string | undefined
    const enSlug = typeof slug === 'object' ? slug.en : typeof slug === 'string' ? slug : undefined
    if (!enSlug) continue
    entries.push({ url: `${siteUrl}/${cat}/${enSlug}`, lastModified: a.updatedAt ?? a.publishedAt ?? undefined, changeFrequency: 'daily', priority: 0.7 })
  }

  // lastmod of home and category hubs = newest indexable-story change (a lastmod of "now" on every fetch is ignored by Google)
  const hubMod = articles.docs.reduce<string | undefined>((m, a) => {
    const t = (a.updatedAt ?? a.publishedAt) as string | undefined
    return t && (!m || t > m) ? t : m
  }, undefined)
  if (hubMod) {
    const hubs = new Set([siteUrl, ...staticCoreEntries(siteUrl).filter((e) => /\/(pakistan|world|business|tech-telecom|ai|autos|cricket|sports|education-jobs|trending)$/.test(e.url)).map((e) => e.url)])
    for (const e of entries) if (hubs.has(e.url)) e.lastModified = hubMod
  }

  // Urdu: only the pages with real Urdu demand that render in Urdu, with hreflang to their English twin
  if (urduEnabled()) entries.push(...urduCoreEntries(siteUrl))
  const finalEntries = enforceSitemapPolicy(entries)
  // English-only mode: no Urdu twin, so no alternates either (enforceSitemapPolicy already dropped the /ur/ URLs when it is off)
  return urduEnabled() ? finalEntries : finalEntries.map((e) => (e.alternates ? { ...e, alternates: undefined } : e))
}
