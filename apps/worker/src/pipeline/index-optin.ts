import type { PayloadClient } from '../payload-client.js'
import { logger } from '../logger.js'

/**
 * Indexable explainers (T0 plan, 15 Dec 2026). Stories are noindex by default (SEO reset, 12 Dec). The editor may opt a
 * story in on approval (`index: true` in the pitch or gate decision); the worker forwards it as `indexable: true` to the
 * pipeline endpoint, which still applies the thin-story checks (storyNoindex) as the last gate.
 * Since 22 Dec 2026 service stories (service-story.ts) are opted in by the worker itself: editors had opted in nothing on
 * 16-20 Dec, so not one of 188 stories could be found in a search engine.
 * Cap: at most MAX_INDEXABLE_PER_DAY stories per Pakistan day are published indexable, counted from the database.
 */
export const MAX_INDEXABLE_PER_DAY = 10

const PKT_OFFSET_MS = 5 * 60 * 60_000
const DAY_MS = 24 * 60 * 60_000

/** True when the editor opted this story in (stored in the cluster triage by the approval). */
export function editorIndex(triage: unknown): boolean {
  return Boolean(triage && typeof triage === 'object' && (triage as { editorIndex?: unknown }).editorIndex === true)
}

/** Start of the current Asia/Karachi day (UTC+5, no DST) as an ISO string. */
export function pakistanDayStartIso(now = Date.now()): string {
  return new Date(Math.floor((now + PKT_OFFSET_MS) / DAY_MS) * DAY_MS - PKT_OFFSET_MS).toISOString()
}

/** Articles published since midnight PKT that are indexable (seo.noindex false). Old and hand-made pages count too. */
export async function indexablePublishedToday(payload: Pick<PayloadClient, 'request'>, now = Date.now()): Promise<number> {
  const since = encodeURIComponent(pakistanDayStartIso(now))
  const res = await payload.request<{ totalDocs?: number }>(
    'GET',
    `/api/articles?where[_status][equals]=published&where[seo.noindex][not_equals]=true&where[publishedAt][greater_than_equal]=${since}&limit=0&depth=0`,
  )
  return res.totalDocs ?? 0
}

/**
 * What to send as `indexable`: undefined when nobody opted in (the endpoint then leaves the saved flag alone),
 * true when opted in and under the daily cap, false when over the cap or the count could not be read (fail closed).
 */
export async function resolveIndexable(
  optedIn: boolean,
  payload: Pick<PayloadClient, 'request'>,
  ctx: { clusterId?: string; articleId?: string },
  now = Date.now(),
): Promise<boolean | undefined> {
  if (!optedIn) return undefined
  try {
    const today = await indexablePublishedToday(payload, now)
    if (today >= MAX_INDEXABLE_PER_DAY) {
      logger.warn({ ...ctx, today, cap: MAX_INDEXABLE_PER_DAY }, 'indexable story, but the daily index cap is reached: stays noindex')
      return false
    }
    logger.info({ ...ctx, today, cap: MAX_INDEXABLE_PER_DAY }, 'story opted into search: indexable')
    return true
  } catch (e) {
    logger.warn({ ...ctx, err: e instanceof Error ? e.message : e }, 'could not count today\'s indexable stories: stays noindex')
    return false
  }
}
