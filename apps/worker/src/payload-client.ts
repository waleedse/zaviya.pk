import type { CategorySlug, Priority } from '@zaviya/shared'
import { logger } from './logger.js'

export interface PipelineSource {
  id: string
  key?: string
  name: string
  url: string
  type: string
  trustTier: 1 | 2 | 3
  language?: string
  categoryHint?: string
  pollIntervalSec: number
  etag?: string | null
  lastPolledAt?: string | null
}

/** Queued from the admin Control Room, delivered with the heartbeat response. */
export interface WorkerCommand {
  id: string
  kind: 'write' | 'triage' | 'pause' | 'resume' | 'discover' | 'ingest' | 'gate' | 'pitch' | 'reimage'
  payload: { clusterId?: string; articleId?: string; action?: 'publish' | 'reject' | 'write'; note?: string; brief?: string; photo?: boolean; index?: boolean }
}

export interface SourceItemInput {
  sourceId: string
  externalId: string
  url: string
  title: string
  summary?: string
  contentText?: string
  publishedAt: string
  lang: string
  hash: string
}

export interface ClusterItem {
  id: string
  title: string
  url: string
  summary?: string
  contentText?: string
  publishedAt: string
  source: { name: string; trustTier: 1 | 2 | 3 }
}

export interface ClusterDetail {
  id: string
  headline?: string
  status: string
  itemCount: number
  distinctSources: number
  maxTier: 1 | 2 | 3
  triage?: unknown
  article?: string | null
  items: ClusterItem[]
}

export interface PipelineArticleLocale {
  title: string
  titleVariants: string[]
  slug: string
  dek: string
  keyPoints: string[]
  bodyMarkdown: string
  whatItMeans: string
  faqs: { q: string; a: string }[]
  tags: string[]
  metaDescription?: string
  altText?: string
}

export interface PipelineArticleInput {
  articleId?: string
  clusterId?: string
  category: CategorySlug
  priority: Priority
  isBreaking?: boolean
  isLive?: boolean
  /** SEO reset: stories are noindex unless this is true (and the thin checks pass) */
  indexable?: boolean
  /** The reader can act on it (job, visa, last date, scheme, price) */
  service?: boolean
  status: 'draft' | 'in_review' | 'published'
  heroMediaId?: string
  sources: { name: string; url: string; tier: 1 | 2 | 3; publishedAt?: string }[]
  embeds?: { type: 'x' | 'instagram' | 'youtube'; url: string }[]
  ai: {
    model: string
    promptVersion: string
    triageScore?: number
    qaScore?: number
    originality?: number
    generatedAt: string
  }
  locales: Partial<Record<'en' | 'ur', PipelineArticleLocale>>
}

export interface PipelineSettings {
  thresholds?: { publish?: number; review?: number }
  dailyCaps?: Record<string, number>
  sourcingPlan?: {
    xQueries?: string[]
    igProfiles?: string[]
    hunts?: { query: string; until: string }[]
    minIntervalMin?: number
    dailyArticleCap?: number
  } | null
  publishWindow?: { start: string; end: string }
  minIntervalMin?: number
  activeModels?: Record<string, string>
  killSwitch?: boolean
  categoryWeights?: Record<string, number>
  lastPublishedAt?: string
  articlesPublishedToday?: number
}

export interface ReadableItem {
  id: string
  title: string
  url: string
  clusterId: string | null
  publishedAt: string
  chars: number
  source: { id: string; name: string; trustTier: number }
}

export interface ReviewBacklogCluster {
  id: string
  headline: string
  updatedAt: string
  distinctSources: number
  maxTier: number
  triage: Record<string, unknown>
  review: { id: string; reason: string; flags: string[]; decision: string | null } | null
}

export class PayloadClient {
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey?: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  private headers(json = true): HeadersInit {
    const h: Record<string, string> = {}
    if (json) h['Content-Type'] = 'application/json'
    if (this.apiKey) h.Authorization = `users API-Key ${this.apiKey}`
    return h
  }

  async request<T>(
    method: string,
    path: string,
    body?: unknown,
    opts?: { timeoutMs?: number; retries?: number },
  ): Promise<T> {
    const timeoutMs = opts?.timeoutMs ?? 30_000
    const retries = opts?.retries ?? 3
    let lastErr: unknown
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const res = await this.fetchFn(`${this.baseUrl}${path}`, {
          method,
          headers: this.headers(body !== undefined && !(body instanceof FormData)),
          body:
            body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(timeoutMs),
        })
        if (res.status >= 500 && attempt < retries - 1) {
          await sleep(500 * 2 ** attempt)
          continue
        }
        if (!res.ok) {
          const text = await res.text().catch(() => '')
          throw new Error(`Payload ${method} ${path} failed (${res.status}): ${text}`)
        }
        if (res.status === 204) return undefined as T
        return (await res.json()) as T
      } catch (e) {
        lastErr = e
        if (attempt < retries - 1) await sleep(500 * 2 ** attempt)
      }
    }
    throw lastErr
  }

  getSources() {
    return this.request<{ sources: PipelineSource[] }>('GET', '/api/pipeline/sources')
  }

  /** Creates a built-in source unless one with this key exists (ZAV-86) */
  ensureSource(body: { key: string; name: string; url: string; type: 'rss' | 'gnews' | 'data'; trustTier: 1 | 2 | 3; language?: string; categoryHint?: string; pollIntervalSec?: number }) {
    return this.request<{ id: string; created: boolean }>('POST', '/api/pipeline/sources', body)
  }

  patchSource(id: string, body: { etag?: string; lastPolledAt?: string }) {
    return this.request<{ ok: true }>('PATCH', `/api/pipeline/sources/${id}`, body)
  }

  postSourceItems(items: SourceItemInput[]) {
    return this.request<{ inserted: { id: string; externalId: string }[]; skipped: number }>(
      'POST',
      '/api/pipeline/source-items',
      { items: items.map(clampSourceItem) },
    )
  }

  reembedCandidates(model: string, hours: number, limit: number) {
    return this.request<{ items: { id: string; title: string; summary: string | null }[] }>(
      'GET',
      `/api/pipeline/reembed-candidates?model=${encodeURIComponent(model)}&hours=${hours}&limit=${limit}`,
    )
  }

  storeReembedded(model: string, items: { id: string; embedding: number[] }[]) {
    return this.request<{ stored: number }>('POST', '/api/pipeline/reembed', { model, items })
  }

  clusterMatch(body: {
    sourceItemId: string
    embedding: number[]
    model?: string
    windowHours?: number
    threshold?: number
  }) {
    return this.request<{ clusterId: string; isNew: boolean; similarity: number }>(
      'POST',
      '/api/pipeline/cluster-match',
      body,
    )
  }

  getCluster(id: string) {
    return this.request<ClusterDetail>('GET', `/api/pipeline/clusters/${id}`)
  }

  /** Full text read by the Chrome extension for an item the server could not fetch */
  patchSourceItem(id: string, data: { contentText?: string; summary?: string }) {
    return this.request('PATCH', `/api/source-items/${id}`, data)
  }

  patchCluster(
    id: string,
    body: { status?: string; triage?: unknown; article?: string },
  ) {
    return this.request<{ ok: true }>('PATCH', `/api/pipeline/clusters/${id}`, body)
  }

  postArticle(input: PipelineArticleInput) {
    return this.request<{ id: string; status: string; urls: { en?: string; ur?: string } }>(
      'POST',
      '/api/pipeline/articles',
      input,
    )
  }

  postLiveUpdate(id: string, body: { at: string; text: { en?: string; ur?: string } }) {
    return this.request<{ ok: true }>('POST', `/api/pipeline/articles/${id}/live-update`, body)
  }

  postReview(body: { clusterId: string; articleId?: string; reason: string; flags: string[] }) {
    return this.request<{ id: string }>('POST', '/api/pipeline/review', body)
  }

  patchReview(
    id: string,
    body: { decision: string; decidedBy: string; telegramMessageId?: string },
  ) {
    return this.request<{ ok: true; clusterId: string; articleId?: string }>(
      'PATCH',
      `/api/pipeline/review/${id}`,
      body,
    )
  }

  internalLinks(keywords: string[], locale: 'en' | 'ur', limit = 5) {
    return this.request<{ links: { title: string; url: string }[] }>(
      'POST',
      '/api/pipeline/internal-links',
      { keywords, locale, limit },
    )
  }

  /** ZAV-301: recent source items with real article text (tier 1-2), without the text: candidates to back a headline-only cluster */
  readableItems(hours = 24) {
    return this.request<{ items: ReadableItem[] }>('GET', `/api/pipeline/readable-items?hours=${hours}`)
  }

  /** ZAV-301: copy a readable item of another outlet into a cluster as one more source */
  attachItem(clusterId: string, sourceItemId: string) {
    return this.request<{ ok: true; id: string }>('POST', `/api/pipeline/clusters/${clusterId}/attach-item`, { sourceItemId })
  }

  /** ZAV-301: in_review clusters (no article yet) idle for `minAgeMin` minutes, with their latest review-queue row */
  reviewBacklog(minAgeMin: number) {
    return this.request<{ clusters: ReviewBacklogCluster[] }>('GET', `/api/pipeline/review-backlog?minAgeMin=${minAgeMin}`)
  }

  /** Clusters deferred by the triage rules and untouched for `minAgeMin` minutes (ZAV-144) */
  deferredClusters(minAgeMin: number) {
    return this.request<{ clusters: { id: string; updatedAt: string; reason: string }[] }>('GET', `/api/pipeline/deferred-clusters?minAgeMin=${minAgeMin}`)
  }

  /** Clusters left in 'new' without a triage job: corroborated ones idle `minAgeMin`, lone tier 1-2 ones older than `lonelyAgeMin` (ZAV-147) */
  stuckNewClusters(minAgeMin: number, lonelyAgeMin: number, minSources: number) {
    return this.request<{ clusters: { id: string; updatedAt: string; distinctSources: number }[] }>(
      'GET',
      `/api/pipeline/stuck-new-clusters?minAgeMin=${minAgeMin}&lonelyAgeMin=${lonelyAgeMin}&minSources=${minSources}`,
    )
  }

  /** Editor-approved (or publish-decided) clusters with no article that nothing is working on (ZAV-107) */
  stuckApprovedClusters(minAgeMin: number, writingAgeMin: number, publishAgeMin: number) {
    return this.request<{ clusters: { id: string; status: string; updatedAt: string; triage: Record<string, unknown> }[] }>(
      'GET',
      `/api/pipeline/stuck-approved-clusters?minAgeMin=${minAgeMin}&writingAgeMin=${writingAgeMin}&publishAgeMin=${publishAgeMin}`,
    )
  }

  /** Clears isLive on stories with no live update for 4 h (ZAV-214) */
  expireLive() {
    return this.request<{ expired: number[] }>('POST', '/api/pipeline/live/expire', {})
  }

  /** Drops breaking flags older than 24 h on live articles (ZAV-143) */
  expireBreaking() {
    return this.request<{ expired: number[] }>('POST', '/api/pipeline/breaking/expire', {})
  }

  /** Articles of the last 48h (live and editor drafts) for same-story matching */
  recentArticles() {
    return this.request<import('./pipeline/same-story.js').RecentArticle[]>('GET', '/api/pipeline/recent-articles')
  }

  titleCheck(title: string, locale: 'en' | 'ur') {
    return this.request<{ maxSimilarity: number; closest?: { title: string; url: string } }>(
      'POST',
      '/api/pipeline/title-check',
      { title, locale },
    )
  }

  retract(id: string, reason: string) {
    return this.request<{ socialPosts: { id: string; platform: string; externalId?: string }[] }>(
      'POST',
      `/api/pipeline/retract/${id}`,
      { reason },
    )
  }

  postDataPoints(
    points: {
      series: string
      city?: string
      value: number
      unit: string
      source: string
      observedAt: string
    }[],
    snapshots: { key: string; table: { label: string; values: Record<string, number | string> }[] }[] = [],
  ) {
    return this.request<{ inserted: number }>('POST', '/api/pipeline/data-points', { points, snapshots })
  }

  upsertSocialPost(body: {
    idempotencyKey: string
    article: string
    platform: string
    format: string
    copy: string
    mediaUrls: string[]
    status: string
    scheduledAt?: string
    postedAt?: string
    externalId?: string
    via?: string
    error?: string
  }) {
    // A retry that succeeds must not keep the earlier attempt's error
    const payload = body.status === 'posted' && body.error === undefined ? { ...body, error: '' } : body
    return this.request<{ id: string; created: boolean }>('POST', '/api/pipeline/social-posts', payload)
  }

  /** Posts that went out since `sinceIso` (posted, in flight, or marked failed but live), per platform, with the last post time (ZAV-115) */
  getSocialCount(sinceIso: string) {
    return this.request<{ counts: Record<string, number>; lastPostedAt: Record<string, string | null> }>(
      'GET',
      `/api/pipeline/social-count?since=${encodeURIComponent(sinceIso)}`,
    )
  }

  /** Posts of the last 50 h that have an external id, with stored metrics (ZAV-108) */
  getRecentSocialPosts50h() {
    return this.request<{ posts: { id: string | number; platform: string; externalId: string; postedAt: string; metrics: unknown }[] }>(
      'GET',
      '/api/pipeline/social-posts/recent?hours=50',
    )
  }

  putSocialMetrics(id: string | number, window: 'h1' | 'h24', data: Record<string, number | string | null>) {
    return this.request<{ ok: true }>('PUT', `/api/pipeline/social-posts/${id}/metrics`, { window, data })
  }

  getFollowers(days = 14) {
    return this.request<{ followers: { date: string; facebook?: number; instagram?: number; x?: number }[] }>('GET', `/api/pipeline/followers?days=${days}`)
  }

  putFollowers(body: { date: string; facebook?: number; instagram?: number; x?: number }) {
    return this.request<{ ok: true }>('POST', '/api/pipeline/followers', body)
  }

  /** Stories already posted (or queued) on a platform in the last `hours` (ZAV-120) */
  getRecentSocialPosts(platform: string, hours = 6) {
    return this.request<{ posts: { articleId: string; clusterId: string | null; title: string }[] }>(
      'GET',
      `/api/pipeline/social-recent?platform=${platform}&hours=${hours}`,
    )
  }

  /** Sets one social platform's daily cap (the settings global is admin-only, so this goes through the pipeline API) */
  setDailyCap(platform: string, perDay: number) {
    return this.request<{ ok: true; dailyCaps: Record<string, number> }>('PUT', '/api/pipeline/daily-cap', { platform, perDay })
  }

  getSettings() {
    return this.request<PipelineSettings>('GET', '/api/pipeline/settings')
  }

  heartbeat(body: {
    version: string
    queues: Record<string, { waiting: number; delayed?: number; active: number; failed: number }>
    [extra: string]: unknown
  }) {
    return this.request<{ ok: true; killSwitch: boolean; commands?: WorkerCommand[] }>('POST', '/api/pipeline/heartbeat', body)
  }

  async uploadMedia(file: Blob, meta: {
    alt: string
    credit?: string
    license: string
    isAiGenerated?: boolean
    /** Descriptive file name (good for image SEO); extension is added from the MIME type */
    filename?: string
  }): Promise<{ id: string; url?: string | null }> {
    const form = new FormData()
    const ext = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/webp' ? 'webp' : 'png'
    const base = (meta.filename ?? `zaviya-${Date.now()}`).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
    const { filename: _omit, ...payloadMeta } = meta
    form.append('file', file, `${base}.${ext}`)
    form.append('_payload', JSON.stringify(payloadMeta))
    const res = await this.fetchFn(`${this.baseUrl}/api/media`, {
      method: 'POST',
      headers: this.headers(false),
      body: form,
      signal: AbortSignal.timeout(60_000),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      logger.warn({ status: res.status, text }, 'media upload failed')
      throw new Error(`Media upload failed (${res.status})`)
    }
    const doc = (await res.json()) as {
      doc?: { id?: string; url?: string | null }
      id?: string
      url?: string | null
    }
    const id = doc.doc?.id ?? doc.id
    if (!id) throw new Error('Media upload: missing id')
    const url = doc.doc?.url ?? doc.url ?? null
    return { id: String(id), url }
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

/**
 * Payload text fields hold at most 40,000 characters. One feed (source 89, 16 Nov) put a whole page into an item's
 * summary, the server refused the batch with 400 and every poll of that feed failed. Long text is cut, never the batch.
 */
export const SOURCE_TEXT_MAX = 39_000
export function clampSourceItem<T extends { title?: string; summary?: string | null; contentText?: string | null }>(it: T): T {
  const cut = (v: string | null | undefined, max: number) => (typeof v === 'string' && v.length > max ? v.slice(0, max) : v)
  return { ...it, title: cut(it.title, 1000), summary: cut(it.summary, SOURCE_TEXT_MAX), contentText: cut(it.contentText, SOURCE_TEXT_MAX) } as T
}
