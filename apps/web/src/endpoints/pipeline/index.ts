import { sql } from '@payloadcms/db-postgres'
import type { Endpoint, PayloadRequest, Where } from 'payload'
import { z } from 'zod'
import { PRIORITIES, RATE_SERIES } from '@zaviya/shared'
import {
  articlePublicUrls,
  badRequest,
  json,
  parseJson,
  requireBotOrAdmin,
} from './helpers'
import { refreshClusterStats, reembedCandidates, runClusterMatch, storeReembedded } from './clusterMatch'
import { handlePipelineArticles } from './articles'
import { phoneEndpoints } from './phones'
import { applianceEndpoints } from './appliances'
import { offerEndpoints } from './offers'
import { searchEndpoints } from './search'
import { resultEndpoints } from './results'
import { punjabEndpoints } from './punjab'
import { indexNowEndpoints } from './indexnow'
import { pageviewsReport } from '../../lib/pageviews-report'
import { expireBreaking, expireLive, setArticlePriority } from '../../lib/article-flags'
import { revalidateDataTag } from '../../lib/revalidate'
import { briefingStories, markBriefed, markConfirmationSent, pendingConfirmations, subscriberCounts, subscribersForBriefing } from '../../lib/newsletter'
import { getLearning, pacingStats, retitleArticle, runDailyLearning, setLearning } from '../../lib/learning'
import { STUCK_PAGE_SIZE, collectStuckApproved } from '../../lib/stuck-approved'

// Phase 2: Remotion reel render queue — see docs/GROWTH.md and lib/remotion-brief.ts

const SERIES_TO_DATA_KEY: Record<string, string> = {
  gold_24k_tola: 'gold',
  gold_22k_tola: 'gold',
  usd_interbank: 'usd-pkr',
  usd_open_buy: 'usd-pkr',
  usd_open_sell: 'usd-pkr',
  petrol_super: 'petrol',
  hsd: 'petrol',
  kerosene: 'petrol',
}

const SOURCING_PLAN_KEY = 'sourcing_plan'
/** Hard ceiling on stories a day (5 Nov 2026): Google stopped showing the site while it published ~150 rewrites a day. */
export const QUALITY_DAILY_ARTICLE_CAP = 40
const SourcingPlanSchema = z.object({
  /** X searches the extension runs every discovery cycle (max 12) */
  xQueries: z.array(z.string().min(3).max(300)).max(12).optional(),
  /** Instagram newsroom profiles to read (max 12) */
  igProfiles: z.array(z.string().regex(/^[A-Za-z0-9._]{1,30}$/)).max(12).optional(),
  /** Things the editor wants found now; each becomes an X search until it expires */
  hunts: z.array(z.object({ query: z.string().min(3).max(300), until: z.string().datetime() })).max(10).optional(),
  /** Publishing pace, bounded so a bad plan can neither flood nor freeze the site */
  minIntervalMin: z.number().int().min(5).max(60).optional(),
  dailyArticleCap: z.number().int().min(24).max(200).optional(),
  notes: z.string().max(2000).optional(),
})
type SourcingPlan = z.infer<typeof SourcingPlanSchema> & { updatedAt?: string }

function guard(req: PayloadRequest): Response | null {
  return requireBotOrAdmin(req)
}

function tokenJaccard(a: string, b: string): number {
  const tok = (s: string) => new Set(s.toLowerCase().split(/\s+/).filter(Boolean))
  const A = tok(a)
  const B = tok(b)
  if (A.size === 0 && B.size === 0) return 1
  let inter = 0
  for (const t of A) if (B.has(t)) inter++
  return inter / (A.size + B.size - inter)
}

const pipelineEndpoints: Endpoint[] = [
  {
    path: '/pipeline/sources',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const result = await req.payload.find({
        collection: 'sources',
        where: { enabled: { equals: true } },
        limit: 500,
        overrideAccess: true,
      })
      return json({
        sources: result.docs.map((s) => ({
          id: s.id,
          key: s.key,
          name: s.name,
          url: s.url,
          type: s.type,
          trustTier: s.trustTier,
          language: s.language,
          categoryHint: s.categoryHint,
          pollIntervalSec: s.pollIntervalSec,
          etag: s.etag,
          lastPolledAt: s.lastPolledAt,
        })),
      })
    },
  },
  {
    // Built-in sources the worker needs but that have no feed (ZAV-86: the PPSC jobs page). Idempotent by key:
    // an existing source, enabled or not, is left exactly as it is.
    path: '/pipeline/sources',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z.object({
        key: z.string().min(2).max(60),
        name: z.string().min(2).max(120),
        url: z.string().url(),
        type: z.enum(['rss', 'gnews', 'data']),
        trustTier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        language: z.enum(['en', 'ur', 'mixed']).optional(),
        categoryHint: z.string().max(40).optional(),
        pollIntervalSec: z.number().int().min(300).max(86_400).optional(),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const found = await req.payload.find({ collection: 'sources', where: { key: { equals: parsed.data.key } }, limit: 1, depth: 0, overrideAccess: true })
      if (found.docs[0]) return json({ id: String(found.docs[0].id), created: false })
      const doc = await req.payload.create({ collection: 'sources', data: { ...parsed.data, enabled: true }, overrideAccess: true, req })
      return json({ id: String(doc.id), created: true })
    },
  },
  {
    path: '/pipeline/sources/:id',
    method: 'patch',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const id = String(req.routeParams?.id ?? '')
      const schema = z.object({
        etag: z.string().optional(),
        lastPolledAt: z.string().optional(),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      await req.payload.update({
        collection: 'sources',
        id,
        data: parsed.data,
        overrideAccess: true,
        req,
      })
      return json({ ok: true })
    },
  },
  {
    path: '/pipeline/source-items',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z.object({
        items: z.array(
          z.object({
            sourceId: z.union([z.string(), z.number()]).transform(String),
            externalId: z.string(),
            url: z.string(),
            title: z.string(),
            summary: z.string().optional(),
            contentText: z.string().optional(),
            publishedAt: z.string(),
            lang: z.string().optional(),
            hash: z.string().optional(),
          }),
        ),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const inserted: { id: string; externalId: string }[] = []
      let skipped = 0
      for (const item of parsed.data.items) {
        const dup = await req.payload.find({
          collection: 'source-items',
          where: {
            and: [
              { source: { equals: Number(item.sourceId) || item.sourceId } },
              { externalId: { equals: item.externalId } },
            ],
          },
          limit: 1,
          overrideAccess: true,
        })
        if (dup.docs.length) {
          skipped++
          continue
        }
        const doc = await req.payload.create({
          collection: 'source-items',
          data: {
            source: Number(item.sourceId),
            externalId: item.externalId,
            url: item.url,
            title: item.title,
            summary: item.summary,
            contentText: item.contentText,
            publishedAt: item.publishedAt,
            lang: item.lang === 'ur' ? 'ur' : item.lang === 'en' ? 'en' : undefined,
            hash: item.hash,
          },
          overrideAccess: true,
          req,
        })
        inserted.push({ id: String(doc.id), externalId: item.externalId })
      }
      return json({ inserted, skipped })
    },
  },
  {
    path: '/pipeline/cluster-match',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z.object({
        sourceItemId: z.string(),
        embedding: z.array(z.number()).length(768),
        model: z.string().min(1).max(200).optional(),
        windowHours: z.number().optional(),
        threshold: z.number().optional(),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      try {
        const result = await runClusterMatch(req.payload, parsed.data)
        return json(result)
      } catch (e) {
        return badRequest(e instanceof Error ? e.message : 'cluster-match failed')
      }
    },
  },
  {
    // Items of live clusters still embedded by another model, newest first (the worker re-embeds them after a model switch)
    path: '/pipeline/reembed-candidates',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const q = req.query as Record<string, string | undefined>
      const model = String(q.model ?? '')
      if (!model) return badRequest('model required')
      const hours = Math.min(168, Math.max(1, Number(q.hours ?? 72) || 72))
      const limit = Math.min(500, Math.max(1, Number(q.limit ?? 100) || 100))
      return json({ items: await reembedCandidates(req.payload, model, hours, limit) })
    },
  },
  {
    path: '/pipeline/reembed',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(
        req,
        z.object({
          model: z.string().min(1).max(200),
          items: z.array(z.object({ id: z.string(), embedding: z.array(z.number()).length(768) })).max(500),
        }),
      )
      if ('error' in parsed) return parsed.error
      return json({ stored: await storeReembedded(req.payload, parsed.data.model, parsed.data.items) })
    },
  },
  {
    path: '/pipeline/clusters/:id',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const id = String(req.routeParams?.id ?? '')
      const cluster = await req.payload.findByID({
        collection: 'story-clusters',
        id,
        depth: 1,
        overrideAccess: true,
      })
      const items = await req.payload.find({
        collection: 'source-items',
        where: { cluster: { equals: id } },
        depth: 1,
        limit: 200,
        overrideAccess: true,
      })
      return json({
        id: cluster.id,
        headline: cluster.headline,
        status: cluster.status,
        itemCount: cluster.itemCount,
        distinctSources: cluster.distinctSources,
        maxTier: cluster.maxTier,
        triage: cluster.triage,
        article: cluster.article,
        items: items.docs.map((it) => ({
          id: it.id,
          title: it.title,
          url: it.url,
          summary: it.summary,
          contentText: it.contentText,
          publishedAt: it.publishedAt,
          source: {
            name: typeof it.source === 'object' && it.source ? (it.source as { name: string }).name : '',
            trustTier:
              typeof it.source === 'object' && it.source
                ? (it.source as { trustTier: number }).trustTier
                : 3,
          },
        })),
      })
    },
  },
  {
    path: '/pipeline/clusters/:id',
    method: 'patch',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const id = String(req.routeParams?.id ?? '')
      const schema = z.object({
        status: z.string().optional(),
        triage: z.unknown().optional(),
        article: z.string().optional(),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      await req.payload.update({
        collection: 'story-clusters',
        id,
        data: {
          status: parsed.data.status as
            | 'new'
            | 'triaged'
            | 'rejected'
            | 'in_review'
            | 'writing'
            | 'published'
            | 'updated'
            | undefined,
          triage: parsed.data.triage as Record<string, unknown> | undefined,
          article: parsed.data.article ? Number(parsed.data.article) : undefined,
        },
        overrideAccess: true,
        req,
      })
      return json({ ok: true })
    },
  },
  {
    path: '/pipeline/articles',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      return handlePipelineArticles(req)
    },
  },
  {
    path: '/pipeline/articles/:id/live-update',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const id = String(req.routeParams?.id ?? '')
      const schema = z.object({
        at: z.string(),
        text: z.object({
          en: z.string().optional(),
          ur: z.string().optional(),
        }),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const article = await req.payload.findByID({
        collection: 'articles',
        id,
        locale: 'all',
        depth: 0,
        overrideAccess: true,
      })
      const updates = Array.isArray(article.updates) ? [...article.updates] : []
      updates.unshift({
        at: parsed.data.at,
        text: {
          en: parsed.data.text.en,
          ur: parsed.data.text.ur,
        },
      })
      await req.payload.update({
        collection: 'articles',
        id,
        data: { updates, isLive: true },
        overrideAccess: true,
        req,
      })
      return json({ ok: true })
    },
  },
  {
    path: '/pipeline/review',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z.object({
        clusterId: z.string(),
        articleId: z.string().optional(),
        reason: z.string(),
        flags: z.array(z.string()).default([]),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const doc = await req.payload.create({
        collection: 'review-queue',
        data: {
          cluster: Number(parsed.data.clusterId),
          article: parsed.data.articleId ? Number(parsed.data.articleId) : undefined,
          reason: parsed.data.reason,
          flags: parsed.data.flags,
        },
        overrideAccess: true,
        req,
      })
      return json({ id: doc.id })
    },
  },
  {
    path: '/pipeline/review/:id',
    method: 'patch',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const id = String(req.routeParams?.id ?? '')
      const schema = z.object({
        decision: z.enum(['approve', 'reject', 'hold', 'edit']),
        decidedBy: z.string(),
        telegramMessageId: z.string().optional(),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const existing = await req.payload.findByID({
        collection: 'review-queue',
        id,
        depth: 0,
        overrideAccess: true,
      })
      await req.payload.update({
        collection: 'review-queue',
        id,
        data: {
          ...parsed.data,
          decidedAt: new Date().toISOString(),
        },
        overrideAccess: true,
        req,
      })
      return json({
        ok: true,
        clusterId: existing.cluster,
        articleId: existing.article,
      })
    },
  },
  {
    path: '/pipeline/internal-links',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z.object({
        keywords: z.array(z.string()),
        locale: z.enum(['en', 'ur']),
        limit: z.number().optional(),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const limit = parsed.data.limit ?? 5
      const needles = parsed.data.keywords.map((k) => k.toLowerCase())
      const articles = await req.payload.find({
        collection: 'articles',
        locale: parsed.data.locale,
        where: {
          and: [
            { _status: { equals: 'published' } },
            { workflow: { not_equals: 'retracted' } },
          ],
        },
        sort: '-publishedAt',
        limit: 100,
        depth: 1,
        overrideAccess: true,
      })
      const links: { title: string; url: string }[] = []
      for (const a of articles.docs) {
        const title = String(a.title ?? '').toLowerCase()
        const tagNames =
          Array.isArray(a.tags) && a.tags.length
            ? a.tags
                .map((t) => (typeof t === 'object' && t ? String((t as { name?: string }).name ?? '') : ''))
                .join(' ')
                .toLowerCase()
            : ''
        const hay = `${title} ${tagNames}`
        if (needles.some((n) => hay.includes(n))) {
          const cat =
            typeof a.category === 'object' && a.category ? (a.category as { slug: string }).slug : ''
          const slug = String(a.slug ?? '')
          const url =
            parsed.data.locale === 'ur' ? `/ur/${cat}/${slug}` : `/${cat}/${slug}`
          links.push({ title: String(a.title), url })
        }
        if (links.length >= limit) break
      }
      return json({ links })
    },
  },
  {
    path: '/pipeline/title-check',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z.object({
        title: z.string(),
        locale: z.enum(['en', 'ur']),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const since = new Date(Date.now() - 90 * 86_400_000).toISOString()
      let maxSimilarity = 0
      let closest: { title: string; url: string } | undefined

      try {
        const drizzle = req.payload.db.drizzle
        const simResult = await drizzle.execute(sql`
          SELECT a.id, l.title, l.slug, c.slug AS category_slug,
                 similarity(l.title, ${parsed.data.title}) AS sim
          FROM articles a
          INNER JOIN articles_locales l ON l._parent_id = a.id AND l._locale = ${parsed.data.locale}
          LEFT JOIN categories c ON c.id = a.category_id
          WHERE a._status = 'published'
            AND (a.workflow IS NULL OR a.workflow != 'retracted')
            AND a.published_at >= ${since}
            AND l.title IS NOT NULL
          ORDER BY sim DESC
          LIMIT 1
        `)
        const row = simResult.rows[0] as
          | { id: string; title: string; slug: string; category_slug: string; sim: number }
          | undefined
        if (row && row.sim != null) {
          maxSimilarity = Number(row.sim)
          const prefix = parsed.data.locale === 'ur' ? '/ur' : ''
          closest = {
            title: row.title,
            url: `${prefix}/${row.category_slug}/${row.slug}`,
          }
        }
      } catch {
        // pg_trgm / column names may differ before migration — fall back to Jaccard via Local API
        const articles = await req.payload.find({
          collection: 'articles',
          locale: parsed.data.locale,
          where: {
            and: [
              { _status: { equals: 'published' } },
              { workflow: { not_equals: 'retracted' } },
              { publishedAt: { greater_than: since } },
            ],
          },
          depth: 1,
          limit: 200,
          overrideAccess: true,
        })
        for (const a of articles.docs) {
          const sim = tokenJaccard(parsed.data.title, String(a.title ?? ''))
          if (sim > maxSimilarity) {
            maxSimilarity = sim
            const cat =
              typeof a.category === 'object' && a.category ? (a.category as { slug: string }).slug : ''
            const slug = String(a.slug ?? '')
            const prefix = parsed.data.locale === 'ur' ? '/ur' : ''
            closest = { title: String(a.title), url: `${prefix}/${cat}/${slug}` }
          }
        }
      }

      return json({ maxSimilarity, closest })
    },
  },
  {
    path: '/pipeline/retract/:id',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const id = String(req.routeParams?.id ?? '')
      const schema = z.object({ reason: z.string() })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      await req.payload.update({
        collection: 'articles',
        id,
        data: { workflow: 'retracted', _status: 'draft' },
        overrideAccess: true,
        req,
      })
      const posts = await req.payload.find({
        collection: 'social-posts',
        where: { article: { equals: id } },
        limit: 50,
        overrideAccess: true,
      })
      return json({
        socialPosts: posts.docs.map((p) => ({
          id: p.id,
          platform: p.platform,
          externalId: p.externalId,
        })),
      })
    },
  },
  {
    path: '/pipeline/data-points',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z.object({
        points: z.array(
          z.object({
            series: z.enum(RATE_SERIES),
            city: z.string().optional(),
            value: z.number(),
            unit: z.string(),
            source: z.string(),
            observedAt: z.string(),
          }),
        ),
        // Full rate tables for the data pages (all karats, other currencies...)
        snapshots: z
          .array(
            z.object({
              key: z.enum(['gold', 'usd-pkr', 'petrol']),
              table: z.array(z.object({ label: z.string(), values: z.record(z.union([z.number(), z.string()])) })),
            }),
          )
          .optional(),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      let inserted = 0
      const keys = new Set<string>()
      for (const snap of parsed.data.snapshots ?? []) {
        const found = await req.payload.find({ collection: 'data-pages', where: { key: { equals: snap.key } }, limit: 1, overrideAccess: true })
        if (found.docs[0]) {
          await req.payload.update({ collection: 'data-pages', id: found.docs[0].id, data: { latestSnapshot: snap.table }, overrideAccess: true, req })
          keys.add(snap.key)
        }
      }
      for (const pt of parsed.data.points) {
        await req.payload.create({
          collection: 'data-points',
          data: pt,
          overrideAccess: true,
          req,
        })
        inserted++
        const key = SERIES_TO_DATA_KEY[pt.series]
        if (key) keys.add(key)
      }
      for (const key of keys) await revalidateDataTag(key)
      return json({ inserted })
    },
  },
  {
    path: '/pipeline/social-posts',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z.object({
        idempotencyKey: z.string(),
        article: z.string(),
        platform: z.enum(['facebook', 'instagram', 'x', 'whatsapp', 'youtube']),
        format: z.enum(['link', 'card', 'carousel', 'reel', 'text', 'short', 'video']),
        copy: z.string(),
        mediaUrls: z.array(z.string()).optional(),
        status: z.enum(['queued', 'posting', 'posted', 'failed', 'deleted']),
        scheduledAt: z.string().optional(),
        postedAt: z.string().optional(),
        externalId: z.string().optional(),
        via: z.enum(['api', 'extension']).optional(),
        error: z.string().optional(),
      })
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const existing = await req.payload.find({
        collection: 'social-posts',
        where: { idempotencyKey: { equals: parsed.data.idempotencyKey } },
        limit: 1,
        overrideAccess: true,
      })
      const socialData = {
        ...parsed.data,
        article: Number(parsed.data.article),
        mediaUrls: parsed.data.mediaUrls ?? [],
      }
      if (existing.docs[0]) {
        const updated = await req.payload.update({
          collection: 'social-posts',
          id: existing.docs[0].id,
          data: socialData,
          overrideAccess: true,
          req,
        })
        return json({ id: updated.id, created: false })
      }
      const created = await req.payload.create({
        collection: 'social-posts',
        data: socialData,
        overrideAccess: true,
        req,
      })
      return json({ id: created.id, created: true })
    },
  },
  {
    // ZAV-115: what already went out today, so the social worker can hold to settings.dailyCaps (article posts; reels are counted separately).
    // Counts posted rows, rows in flight, and "failed" rows that carry an external id (they are live, ZAV-114).
    path: '/pipeline/social-count',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const since = new Date(req.searchParams?.get('since') ?? '')
      if (Number.isNaN(since.getTime())) return badRequest('since must be an ISO date')
      const platforms = ['facebook', 'instagram', 'x'] as const
      const counts: Record<string, number> = {}
      const lastPostedAt: Record<string, string | null> = {}
      for (const platform of platforms) {
        const live = await req.payload.find({
          collection: 'social-posts',
          where: {
            and: [
              { platform: { equals: platform } },
              { createdAt: { greater_than_equal: since.toISOString() } },
              // Reels (daily and explainer videos) have their own schedule; the article-post cap counts article posts only
              { format: { not_equals: 'reel' } },
              {
                or: [
                  { status: { in: ['posted', 'posting'] } },
                  { and: [{ status: { equals: 'failed' } }, { externalId: { exists: true } }] },
                ],
              },
            ],
          },
          sort: '-createdAt',
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
        counts[platform] = live.totalDocs
        const last = live.docs[0] as { postedAt?: string | null; createdAt?: string } | undefined
        lastPostedAt[platform] = last?.postedAt ?? last?.createdAt ?? null
      }
      return json({ since: since.toISOString(), counts, lastPostedAt })
    },
  },
  {
    // ZAV-120: stories already posted on a platform lately, so the social worker never posts one story twice.
    path: '/pipeline/social-recent',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const platform = req.searchParams?.get('platform') ?? ''
      if (!['facebook', 'instagram', 'x'].includes(platform)) return badRequest('platform must be facebook, instagram or x')
      const hours = Math.min(Math.max(Number(req.searchParams?.get('hours') ?? 6) || 6, 1), 48)
      const rows = await req.payload.find({
        collection: 'social-posts',
        where: {
          and: [
            { platform: { equals: platform } },
            { createdAt: { greater_than_equal: new Date(Date.now() - hours * 3_600_000).toISOString() } },
            {
              or: [
                { status: { in: ['posted', 'posting', 'queued'] } },
                { and: [{ status: { equals: 'failed' } }, { externalId: { exists: true } }] },
              ],
            },
          ],
        },
        depth: 1,
        locale: 'en',
        limit: 300,
        overrideAccess: true,
      })
      const posts = rows.docs.flatMap((d) => {
        const a = d.article as { id?: number | string; title?: string; storyCluster?: number | string | { id: number | string } | null } | number | string | null
        if (!a || typeof a !== 'object' || !a.title) return []
        const c = a.storyCluster
        return [{ articleId: String(a.id), clusterId: c == null ? null : String(typeof c === 'object' ? c.id : c), title: a.title }]
      })
      return json({ posts })
    },
  },
  {
    // ZAV-116: read-only pageviews per PKT day by traffic source, for the PM scoreboard.
    path: '/pipeline/analytics/pageviews',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      return json(await pageviewsReport(req.payload, Number(req.searchParams?.get('days') ?? 14)))
    },
  },
  {
    // ZAV-108: posts that went out lately and have an external id, with the metrics already stored, so the worker knows what to fetch.
    path: '/pipeline/social-posts/recent',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const hours = Math.min(Math.max(Number(req.searchParams?.get('hours') ?? 50) || 50, 1), 200)
      const rows = await req.payload.find({
        collection: 'social-posts',
        where: {
          and: [
            { createdAt: { greater_than_equal: new Date(Date.now() - hours * 3_600_000).toISOString() } },
            { externalId: { exists: true } },
            { status: { in: ['posted', 'failed'] } },
          ],
        },
        sort: '-createdAt',
        limit: 300,
        depth: 0,
        overrideAccess: true,
      })
      return json({
        posts: rows.docs.map((d) => ({
          id: d.id,
          platform: d.platform,
          externalId: d.externalId,
          postedAt: d.postedAt ?? d.createdAt,
          metrics: d.metrics ?? null,
        })),
      })
    },
  },
  {
    // Stores one metrics snapshot ("h1" or "h24") on a social post, keeping the other snapshots.
    path: '/pipeline/social-posts/:id/metrics',
    method: 'put',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(
        req,
        z.object({ window: z.enum(['h1', 'h24']), data: z.record(z.union([z.number(), z.string(), z.null()])) }),
      )
      if ('error' in parsed) return parsed.error
      const id = String(req.routeParams?.id ?? '')
      const doc = await req.payload.findByID({ collection: 'social-posts', id, depth: 0, overrideAccess: true })
      const previous = doc.metrics && typeof doc.metrics === 'object' && !Array.isArray(doc.metrics) ? (doc.metrics as Record<string, unknown>) : {}
      const metrics = { ...previous, [parsed.data.window]: { ...parsed.data.data, at: new Date().toISOString() } }
      await req.payload.update({ collection: 'social-posts', id, data: { metrics }, overrideAccess: true, req })
      return json({ ok: true })
    },
  },
  {
    // Daily follower counts per platform. metrics-daily is per article, so they live in the learning store (no schema change).
    path: '/pipeline/followers',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(
        req,
        z.object({
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          facebook: z.number().int().nonnegative().optional(),
          instagram: z.number().int().nonnegative().optional(),
          x: z.number().int().nonnegative().optional(),
        }),
      )
      if ('error' in parsed) return parsed.error
      const { date, ...counts } = parsed.data
      const key = `followers:${date}`
      const existing = (await getLearning<Record<string, number>>(req.payload, key)) ?? {}
      await setLearning(req.payload, key, { ...existing, ...counts })
      return json({ ok: true, date, followers: { ...existing, ...counts } })
    },
  },
  {
    path: '/pipeline/followers',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const days = Math.min(Math.max(Number(req.searchParams?.get('days') ?? 14) || 14, 1), 90)
      const out: { date: string; facebook?: number; instagram?: number; x?: number }[] = []
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date(Date.now() + 5 * 3_600_000 - i * 86_400_000).toISOString().slice(0, 10)
        const row = await getLearning<Record<string, number>>(req.payload, `followers:${date}`)
        if (row) out.push({ date, ...row })
      }
      return json({ followers: out })
    },
  },
  {
    path: '/pipeline/settings',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const settings = await req.payload.findGlobal({ slug: 'settings', overrideAccess: true })
      // Pacing and learned weights the triage rules need, alongside the editable settings.
      const [pacing, categoryWeights, plan] = await Promise.all([
        pacingStats(req.payload),
        getLearning<Record<string, number>>(req.payload, 'category_weights'),
        getLearning<SourcingPlan>(req.payload, SOURCING_PLAN_KEY),
      ])
      return json({
        ...settings,
        ...pacing,
        categoryWeights: categoryWeights ?? {},
        // The editor's sourcing plan can tighten or loosen the pace within safe bounds
        ...(plan?.minIntervalMin ? { minIntervalMin: plan.minIntervalMin } : {}),
        dailyCaps: {
          ...(settings.dailyCaps ?? {}),
          // Waleed, 5 Nov: quality over volume. Neither the editor's plan (it asked for 160) nor the env (96) may go above 40.
          articles: Math.min(plan?.dailyArticleCap ?? Number(process.env.DAILY_ARTICLE_CAP ?? QUALITY_DAILY_ARTICLE_CAP), QUALITY_DAILY_ARTICLE_CAP),
        },
        sourcingPlan: plan ?? null,
      })
    },
  },
  {
    // Email command "set cap": the settings global is admin-only, so the bot changes one platform's cap here
    path: '/pipeline/daily-cap',
    method: 'put',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, z.object({ platform: z.enum(['facebook', 'instagram', 'x']), perDay: z.number().int().min(0).max(100) }))
      if ('error' in parsed) return parsed.error
      const settings = await req.payload.findGlobal({ slug: 'settings', overrideAccess: true })
      const dailyCaps = { ...(settings.dailyCaps ?? {}), [parsed.data.platform]: parsed.data.perDay }
      await req.payload.updateGlobal({ slug: 'settings', data: { dailyCaps }, overrideAccess: true })
      return json({ ok: true, dailyCaps })
    },
  },
  {
    path: '/pipeline/metrics/daily',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      return json(await runDailyLearning(req.payload))
    },
  },
  {
    path: '/pipeline/articles/:id/retitle',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, z.object({ locale: z.enum(['en', 'ur']), title: z.string().min(20).max(110), reason: z.string() }))
      if ('error' in parsed) return parsed.error
      const id = String(req.routeParams?.id ?? '')
      return json(await retitleArticle(req.payload, id, parsed.data.locale, parsed.data.title, parsed.data.reason))
    },
  },
  {
    // Priority-only change on a live article (ZAV-143): send just { priority, isBreaking? }, never the body.
    path: '/pipeline/articles/:id/priority',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, z.object({ priority: z.enum(PRIORITIES), isBreaking: z.boolean().optional() }))
      if ('error' in parsed) return parsed.error
      const id = String(req.routeParams?.id ?? '')
      return json(await setArticlePriority(req.payload, id, parsed.data.priority, parsed.data.isBreaking))
    },
  },
  {
    // Ages out breaking flags older than 24 h (the worker calls this on its 5-minute sweep).
    path: '/pipeline/breaking/expire',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      return json({ expired: await expireBreaking(req.payload) })
    },
  },
  {
    // Clears isLive on stories with no live update for LIVE_MAX_HOURS (ZAV-214; the worker calls this on its sweep).
    path: '/pipeline/live/expire',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      return json({ expired: await expireLive(req.payload) })
    },
  },
  {
    // The editor agent's sourcing plan: what the Chrome extension searches on X / Instagram, what to
    // hunt for, and the publishing pace. Read by the worker every discovery cycle.
    path: '/pipeline/sourcing-plan',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      return json((await getLearning<SourcingPlan>(req.payload, SOURCING_PLAN_KEY)) ?? {})
    },
  },
  {
    path: '/pipeline/sourcing-plan',
    method: 'put',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, SourcingPlanSchema)
      if ('error' in parsed) return parsed.error
      const plan = { ...parsed.data, updatedAt: new Date().toISOString() }
      await setLearning(req.payload, SOURCING_PLAN_KEY, plan)
      return json(plan)
    },
  },
  {
    // "Coming up" dates people search for (prize bond draws, SBP policy, holidays, results, matches).
    // The research agent keeps this list current; the homepage briefing shows the next few.
    path: '/pipeline/upcoming',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      return json((await getLearning(req.payload, 'upcoming_events')) ?? [])
    },
  },
  {
    path: '/pipeline/upcoming',
    method: 'put',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(
        req,
        z.array(
          z.object({
            title: z.string().min(3).max(90),
            date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            kind: z.enum(['prices', 'money', 'holiday', 'results', 'sports', 'politics', 'religion', 'other']).default('other'),
            href: z.string().max(300).optional(),
            source: z.string().max(300).optional(),
          }),
        ).max(30),
      )
      if ('error' in parsed) return parsed.error
      await setLearning(req.payload, 'upcoming_events', parsed.data)
      return json(parsed.data)
    },
  },
  {
    // Clusters triaged as 'defer' (pacing, daily cap, publish window) that have not been looked at since `minAgeMin`
    // minutes. The worker re-queues them so a lost retry job can never strand a story (ZAV-144).
    path: '/pipeline/deferred-clusters',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const minAgeMin = Math.max(1, Math.min(Number(new URL(req.url ?? 'http://x').searchParams.get('minAgeMin')) || 15, 24 * 60))
      const res = await req.payload.find({
        collection: 'story-clusters',
        where: {
          and: [
            { status: { equals: 'triaged' } },
            { updatedAt: { less_than: new Date(Date.now() - minAgeMin * 60_000).toISOString() } },
            { updatedAt: { greater_than: new Date(Date.now() - 7 * 24 * 3_600_000).toISOString() } },
          ],
        },
        sort: 'updatedAt',
        limit: 200,
        depth: 0,
        overrideAccess: true,
      })
      const clusters = res.docs
        .map((c) => ({ id: String(c.id), updatedAt: String(c.updatedAt), triage: (c.triage ?? {}) as { codeOutcome?: string; deferReason?: string } }))
        .filter((c) => c.triage.codeOutcome === 'defer')
        .map((c) => ({ id: c.id, updatedAt: c.updatedAt, reason: c.triage.deferReason ?? '' }))
      return json({ clusters })
    },
  },
  {
    // Clusters still 'new' that nobody triaged (ZAV-147). Two kinds: corroborated clusters (enough outlets, or a tier-1
    // wire) idle for `minAgeMin` minutes, whose triage job was lost; and lone-outlet clusters from a tier 1-2 source
    // that never got a second outlet within `lonelyAgeMin` minutes. Triage then decides (usually a pitch or a reject).
    path: '/pipeline/stuck-new-clusters',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const q = new URL(req.url ?? 'http://x').searchParams
      const minAgeMin = Math.max(1, Math.min(Number(q.get('minAgeMin')) || 20, 24 * 60))
      const lonelyAgeMin = Math.max(minAgeMin, Math.min(Number(q.get('lonelyAgeMin')) || 180, 24 * 60))
      const minSources = Math.max(1, Number(q.get('minSources')) || 2)
      const res = await req.payload.find({
        collection: 'story-clusters',
        where: {
          and: [
            { status: { equals: 'new' } },
            { updatedAt: { less_than: new Date(Date.now() - minAgeMin * 60_000).toISOString() } },
            { updatedAt: { greater_than: new Date(Date.now() - 3 * 24 * 3_600_000).toISOString() } },
          ],
        },
        sort: 'updatedAt',
        limit: 200,
        depth: 0,
        overrideAccess: true,
      })
      const lonelyBefore = Date.now() - lonelyAgeMin * 60_000
      const tier3Before = Date.now() - Math.max(lonelyAgeMin, 360) * 60_000
      const clusters = res.docs
        .filter((c) => {
          const corroborated = Number(c.distinctSources ?? 0) >= minSources || Number(c.maxTier ?? 3) === 1
          if (corroborated) return true
          if (new Date(String(c.updatedAt)).getTime() >= lonelyBefore) return false
          // A tier 1-2 outlet alone, or a tier 3 account that posted repeatedly (two or more items) for 6 h+
          // (X posts about AI models, ZAV-99). Single tier 3 items stay out: mostly noise.
          return Number(c.maxTier ?? 3) <= 2 || (Number(c.itemCount ?? 1) >= 2 && new Date(String(c.updatedAt)).getTime() < tier3Before)
        })
        .slice(0, 25)
        .map((c) => ({ id: String(c.id), updatedAt: String(c.updatedAt), distinctSources: Number(c.distinctSources ?? 0) }))
      return json({ clusters })
    },
  },
  {
    // Clusters the editor approved (or triage decided to publish) that never got an article (ZAV-107): the writer
    // skipped them for thin source text, QA sent them to review, or the write job was lost. Release rules: editor
    // approved and idle `minAgeMin` (triaged/in_review) or `writingAgeMin` (writing); a plain publish decision in
    // 'triaged' only after `publishAgeMin`. The worker skips any cluster that still has a job queued.
    path: '/pipeline/stuck-approved-clusters',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const q = new URL(req.url ?? 'http://x').searchParams
      const minAgeMin = Math.max(1, Math.min(Number(q.get('minAgeMin')) || 5, 24 * 60))
      const writingAgeMin = Math.max(minAgeMin, Math.min(Number(q.get('writingAgeMin')) || 45, 24 * 60))
      const publishAgeMin = Math.max(minAgeMin, Math.min(Number(q.get('publishAgeMin')) || 30, 24 * 60))
      const now = Date.now()
      const where: Where = {
        and: [
          { status: { in: ['triaged', 'in_review', 'writing'] } },
          { article: { exists: false } },
          { updatedAt: { less_than: new Date(now - minAgeMin * 60_000).toISOString() } },
          { updatedAt: { greater_than: new Date(now - 7 * 24 * 3_600_000).toISOString() } },
        ],
      }
      // Page through: most old 'writing' clusters were never editor-approved and would crowd the approved ones out (ZAV-203)
      const found = await collectStuckApproved(
        async (page) => {
          const res = await req.payload.find({
            collection: 'story-clusters',
            where,
            sort: 'updatedAt',
            limit: STUCK_PAGE_SIZE,
            page,
            depth: 0,
            overrideAccess: true,
          })
          return { docs: res.docs, hasNextPage: res.hasNextPage }
        },
        now,
        writingAgeMin,
        publishAgeMin,
      )
      const clusters = found.map((c) => ({ id: String(c.id), status: String(c.status), updatedAt: String(c.updatedAt), triage: (c.triage ?? {}) as Record<string, unknown> }))
      return json({ clusters })
    },
  },
  {
    // ZAV-301: recent items of tier 1-2 outlets that carry real article text, without the text itself. When a cluster
    // is headline-only (a Google News link) the worker looks here for another outlet's report of the same story.
    path: '/pipeline/readable-items',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const hours = Math.max(1, Math.min(Number(new URL(req.url ?? 'http://x').searchParams.get('hours')) || 24, 72))
      const since = new Date(Date.now() - hours * 3_600_000).toISOString()
      const res = await req.payload.db.drizzle.execute(sql`
        SELECT si.id, si.title, si.url, si.cluster_id, si.published_at, length(si.content_text) AS chars,
               s.id AS source_id, s.name AS source_name, s.trust_tier
        FROM source_items si
        INNER JOIN sources s ON s.id = si.source_id
        WHERE si.published_at >= ${since}
          AND s.trust_tier <= 2
          AND length(coalesce(si.content_text, '')) >= 500
          AND si.external_id NOT LIKE 'peer:%'
        ORDER BY si.published_at DESC
        LIMIT 600
      `)
      const rows = res.rows as {
        id: number | string
        title: string
        url: string
        cluster_id: number | string | null
        published_at: string | Date
        chars: number | string
        source_id: number | string
        source_name: string
        trust_tier: number | string
      }[]
      return json({
        items: rows.map((r) => ({
          id: String(r.id),
          title: r.title,
          url: r.url,
          clusterId: r.cluster_id == null ? null : String(r.cluster_id),
          publishedAt: new Date(r.published_at).toISOString(),
          chars: Number(r.chars),
          source: { id: String(r.source_id), name: r.source_name, trustTier: Number(r.trust_tier) },
        })),
      })
    },
  },
  {
    // ZAV-301: copy another outlet's readable item into a headline-only cluster as one more source (the original stays
    // in its own cluster). Idempotent: one copy per (item, cluster).
    path: '/pipeline/clusters/:id/attach-item',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const clusterId = String(req.routeParams?.id ?? '')
      const parsed = await parseJson(req, z.object({ sourceItemId: z.string() }))
      if ('error' in parsed) return parsed.error
      const orig = await req.payload.findByID({ collection: 'source-items', id: parsed.data.sourceItemId, depth: 0, overrideAccess: true })
      if (!orig.contentText || orig.contentText.length < 500) return badRequest('source item has no readable text')
      const externalId = `peer:${orig.id}:${clusterId}`
      const dup = await req.payload.find({
        collection: 'source-items',
        where: { and: [{ source: { equals: orig.source } }, { externalId: { equals: externalId } }] },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (dup.docs[0]) return json({ ok: true, id: String(dup.docs[0].id) })
      const doc = await req.payload.create({
        collection: 'source-items',
        data: {
          source: typeof orig.source === 'object' && orig.source ? (orig.source as { id: number }).id : (orig.source as number),
          externalId,
          url: orig.url,
          title: orig.title,
          summary: orig.summary ?? undefined,
          contentText: orig.contentText,
          publishedAt: orig.publishedAt,
          lang: orig.lang ?? undefined,
          hash: orig.hash ?? undefined,
          cluster: Number(clusterId),
        },
        overrideAccess: true,
        req,
      })
      await refreshClusterStats(req.payload, clusterId)
      return json({ ok: true, id: String(doc.id) })
    },
  },
  {
    // ZAV-301: clusters that sit in 'in_review' with no article for `minAgeMin` minutes (and no older than 72 h), with
    // their latest review-queue row. The worker's review drain decides them by plain rules; nobody answers Telegram.
    path: '/pipeline/review-backlog',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const minAgeMin = Math.max(1, Math.min(Number(new URL(req.url ?? 'http://x').searchParams.get('minAgeMin')) || 30, 24 * 60))
      const now = Date.now()
      const res = await req.payload.find({
        collection: 'story-clusters',
        where: {
          and: [
            { status: { equals: 'in_review' } },
            { article: { exists: false } },
            { updatedAt: { less_than: new Date(now - minAgeMin * 60_000).toISOString() } },
            { updatedAt: { greater_than: new Date(now - 72 * 3_600_000).toISOString() } },
          ],
        },
        sort: '-updatedAt',
        limit: 150,
        depth: 0,
        overrideAccess: true,
      })
      const clusters = []
      for (const c of res.docs) {
        const rq = await req.payload.find({
          collection: 'review-queue',
          where: { cluster: { equals: c.id } },
          sort: '-createdAt',
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
        const r = rq.docs[0]
        clusters.push({
          id: String(c.id),
          headline: String(c.headline ?? ''),
          updatedAt: String(c.updatedAt),
          distinctSources: Number(c.distinctSources ?? 1),
          maxTier: Number(c.maxTier ?? 3),
          triage: (c.triage ?? {}) as Record<string, unknown>,
          review: r ? { id: String(r.id), reason: String(r.reason ?? ''), flags: Array.isArray(r.flags) ? (r.flags as string[]) : [], decision: (r.decision as string | null | undefined) ?? null } : null,
        })
      }
      return json({ clusters })
    },
  },
  {
    // Articles of the last 48h (live, or drafts waiting for the editor) so triage can tell that a new
    // cluster is the same event as one we already hold (ZAV-134).
    path: '/pipeline/recent-articles',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const since = new Date(Date.now() - 48 * 3_600_000).toISOString()
      const [live, drafts] = await Promise.all([
        req.payload.find({
          collection: 'articles',
          where: {
            and: [
              { _status: { equals: 'published' } },
              { workflow: { not_equals: 'retracted' } },
              { publishedAt: { greater_than: since } },
            ],
          },
          sort: '-publishedAt',
          limit: 300,
          depth: 0,
          locale: 'en',
          overrideAccess: true,
        }),
        req.payload.find({
          collection: 'articles',
          where: {
            and: [
              { _status: { equals: 'draft' } },
              { workflow: { equals: 'in_review' } },
              { createdAt: { greater_than: since } },
            ],
          },
          draft: true,
          sort: '-createdAt',
          limit: 100,
          depth: 0,
          locale: 'en',
          overrideAccess: true,
        }),
      ])
      const row = (a: (typeof live.docs)[number], published: boolean) => {
        const updates = Array.isArray(a.updates) ? a.updates : []
        const at = updates.map((u) => new Date(String(u.at)).getTime()).filter(Number.isFinite)
        return {
          id: String(a.id),
          title: String(a.title ?? ''),
          publishedAt: (published ? a.publishedAt : a.createdAt) ?? null,
          published,
          lastUpdateAt: at.length ? new Date(Math.max(...at)).toISOString() : null,
        }
      }
      return json([...live.docs.map((a) => row(a, true)), ...drafts.docs.map((a) => row(a, false))].filter((r) => r.title))
    },
  },
  {
    // Editor gate: written articles waiting for the editor (drafts with workflow in_review)
    path: '/pipeline/gate',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const res = await req.payload.find({
        collection: 'articles',
        // Newest first, last 24 hours: news goes stale, and oldest-first hid every new story behind a backlog
        where: {
          and: [
            { _status: { equals: 'draft' } },
            { workflow: { equals: 'in_review' } },
            { createdAt: { greater_than: new Date(Date.now() - 24 * 60 * 60_000).toISOString() } },
          ],
        },
        draft: true,
        sort: '-createdAt',
        limit: 60,
        depth: 1,
        locale: 'en',
        overrideAccess: true,
      })
      return json(
        res.docs.map((a) => ({
          id: a.id,
          title: a.title,
          dek: a.dek,
          category: typeof a.category === 'object' && a.category ? a.category.slug : a.category,
          priority: a.priority,
          createdAt: a.createdAt,
          sources: (a.sources ?? []).map((s) => ({ name: s.name, url: s.url })),
          hasImage: Boolean(a.heroImage),
        })),
      )
    },
  },
  {
    // Editor pitch: triaged stories not written yet (the writer only writes what the editor approves).
    // Newest first, last 24 hours; each with what the sources say, so the editor can judge without the article.
    path: '/pipeline/pitches',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const res = (await req.payload.db.drizzle.execute(sql`
        SELECT c.id, c.headline, c.triage, c.distinct_sources AS "distinctSources", c.first_seen_at AS "firstSeenAt",
          COALESCE((
            SELECT json_agg(json_build_object('title', i.title, 'url', i.url, 'summary', LEFT(COALESCE(i.summary, i.content_text, ''), 300)) ORDER BY i.published_at DESC)
            FROM (SELECT * FROM source_items si WHERE si.cluster_id = c.id ORDER BY si.published_at DESC LIMIT 4) i
          ), '[]'::json) AS items
        FROM story_clusters c
        WHERE c.status = 'triaged'
          AND (c.triage->>'codeOutcome' = 'pitch'
            OR (c.triage->>'codeOutcome' = 'defer' AND c.triage->>'deferReason' LIKE 'Daily publish cap%'))
          AND c.updated_at > now() - interval '24 hours'
          -- the editor already decided: the worker applies it on its next heartbeat (about a minute), so do not show it again
          AND NOT EXISTS (
            SELECT 1 FROM zaviya_commands zc
            WHERE zc.kind = 'pitch' AND zc.payload->>'clusterId' = c.id::text AND zc.created_at > now() - interval '5 minutes'
          )
        ORDER BY c.updated_at DESC
        LIMIT 60
      `)) as unknown as {
        rows: { id: number; headline: string; triage: Record<string, unknown> | null; distinctSources: number; firstSeenAt: string; items: unknown[] }[]
      }
      return json(
        res.rows.map((r) => ({
          clusterId: String(r.id),
          headline: r.headline,
          category: r.triage?.category,
          priority: r.triage?.suggestedPriority,
          weightedScore: r.triage?.weightedScore,
          reason: r.triage?.reason,
          pitchSummary: r.triage?.pitchSummary ?? '',
          pitchedAt: r.triage?.pitchedAt,
          firstSeenAt: r.firstSeenAt,
          distinctSources: Number(r.distinctSources),
          sources: r.items,
        })),
      )
    },
  },
  {
    // The editor decides on a pitch: write it (then image and publish follow on their own), or reject it.
    // index:true = the editor opts this story into Google (T0 plan, 15 Dec 2026; max 5 a Pakistan day, docs/EDITOR-RULES.md section 11).
    path: '/pipeline/pitches/:id',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, z.object({ action: z.enum(['write', 'reject']), note: z.string().max(500).optional(), index: z.boolean().optional() }))
      if ('error' in parsed) return parsed.error
      const id = String(req.routeParams?.id ?? '')
      if (!/^\d+$/.test(id)) return json({ error: 'bad id' }, 400)
      await req.payload.db.drizzle.execute(
        sql`INSERT INTO zaviya_commands (kind, payload, created_by) VALUES ('pitch', ${JSON.stringify({ clusterId: id, action: parsed.data.action, note: parsed.data.note ?? '', ...(parsed.data.index === true ? { index: true } : {}) })}::jsonb, 'agent:editor')`,
      )
      // queued, not applied yet: the worker picks the command up on its next heartbeat (about a minute)
      return json({ ok: true, queued: true, clusterId: id, action: parsed.data.action })
    },
  },
  {
    // The editor decides: publish now, or reject (stays an unpublished draft). The worker carries it out.
    // index:true (publish only) = opt this story into Google, same rules as the pitch.
    path: '/pipeline/gate/:id',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, z.object({ action: z.enum(['publish', 'reject']), note: z.string().max(500).optional(), index: z.boolean().optional() }))
      if ('error' in parsed) return parsed.error
      const id = String(req.routeParams?.id ?? '')
      if (!/^\d+$/.test(id)) return json({ error: 'bad id' }, 400)
      if (parsed.data.action === 'reject') {
        await req.payload.update({ collection: 'articles', id, data: { workflow: 'draft' }, draft: true, overrideAccess: true, req })
      }
      await req.payload.db.drizzle.execute(
        sql`INSERT INTO zaviya_commands (kind, payload, created_by) VALUES ('gate', ${JSON.stringify({ articleId: id, action: parsed.data.action, note: parsed.data.note ?? '', ...(parsed.data.index === true ? { index: true } : {}) })}::jsonb, 'agent:editor')`,
      )
      return json({ ok: true, id, action: parsed.data.action })
    },
  },
  {
    // The editor orders a new picture for a published story whose image is wrong, weak or a text card.
    // brief = the scene to draw if no real photo fits (a generic scene: no real people, no named buildings, no text).
    // photo=false skips the free-licence photo search (use it when the photo found was the wrong one).
    path: '/pipeline/reimage/:id',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, z.object({ brief: z.string().min(20).max(400), reason: z.string().max(300).optional(), photo: z.boolean().optional() }))
      if ('error' in parsed) return parsed.error
      const id = String(req.routeParams?.id ?? '')
      if (!/^\d+$/.test(id)) return json({ error: 'bad id' }, 400)
      await req.payload.db.drizzle.execute(
        sql`INSERT INTO zaviya_commands (kind, payload, created_by) VALUES ('reimage', ${JSON.stringify({ articleId: id, brief: parsed.data.brief, note: parsed.data.reason ?? '', photo: parsed.data.photo ?? true })}::jsonb, 'agent:editor')`,
      )
      return json({ ok: true, queued: true, id })
    },
  },
  {
    path: '/pipeline/heartbeat',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const schema = z
        .object({
          version: z.string(),
          queues: z.record(
            z.object({
              waiting: z.number(),
              // kept so the watchdog can tell scheduled (delayed) jobs from stuck ones
              delayed: z.number().optional(),
              active: z.number(),
              failed: z.number(),
            }),
          ),
        })
        .passthrough()
      const parsed = await parseJson(req, schema)
      if ('error' in parsed) return parsed.error
      const settings = await req.payload.findGlobal({ slug: 'settings', overrideAccess: true })
      // Commands queued from the admin Control Room are handed to the worker here.
      const commands = (await req.payload.db.drizzle.execute(sql`
        UPDATE zaviya_commands SET done_at = now()
        WHERE id IN (SELECT id FROM zaviya_commands WHERE done_at IS NULL ORDER BY created_at LIMIT 20)
        RETURNING id, kind, payload
      `)) as unknown as { rows: { id: string; kind: string; payload: Record<string, unknown> }[] }
      await req.payload.updateGlobal({
        slug: 'settings',
        data: {
          lastHeartbeat: new Date().toISOString(),
          lastHeartbeatMeta: parsed.data,
        },
        overrideAccess: true,
        req,
      })
      return json({ ok: true, killSwitch: Boolean(settings.killSwitch), commands: commands.rows ?? [] })
    },
  },
  // ZAV-109 phase 2: the worker mails the confirmation and the morning briefing; these four read and mark the rows
  {
    path: '/pipeline/newsletter/pending',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const limit = Math.max(1, Math.min(Number(new URL(req.url ?? 'http://x').searchParams.get('limit')) || 25, 100))
      return json({ rows: await pendingConfirmations(limit), counts: await subscriberCounts() })
    },
  },
  {
    path: '/pipeline/newsletter/confirm-sent',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, z.object({ ids: z.array(z.number().int().positive()).min(1).max(200) }))
      if ('error' in parsed) return parsed.error
      return json({ ok: true, marked: await markConfirmationSent(parsed.data.ids) })
    },
  },
  {
    path: '/pipeline/newsletter/briefing',
    method: 'get',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const q = new URL(req.url ?? 'http://x').searchParams
      const day = q.get('day') ?? ''
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return badRequest('day must be YYYY-MM-DD')
      const limit = Math.max(1, Math.min(Number(q.get('limit')) || 50, 200))
      return json({ stories: await briefingStories(5), rows: await subscribersForBriefing(day, limit) })
    },
  },
  {
    path: '/pipeline/newsletter/briefed',
    method: 'post',
    handler: async (req) => {
      const denied = guard(req)
      if (denied) return denied
      const parsed = await parseJson(req, z.object({ ids: z.array(z.number().int().positive()).min(1).max(200), day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
      if ('error' in parsed) return parsed.error
      return json({ ok: true, marked: await markBriefed(parsed.data.ids, parsed.data.day) })
    },
  },
]

export const pipelineEndpointsExport = [...pipelineEndpoints, ...phoneEndpoints, ...applianceEndpoints, ...offerEndpoints, ...searchEndpoints, ...resultEndpoints,
  ...punjabEndpoints, ...indexNowEndpoints]
