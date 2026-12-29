import { DelayedError, Queue, Worker, type ConnectionOptions } from 'bullmq'
import { LLMRouter, RedisBudgetStore, isQuotaExhausted, parseLimitsEnv } from '@zaviya/llm'
import { embedder, fluxCreds, subscriptionChain, type WorkerEnv } from './config.js'
import { PayloadClient, type SourceItemInput } from './payload-client.js'
import { logger } from './logger.js'
import { processEmbedJob } from './pipeline/embed.js'
import { TriageBatcher } from './pipeline/triage-batch.js'
import { processTriageJob, releaseDeferredClusters, releaseStuckNewClusters } from './pipeline/triage.js'
import { processWriteJob } from './pipeline/write.js'
import { processQaJob } from './pipeline/qa.js'
import { processMediaJob, rerenderStaleCards } from './pipeline/media.js'
import { HERO_BACKFILL_JOB, processHeroBackfill } from './pipeline/hero-backfill.js'
import { processPublishJob } from './pipeline/publish.js'
import { EXPLAINER_QUEUE, processExplainerScript, processHeadlineJob } from './video/explainer/script-job.js'
import { startExplainerImageWorker } from './video/explainer/gemini-images.js'
import { fetchRssFeed, jobLikeDropped, toSourceItemInputs } from './ingest/rss.js'
import { BUILTIN_SOURCES, fetchPpscSourceItems, isPpscUrl } from './ingest/ppsc.js'
import { isAllowedByRobots } from './ingest/robots.js'
import { fetchArticleText } from './ingest/extract.js'
import { fetchCuratedTweets } from './ingest/x.js'
import { fetchTrends, isTrendsUrl, trendsToSourceItems } from './ingest/trends.js'
import { runTrendGap } from './ingest/trend-gap.js'
import { hydrateTrends, rememberTrends } from './social/hashtags.js'
import { DEFAULT_X_QUERIES, runDiscovery, X_TRENDS_KEY } from './ingest/discovery.js'
import { runLearningJob } from './pipeline/learning.js'
import { Redis } from 'ioredis'
import { postFacebook } from './social/facebook.js'
import { postInstagram } from './social/instagram.js'
import { postX } from './social/x.js'

/** How long an X post waits before trying again when the Chrome extension is offline */
const X_OFFLINE_RETRY_MS = 15 * 60_000
import { processQuoteJob, QUOTE_JOB, runQuoteRound, type QuoteJobData } from './social/quote-post.js'
import { VIRAL_JOB, runViralRound } from './social/viral-radar.js'
import { runSocialMetrics } from './social/metrics.js'
import { redisKv, runCommentReplies } from './social/comments.js'
import { redisKv as mailKv } from './mail/kv.js'
import { smtpMailer } from './mail/transport.js'
import { SITE_ORIGIN } from './social/link.js'
import { runNewsletter } from './newsletter/send.js'
import { findDuplicateStory } from './social/guards.js'
import { decideSlot, pktDayStart } from './social/caps.js'
import { fetchRatePoints, postRatePoints } from './data/rates.js'
import { fetchSarafaPoints } from './data/sarafa.js'
import { runIndexNowSweep } from './data/indexnow-sweep.js'
import { runPhonePrices } from './phones/refresh.js'
import { runAppliancePrices } from './appliances/collect.js'
import { RETAIL_TICK_MS, runRetailTick } from './appliances/retail.js'
import { runAiNotes } from './search/ai-notes.js'
import { SEARCH_TICK_MS, runSearchTick } from './search/engine.js'
import type { BridgeServer } from './bridge/server.js'
import type { TelegramAlerts } from './telegram/bot.js'
import { sendReviewCard } from './telegram/bot.js'
import type { Priority, TriageResult } from '@zaviya/shared'
import type { WriteResult } from './pipeline/write.js'

import { TRENDS_KEY } from './queues-keys.js'
import { releaseStuckApproved } from './pipeline/release-approved.js'
import { pruneWriteLine } from './pipeline/write-line.js'
import { drainReviewQueue } from './pipeline/review-drain.js'
import { recoverReadableText } from './pipeline/readable.js'
/** How long the write queue rests when no model is free: until the first one is back, but asked again after 15 minutes at most. */
export function writeRestMs(resetAt: number, now = Date.now()): number {
  return Math.min(Math.max(resetAt - now, 60_000), 15 * 60_000)
}

export { TRENDS_KEY }

export const QUEUE_NAMES = [
  'ingest',
  'embed',
  'triage',
  'write',
  'qa',
  'media',
  'publish',
  'social',
  'data',
  'metrics',
  'discover',
] as const

export type QueueName = (typeof QUEUE_NAMES)[number]

/** Locks renew while a job runs; 3 min lets a restarted worker pick up interrupted jobs quickly. */
const LONG_LOCK_MS = 3 * 60_000

const defaultJobOpts = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 2000 },
  removeOnComplete: { count: 200 },
  removeOnFail: { count: 500 },
}

export interface WorkerRuntime {
  env: WorkerEnv
  payload: PayloadClient
  router: LLMRouter
  bridge: BridgeServer
  telegram: TelegramAlerts
  queues: Record<QueueName, Queue>
  workers: Worker[]
  redis: Redis
  paused: boolean
  pausedByKillSwitch?: boolean
}

export function createConnection(env: WorkerEnv): ConnectionOptions {
  return { url: env.REDIS_URL, maxRetriesPerRequest: null }
}

export function buildRouter(env: WorkerEnv): LLMRouter {
  // The per-model Gemini budget lives in Redis so every worker process counts against the same limits;
  // a dedicated connection that fails fast, so a Redis hiccup falls back to in-process counting instead of hanging a call.
  const budgetRedis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false })
  budgetRedis.on('error', () => {})
  return new LLMRouter({
    ollamaUrl: env.OLLAMA_URL,
    geminiApiKey: env.GEMINI_API_KEY,
    localModel: env.LOCAL_MODEL,
    budgetStore: new RedisBudgetStore(budgetRedis, (e) => logger.warn({ err: e instanceof Error ? e.message : e }, 'gemini budget: Redis unavailable, counting in-process')),
    budget: {
      limits: parseLimitsEnv(env.GEMINI_LIMITS),
      reserve: { ...(env.GEMINI_RESERVE_QA !== undefined && { qa: env.GEMINI_RESERVE_QA }), ...(env.GEMINI_RESERVE_LOW !== undefined && { low: env.GEMINI_RESERVE_LOW }) },
    },
    subscriptionChain: subscriptionChain(env),
    embedder: embedder(env),
  })
}

export async function createWorkerRuntime(
  env: WorkerEnv,
  bridge: BridgeServer,
  telegram: TelegramAlerts,
): Promise<WorkerRuntime> {
  const connection = createConnection(env)
  const payload = new PayloadClient(env.PAYLOAD_URL, env.PAYLOAD_API_KEY)
  const router = buildRouter(env)

  try {
    const settings = await payload.getSettings()
    router.updateSettings({ activeModels: settings.activeModels as Record<string, string> | undefined })
  } catch (e) {
    logger.warn({ err: e }, 'Could not load settings — using defaults')
  }

  const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null })
  // the trending terms social hashtags match against survive a restart (ZAV hashtags: trending topic tag)
  void hydrateTrends(redis)

  const queues = Object.fromEntries(
    QUEUE_NAMES.map((name) => [name, new Queue(name, { connection, defaultJobOptions: defaultJobOpts })]),
  ) as Record<QueueName, Queue>

  /** Save new items, pull full text for articles, and queue them for clustering. */
  const storeItems = async (inputs: SourceItemInput[]) => {
    for (const item of inputs) {
      if (item.contentText) continue
      if (await isAllowedByRobots(item.url).catch(() => false)) {
        const text = await fetchArticleText(item.url)
        if (text) item.contentText = text
      }
    }
    const res = await payload.postSourceItems(inputs)
    for (const ins of res.inserted) {
      const item = inputs.find((i) => i.externalId === ins.externalId)
      if (item) await queues.embed.add('embed', { sourceItemId: ins.id, title: item.title, summary: item.summary })
    }
    return res
  }

  const notifyReview = async (args: { clusterId: string; reviewId: string; summary: string }) => {
    await sendReviewCard(telegram, args)
  }

  const workers: Worker[] = []

  workers.push(
    new Worker(
      'ingest',
      async (job) => {
        // ZG-21: topics trending in Pakistan that no Zaviya story covers get credible sources ingested
        if (job.name === 'trend-gap') {
          const run = await runTrendGap({ redis, payload, storeItems, nudge: { payload, writeQueue: queues.write, triageQueue: queues.triage, chain: [queues.write, queues.qa, queues.media, queues.publish] } })
          return { topics: run.topics, gaps: run.gaps.map((g) => `${g.term}: ${g.outcome}`) }
        }
        if (job.name === 'x-poll') {
          const ids = (env.X_CURATED_USER_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean)
          if (!env.X_BEARER_TOKEN) return
          await fetchCuratedTweets(ids, env.X_BEARER_TOKEN)
          return
        }
        const { sourceId, url, type, etag, lang } = job.data as {
          sourceId: string
          url: string
          type: string
          etag?: string
          lang?: string
        }
        if (type !== 'rss' && type !== 'gnews') {
          logger.debug({ type }, 'ingest type not rss — skip')
          return
        }
        let inputs: SourceItemInput[] = []
        let nextEtag: string | undefined
        if (isPpscUrl(url)) {
          // No feed: the official jobs page is read directly and every open advertisement becomes one item (ZAV-86)
          inputs = await fetchPpscSourceItems(sourceId, url)
        } else if (isTrendsUrl(url)) {
          const trends = await fetchTrends(url)
          await redis.set(TRENDS_KEY, JSON.stringify({ at: new Date().toISOString(), trends }))
          rememberTrends('google', trends.map((t) => t.query))
          inputs = trendsToSourceItems(sourceId, trends)
        } else {
          const feed = await fetchRssFeed(url, { etag })
          nextEtag = feed.etag
          if (!feed.notModified) {
            inputs = toSourceItemInputs(sourceId, feed.items, lang)
            // Say so when job or vacancy items are left out for age, instead of dropping them silently (ZAV-86)
            const dropped = jobLikeDropped(feed.items, inputs)
            if (dropped.length) logger.info({ sourceId, count: dropped.length, titles: dropped.slice(0, 5) }, 'ingest: job items skipped, older than 48 h')
          }
        }
        if (inputs.length) await storeItems(inputs)
        await payload.patchSource(sourceId, {
          etag: nextEtag,
          lastPolledAt: new Date().toISOString(),
        })
      },
      { connection, concurrency: 4 },
    ),
  )

  workers.push(
    new Worker('embed', async (job) => processEmbedJob(job.data, { router, payload, triageQueue: queues.triage, embedQueue: queues.embed, minSources: env.TRIAGE_MIN_SOURCES, matchThreshold: env.EMBED_MATCH_THRESHOLD }), {
      connection,
      concurrency: 2,
      // Local model: CPU-bound (about 0.15 s a headline), so a feed that delivers hundreds of items at once cannot starve the box
      limiter: { max: 300, duration: 60_000 },
    }),
  )

  // Up to 8 non-trending clusters are scored in one Gemini call; the triage workers below wait here for it (ZG-22)
  const triageBatcher = new TriageBatcher(router)

  workers.push(
    new Worker(
      'triage',
      async (job) =>
        job.name === 'release-deferred'
          ? (async () => {
              await releaseDeferredClusters({ payload, triageQueue: queues.triage })
              await releaseStuckNewClusters({ payload, triageQueue: queues.triage, minSources: env.TRIAGE_MIN_SOURCES })
              // Before the sweep below, so a story whose old job is removed here is closed or queued again there
              await pruneWriteLine(queues.write).catch((e) => logger.warn({ err: e instanceof Error ? e.message : e }, 'write line could not be cleaned'))
              // ZAV-107: approved clusters that never reached the writer
              await releaseStuckApproved({ payload, writeQueue: queues.write, chain: [queues.write, queues.qa, queues.media, queues.publish] })
              // ZAV-301: nobody answers the review queue (no Telegram): decide what has waited 30 min by plain rules
              try {
                const drained = await drainReviewQueue({ payload, writeQueue: queues.write })
                if (drained.written || drained.rejected) logger.info(drained, 'review queue drained')
              } catch (e) {
                logger.warn({ err: e instanceof Error ? e.message : e }, 'review drain failed')
              }
            })()
          : processTriageJob(job.data, {
              router,
              batcher: triageBatcher,
              payload,
              writeQueue: queues.write,
              triageQueue: queues.triage,
              notifyReview,
              bridge,
              recoverText: (c) => recoverReadableText(c, { payload }),
              autoApprove: env.AUTO_APPROVE,
              pitch: env.EDITOR_GATE && env.EDITOR_PITCH,
            }),
      // The local model handles one job at a time; an API model can triage several clusters at once.
      { connection, concurrency: env.LOCAL_MODEL === 'off' ? 10 : 1, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS },
    ),
  )

  workers.push(
    new Worker(
      'write',
      async (job) => {
        const { clusterId, attempt, feedback, priority } = job.data as {
          clusterId: string
          attempt?: number
          feedback?: string[]
          priority?: Priority
        }
        if (job.name === 'write-retry' && attempt !== undefined) {
          logger.info({ clusterId, attempt }, 'write retry from QA')
        }
        let result: WriteResult | null
        try {
          result = await processWriteJob({ clusterId, feedback, queuedAt: job.timestamp }, { router, payload, env, redis, bridge, recoverText: (c) => recoverReadableText(c, { payload }) })
        } catch (e) {
          // Every model (cloud and local) unavailable: try again when the quota resets.
          if (isQuotaExhausted(e)) {
            // The whole queue rests and this job goes back to its place, so the best story is written first when a model is free.
            // (It used to be put off one by one, at a low priority, until Gemini's daily reset: 507 times on 22 Dec, and stale by then.)
            const restMs = writeRestMs(e.resetAt)
            await queues.write.rateLimit(restMs)
            logger.warn({ clusterId, restMin: Math.round(restMs / 60_000), modelFreeAt: new Date(e.resetAt).toISOString() }, 'write queue rests: no model available')
            throw Worker.RateLimitError()
          }
          throw e
        }
        if (!result) return
        const triage = (job.data as { triage?: TriageResult }).triage
        await queues.qa.add(
          'qa',
          {
            clusterId,
            write: result,
            priority: priority ?? ((triage?.suggestedPriority ?? 'normal') as Priority),
            attempt: attempt ?? 0,
          },
          { priority: 5 },
        )
      },
      // The limiter is far above what one writer can do; BullMQ only honours queue.rateLimit() when a worker has one
      { connection, concurrency: 1, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS, limiter: { max: 1_000, duration: 60_000 } },
    ),
  )

  workers.push(
    new Worker(
      'qa',
      async (job) =>
        processQaJob(job.data, {
          router,
          payload,
          writeQueue: queues.write,
          mediaQueue: queues.media,
          notifyReview,
          autoApprove: env.AUTO_APPROVE,
        }),
      { connection, concurrency: 1, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS },
    ),
  )

  workers.push(
    new Worker(
      'media',
      async (job) =>
        job.name === HERO_BACKFILL_JOB
          ? processHeroBackfill(job.data, { payload, env, mediaQueue: queues.media, bridge })
          : processMediaJob(job.data, { payload, env, publishQueue: queues.publish, mediaQueue: queues.media, bridge }),
      { connection, concurrency: 2, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS },
    ),
  )

  workers.push(
    new Worker(
      'publish',
      async (job) => {
        const d = job.data as {
          clusterId: string
          write: WriteResult
          heroMediaId?: string
          socialMediaUrls?: string[]
          qaScore: number
          priority: Priority
          heroFallback?: boolean
          cardVersion?: number
        }
        const cluster = await payload.getCluster(d.clusterId)
        await processPublishJob(
          { ...d, triage: cluster.triage as TriageResult | undefined },
          { rerenderCards: (input) => rerenderStaleCards(input, { payload, env }), payload, socialQueue: queues.social, publishQueue: queues.publish, mediaQueue: queues.media, gate: env.EDITOR_GATE ? { redis } : undefined, redis, maxPerDay: env.NEWS_MAX_PUBLISH_PER_DAY },
        )
      },
      { connection, concurrency: 2, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS },
    ),
  )

  // Explainer pictures: Gemini (through the extension) or FLUX, claimed from the video service's media hub
  if (env.MEDIA_AGENT_TOKEN) {
    startExplainerImageWorker({
      hubUrl: env.VIDEO_HUB_URL,
      token: env.MEDIA_AGENT_TOKEN,
      deps: { bridge, geminiAccount: env.GEMINI_WEB_ACCOUNT, accountId: fluxCreds(env).accountId, aiToken: fluxCreds(env).token },
    })
  }

  // Explainer videos: the video service has no LLM, so the script is written here and left in Redis
  workers.push(
    new Worker(EXPLAINER_QUEUE, async (job) => (job.name === 'headlines' ? processHeadlineJob(job.data, { router, redis }) : processExplainerScript(job.data, { router, redis })), {
      connection,
      concurrency: 1,
      lockDuration: LONG_LOCK_MS,
      stalledInterval: LONG_LOCK_MS,
    }),
  )

  workers.push(
    new Worker(
      'social',
      async (job, token) => {
        // Quote cards ("who said what") have their own caps and log; they are not tied to an article
        if (job.name === QUOTE_JOB) {
          const res = await processQuoteJob(job.data as QuoteJobData, { env, payload, bridge, redis })
          if ('delayUntil' in res) {
            await job.moveToDelayed(res.delayUntil + Math.floor(Math.random() * 60_000), token)
            throw new DelayedError()
          }
          return res
        }
        const d = job.data as {
          articleId: string
          platform: 'facebook' | 'instagram' | 'x'
          copy: WriteResult['en']['socialCopy']
          mediaUrls: string[]
          priority: Priority
          url?: string
          title?: string
          clusterId?: string
        }
        // One story, one post per platform (ZAV-120): a sister article about the same event in the last 6h is skipped
        if (d.title) {
          const recent = await payload.getRecentSocialPosts(d.platform, 6)
          const dup = findDuplicateStory({ articleId: String(d.articleId), clusterId: d.clusterId, title: d.title }, recent.posts)
          if (dup) {
            logger.info({ articleId: d.articleId, platform: d.platform, duplicateOf: dup.articleId }, 'social post skipped: same story already posted')
            return { skipped: `duplicate of article ${dup.articleId}` }
          }
        }
        const settings = await payload.getSettings().catch(
          () => ({}) as import('./payload-client.js').PipelineSettings,
        )
        const cap = settings.dailyCaps?.[d.platform]
        // ZAV-115: daily cap, peak hours and spacing. If the count cannot be read, wait and retry rather than post blind.
        const now = Date.now()
        const sent = await payload.getSocialCount(pktDayStart(now))
        const slot = decideSlot({
          platform: d.platform,
          priority: d.priority,
          now,
          queuedAt: job.timestamp,
          settingsCaps: settings.dailyCaps,
          postedToday: sent.counts[d.platform] ?? 0,
          lastPostedAt: sent.lastPostedAt[d.platform],
        })
        if (slot.action === 'skip') {
          logger.info({ articleId: d.articleId, platform: d.platform, reason: slot.reason }, 'social post skipped')
          return { skipped: slot.reason }
        }
        if (slot.action === 'delay') {
          await job.moveToDelayed(slot.until + Math.floor(Math.random() * 60_000), token)
          throw new DelayedError()
        }
        if (d.platform === 'facebook') {
          await postFacebook(
            { articleId: d.articleId, copy: d.copy, mediaUrls: d.mediaUrls, url: d.url },
            { env, payload, bridge, settingsDailyCap: cap },
          )
        } else if (d.platform === 'instagram') {
          await postInstagram(
            { articleId: d.articleId, copy: d.copy, mediaUrls: d.mediaUrls, url: d.url },
            { env, payload, settingsDailyCap: cap },
          )
        } else {
          const r = await postX(
            { articleId: d.articleId, copy: d.copy, priority: d.priority, mediaUrls: d.mediaUrls, url: d.url },
            { env, payload, bridge },
          )
          // extension offline: try again in 15 min; decideSlot drops it once it has waited too long (MAX_WAIT_MS)
          if (r === 'no-route') {
            await job.moveToDelayed(Date.now() + X_OFFLINE_RETRY_MS + Math.floor(Math.random() * 60_000), token)
            throw new DelayedError()
          }
        }
      },
      { connection, concurrency: 1, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS },
    ),
  )

  workers.push(
    new Worker(
      'data',
      async (job) => {
        if (job.name === 'newsletter') {
          const mailer = smtpMailer({ host: env.MAIL_HOST, user: env.NEWS_MAIL_USER, password: env.NEWS_MAIL_PASSWORD! })
          return runNewsletter({ request: (m, p, b) => payload.request(m, p, b), mailer, kv: mailKv(redis), site: SITE_ORIGIN })
        }
        // Mobile prices: read the brands' official Pakistan sites, record price changes (once a day)
        if (job.name === 'phone-prices') return runPhonePrices((m, p, b, o) => payload.request(m, p, b, o))
        // Home appliance prices (zaviya.pk/prices): brand stores, once a day
        if (job.name === 'appliance-prices') return runAppliancePrices((m, p, b, o) => payload.request(m, p, b, o))
        // Store offers: one page of one retail store feed per tick, all day (appliances/retail.ts)
        // Product search: changed store offers -> Meilisearch (apps/web/src/endpoints/pipeline/search.ts); weekly full reindex
        if (job.name === 'search-report') return payload.request('POST', '/api/pipeline/search/report', {}, { timeoutMs: 60_000 })
        // Results watch: board sites + Google News every 30 min (docs/SEO-KEYWORD-PLAN.md 4.2)
        if (job.name === 'results-watch') return payload.request('POST', '/api/pipeline/results/watch', {}, { timeoutMs: 180_000 })
        // Punjab's notified rates: the department shows one day only, so each day's table is kept for the district pages
        if (job.name === 'punjab-rates') return payload.request('POST', '/api/pipeline/punjab-rates/save', {}, { timeoutMs: 30_000 })
        // Changed sitemap pages -> IndexNow (Bing, which ChatGPT search reads): results, vacations, rates, fees
        if (job.name === 'indexnow-sweep') return runIndexNowSweep({ request: (m, p, b, o) => payload.request(m, p, b, o), kv: redis, sitemapUrl: `${env.PAYLOAD_URL}/sitemap.xml` })
        // AI buying notes for the most popular product pages (low LLM priority, 2 per run)
        if (job.name === 'search-ai-notes') return runAiNotes({ request: (m, p, b, o) => payload.request(m, p, b, o), router }, 1)
        if (job.name === 'search-sync') return payload.request('POST', '/api/pipeline/search/sync', { reindex: Boolean((job.data as { reindex?: boolean })?.reindex) }, { timeoutMs: 110_000 })
        // Product search engine: probe candidate stores, crawl active ones page by page (apps/worker/src/search/engine.ts)
        if (job.name === 'search-engine') return runSearchTick({ request: (m, p, b, o) => payload.request(m, p, b, o), kv: redis, bridge: bridge as never })
        if (job.name === 'store-offers') return runRetailTick({ request: (m, p, b, o) => payload.request(m, p, b, o), kv: redis })
        // APGJSA Sarafa gold rate (the one Pakistani searchers expect): rows only when a story passes the checks
        if (job.name === 'sarafa') {
          const points = await fetchSarafaPoints(redis)
          await postRatePoints(payload, { points, snapshots: [] })
          return { points: points.length }
        }
        const rates = await fetchRatePoints(env, redis)
        await postRatePoints(payload, rates)
        return { points: rates.points.length, tables: rates.snapshots.map((x) => x.key) }
      },
      { connection, concurrency: 2, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS },
    ),
  )

  workers.push(
    new Worker(
      'discover',
      async (job) => {
        // Quote cards: watch-list posts and quotes from published stories (one card per round)
        if (job.name === 'quote-round') return runQuoteRound({ env, payload, bridge, redis, socialQueue: queues.social })
        // Viral radar: famous accounts' real videos, scored; VIRAL_RADAR=off|dry|live (default dry = log only)
        if (job.name === VIRAL_JOB) return runViralRound({ env: { ...env, VIRAL_RADAR: process.env.VIRAL_RADAR }, payload, bridge, redis })
        if (!bridge.isOnline()) return { skipped: 'extension offline' }
        const { sources } = await payload.getSources()
        const xSource = sources.find((s) => s.key === 'x-discovery')
        const igSource = sources.find((s) => s.key === 'instagram-discovery')
        const list = (v?: string, sep = ',') => v?.split(sep).map((x) => x.trim()).filter(Boolean)
        // The editor agent's sourcing plan (Payload) wins over env and the built-in defaults;
        // its active "hunts" are searched on X on top of the regular queries.
        const plan = (await payload.getSettings().catch(() => null))?.sourcingPlan
        const hunts = (plan?.hunts ?? []).filter((h) => Date.parse(h.until) > Date.now()).map((h) => h.query)
        const baseX = plan?.xQueries?.length ? plan.xQueries : list(env.DISCOVERY_X_QUERIES, '||')
        const result = await runDiscovery({
          bridge,
          xSourceId: xSource?.id,
          igSourceId: igSource?.id,
          xQueries: hunts.length ? [...hunts, ...(baseX ?? DEFAULT_X_QUERIES)].slice(0, 14) : baseX,
          igProfiles: plan?.igProfiles?.length ? plan.igProfiles : list(env.DISCOVERY_IG_PROFILES),
        })
        if (result.xTrends.length) {
          await redis.set(X_TRENDS_KEY, JSON.stringify({ at: new Date().toISOString(), trends: result.xTrends }))
          rememberTrends('x', result.xTrends.map((t) => t.name))
        }
        if (result.items.length) await storeItems(result.items)
        if (result.errors.some((e) => /checkpoint/.test(e))) {
          await telegram.notify('⚠️ Extension hit a security checkpoint during discovery. Paused until next round.')
        }
        return { items: result.items.length, trends: result.xTrends.length, errors: result.errors.length }
      },
      { connection, concurrency: 1, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS },
    ),
  )

  workers.push(
    new Worker(
      'metrics',
      async (job) =>
        job.name === 'social-metrics'
          ? runSocialMetrics({ env, payload })
          : job.name === 'comment-replies'
            ? runCommentReplies({ env, payload, kv: redisKv(redis) })
            : runLearningJob({ payload, router, telegram }),
      { connection, concurrency: 1, lockDuration: LONG_LOCK_MS, stalledInterval: LONG_LOCK_MS },
    ),
  )

  for (const w of workers) {
    w.on('failed', (job, err) => logger.error({ jobId: job?.id, err }, 'job failed'))
  }

  return {
    env,
    payload,
    router,
    bridge,
    telegram,
    queues,
    workers,
    redis,
    paused: false,
  }
}

export async function scheduleIngestSources(runtime: WorkerRuntime): Promise<void> {
  try {
    // Sources the code itself depends on (no feed to subscribe to) are created once if they are missing
    for (const b of BUILTIN_SOURCES) {
      await runtime.payload.ensureSource(b).then(
        (r) => r.created && logger.info({ key: b.key }, 'built-in source created'),
        (e) => logger.warn({ err: e instanceof Error ? e.message : e, key: b.key }, 'could not ensure built-in source'),
      )
    }
    const { sources } = await runtime.payload.getSources()
    const wanted = new Set(sources.map((s) => `ingest-${s.id}`))
    // Drop schedulers for sources that were disabled or deleted since the last start.
    for (const sched of await runtime.queues.ingest.getJobSchedulers()) {
      if (sched.key?.startsWith('ingest-') && !wanted.has(sched.key)) await runtime.queues.ingest.removeJobScheduler(sched.key)
    }
    for (const s of sources) {
      const data = { sourceId: s.id, url: s.url, type: s.type, etag: s.etag, lang: s.language }
      await runtime.queues.ingest.upsertJobScheduler(
        `ingest-${s.id}`,
        { every: Math.max(60, s.pollIntervalSec) * 1000 },
        { name: 'poll', data },
      )
      // Schedulers wait one full interval before their first run; poll once now too.
      await runtime.queues.ingest.add('poll', data, { jobId: `ingest-now-${s.id}-${Date.now()}` })
    }
  } catch (e) {
    logger.warn({ err: e }, 'Could not schedule ingest — Payload unavailable?')
  }

  // ZG-21: every 25 minutes, find trending topics with no Zaviya story and ingest credible sources for them (TREND_GAP=0 turns it off)
  if (process.env.TREND_GAP === '0') {
    await runtime.queues.ingest.removeJobScheduler('trend-gap').catch(() => {})
  } else {
    await runtime.queues.ingest.upsertJobScheduler('trend-gap', { every: 25 * 60 * 1000 }, { name: 'trend-gap', data: {} })
  }

  // ZAV-144: put deferred clusters whose retry job was lost back on the triage queue
  await runtime.queues.triage.upsertJobScheduler('release-deferred', { every: 5 * 60 * 1000 }, { name: 'release-deferred', data: {} })
  await runtime.queues.data.upsertJobScheduler('data-rates', { every: 30 * 60 * 1000 }, { name: 'rates', data: {} })
  await runtime.queues.data.upsertJobScheduler('data-sarafa', { every: 3 * 60 * 60 * 1000 }, { name: 'sarafa', data: {} })
  await runtime.queues.data.upsertJobScheduler('results-watch', { every: 30 * 60 * 1000 }, { name: 'results-watch', data: {} })
  await runtime.queues.data.upsertJobScheduler('punjab-rates', { every: 3 * 60 * 60 * 1000 }, { name: 'punjab-rates', data: {} })
  await runtime.queues.data.upsertJobScheduler('indexnow-sweep', { every: 15 * 60 * 1000 }, { name: 'indexnow-sweep', data: {} })
  await runtime.queues.discover.upsertJobScheduler(
    'discover-social',
    { every: runtime.env.DISCOVERY_INTERVAL_MIN * 60 * 1000 },
    { name: 'discover', data: {} },
  )
  await runtime.queues.discover.add('discover', {}, { delay: 60_000 })
  // Quote cards ("who said what"): a round every 45 minutes; QUOTE_CARDS=0 turns them off. Caps and quiet hours are in social/quote-config.ts.
  if (process.env.QUOTE_CARDS === '0') {
    await runtime.queues.discover.removeJobScheduler('quote-round').catch(() => {})
  } else {
    await runtime.queues.discover.upsertJobScheduler('quote-round', { every: 45 * 60 * 1000 }, { name: 'quote-round', data: {} })
  }
  // Viral radar (social/viral-radar.ts): a round every 40 minutes; VIRAL_RADAR=off removes it, dry (default) only logs, live posts.
  if (process.env.VIRAL_RADAR === 'off') {
    await runtime.queues.discover.removeJobScheduler(VIRAL_JOB).catch(() => {})
  } else {
    await runtime.queues.discover.upsertJobScheduler(VIRAL_JOB, { every: 40 * 60 * 1000 }, { name: VIRAL_JOB, data: {} })
  }
  await runtime.queues.data.add('rates', {})
  await runtime.queues.data.add('sarafa', {}, { delay: 90_000 })
  // Mobile prices and specs (zaviya.pk/mobile-prices): daily refresh from the official Pakistan sites. PHONE_PRICES=0 turns it off.
  if (process.env.PHONE_PRICES === '0') {
    await runtime.queues.data.removeJobScheduler('phone-prices').catch(() => {})
  } else {
    await runtime.queues.data.upsertJobScheduler('phone-prices', { every: 24 * 60 * 60 * 1000 }, { name: 'phone-prices', data: {} })
  }
  // Home appliance prices (zaviya.pk/prices): daily from the brands' own stores. APPLIANCE_PRICES=0 turns it off.
  if (process.env.APPLIANCE_PRICES === '0') {
    await runtime.queues.data.removeJobScheduler('appliance-prices').catch(() => {})
  } else {
    await runtime.queues.data.upsertJobScheduler('appliance-prices', { every: 24 * 60 * 60 * 1000 }, { name: 'appliance-prices', data: {} })
  }
  // Store offers (15 Nov 2026): rolling crawl of retail store feeds, one page every 5 minutes. STORE_OFFERS=0 turns it off.
  if (process.env.STORE_OFFERS === '0') {
    await runtime.queues.data.removeJobScheduler('store-offers').catch(() => {})
  } else {
    await runtime.queues.data.upsertJobScheduler('store-offers', { every: RETAIL_TICK_MS }, { name: 'store-offers', data: {} })
  }
  if (process.env.PRODUCT_SEARCH === '0') {
    await runtime.queues.data.removeJobScheduler('search-engine').catch(() => {})
    await runtime.queues.data.removeJobScheduler('search-report').catch(() => {})
    await runtime.queues.data.removeJobScheduler('search-sync').catch(() => {})
    await runtime.queues.data.removeJobScheduler('search-ai-notes').catch(() => {})
    await runtime.queues.data.removeJobScheduler('search-reindex').catch(() => {})
  } else {
    // the automatic engine replaces the fixed 3-store rotation (those stores are rows in search_hosts now)
    await runtime.queues.data.removeJobScheduler('store-offers').catch(() => {})
    await runtime.queues.data.upsertJobScheduler('search-engine', { every: SEARCH_TICK_MS }, { name: 'search-engine', data: {} })
    await runtime.queues.data.upsertJobScheduler('search-report', { every: 6 * 3_600_000 }, { name: 'search-report', data: {} })
    await runtime.queues.data.upsertJobScheduler('search-sync', { every: 2 * 60_000 }, { name: 'search-sync', data: {} })
    await runtime.queues.data.upsertJobScheduler('search-ai-notes', { every: 30 * 60_000 }, { name: 'search-ai-notes', data: {} })
    // weekly safety net: re-send everything (Sunday 04:00 PKT = 23:00 UTC Saturday)
    await runtime.queues.data.upsertJobScheduler('search-reindex', { pattern: '0 23 * * 6' }, { name: 'search-sync', data: { reindex: true } })
  }
  // ZAV-109 phase 2: confirmation mails and the 07:30 PKT briefing. Scheduled only with NEWSLETTER_SEND=true and the news@ password set.
  if (runtime.env.NEWSLETTER_SEND && runtime.env.NEWS_MAIL_PASSWORD) {
    await runtime.queues.data.upsertJobScheduler('newsletter', { every: 10 * 60 * 1000 }, { name: 'newsletter', data: {} })
    logger.info('newsletter sending is ON (every 10 min; briefing 07:30-11:30 PKT)')
  } else {
    await runtime.queues.data.removeJobScheduler('newsletter').catch(() => {})
  }
  await runtime.queues.metrics.upsertJobScheduler(
    'metrics-daily',
    { every: 24 * 60 * 60 * 1000 },
    { name: 'daily', data: {} },
  )
  // ZAV-108: 1 h / 24 h post metrics and the daily follower counts
  await runtime.queues.metrics.upsertJobScheduler('social-metrics', { every: 30 * 60 * 1000 }, { name: 'social-metrics', data: {} })
  // ZAV-111 / ZAV-132: friendly replies to comments on our own FB and IG posts (kill switch: COMMENT_REPLIES=0)
  await runtime.queues.metrics.upsertJobScheduler('comment-replies', { every: 30 * 60 * 1000 }, { name: 'comment-replies', data: {} })
}

export async function pauseAll(runtime: WorkerRuntime): Promise<void> {
  runtime.paused = true
  await Promise.all(Object.values(runtime.queues).map((q) => q.pause()))
}

export async function resumeAll(runtime: WorkerRuntime): Promise<void> {
  runtime.paused = false
  await Promise.all(Object.values(runtime.queues).map((q) => q.resume()))
}

export async function getQueueStats(runtime: WorkerRuntime): Promise<string> {
  const lines: string[] = []
  for (const name of QUEUE_NAMES) {
    const counts = await runtime.queues[name].getJobCounts('waiting', 'active', 'failed')
    lines.push(`${name}: w=${counts.waiting} a=${counts.active} f=${counts.failed}`)
  }
  const health = await runtime.router.health()
  lines.push(`ollama=${health.ollama} gemini=${health.gemini}`)
  return lines.join('\n')
}

export async function shutdownRuntime(runtime: WorkerRuntime): Promise<void> {
  await Promise.all(runtime.workers.map((w) => w.close()))
  await Promise.all(Object.values(runtime.queues).map((q) => q.close()))
  runtime.redis.disconnect()
}
