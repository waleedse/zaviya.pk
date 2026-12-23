import type { Job, Queue } from 'bullmq'
import type { PayloadClient } from '../payload-client.js'
import { logger } from '../logger.js'
import { MAX_SOURCE_AGE_MS } from './pitch.js'
import { findSameStory, type RecentArticle } from './same-story.js'

/**
 * Keeping the write line short and free of twins (23 Dec 2026).
 *
 * Measured that day: 1,056 jobs for 1,032 stories, 944 of them older than 12 hours, while the writer manages about 40 stories a
 * day. The sweep that puts lost stories back looked only at the first 500 jobs, did not find stories further back and queued them
 * again, so one story could be written twice (6 cases in 14 days, the last one "BISP digital wallet: Peshawar women receive free SIMs").
 */

/** A story joins the line with a source of at most this age, so after the same time in the line it can no longer be published. */
export const WRITE_LINE_MAX_AGE_MS = MAX_SOURCE_AGE_MS

type LineJob = Pick<Job, 'id' | 'name' | 'timestamp' | 'data' | 'opts' | 'remove'>

const clusterOf = (j: LineJob): string => String((j.data as { clusterId?: unknown } | undefined)?.clusterId ?? '')

/** Jobs to take out: too old, or a second job for a story that already has a better one (a retry first, then the higher priority, then the older). */
export function surplusJobs<T extends LineJob>(jobs: T[], now = Date.now()): { old: T[]; twins: T[] } {
  const old = jobs.filter((j) => now - j.timestamp > WRITE_LINE_MAX_AGE_MS)
  const gone = new Set(old)
  const rank = (j: T): number[] => [j.name === 'write-retry' ? 0 : 1, j.opts?.priority ?? 0, j.timestamp]
  const better = (a: T, b: T): boolean => {
    const [x, y] = [rank(a), rank(b)]
    const i = x.findIndex((v, k) => v !== y[k])
    return i >= 0 && x[i]! < y[i]!
  }
  const best = new Map<string, T>()
  const twins: T[] = []
  for (const j of jobs) {
    const id = clusterOf(j)
    if (gone.has(j) || !id) continue
    const held = best.get(id)
    if (!held) best.set(id, j)
    else if (better(j, held)) {
      twins.push(held)
      best.set(id, j)
    } else twins.push(j)
  }
  return { old, twins }
}

/**
 * Takes surplus jobs out of the write line. The stories themselves are not touched: a cluster left in 'writing' without a job is
 * picked up by releaseStuckApproved, which closes it as stale, or queues it again when a new source has joined it.
 */
export async function pruneWriteLine(queue: Pick<Queue, 'getJobs'>, now = Date.now()): Promise<{ old: number; twins: number; left: number }> {
  const jobs = ((await queue.getJobs(['waiting', 'prioritized', 'delayed'], 0, -1)) as LineJob[]).filter(Boolean)
  const { old, twins } = surplusJobs(jobs, now)
  const drop = async (list: LineJob[]): Promise<number> => {
    let n = 0
    // A job the writer has just picked up is locked and cannot be removed: it is simply left alone
    for (const j of list) if (await j.remove().then(() => true, () => false)) n++
    return n
  }
  const res = { old: await drop(old), twins: await drop(twins) }
  const left = jobs.length - res.old - res.twins
  if (res.old || res.twins) logger.info({ ...res, left }, 'write line cleaned: old and repeated jobs removed')
  return { ...res, left }
}

/**
 * Triage compares a new story with the articles we hold at that moment. Two outlets' reports of one event can both pass it and then
 * wait for hours; when the first is published the second is a twin (petrol Rs302 at 02:39 and 04:12 on 23 Dec). This asks the same
 * question again, only about articles that went live after `since`: older ones were already judged by triage.
 */
export async function publishedMeanwhile(
  titles: (string | undefined)[],
  since: number,
  payload: Pick<PayloadClient, 'recentArticles'>,
  now = Date.now(),
): Promise<RecentArticle | null> {
  const mine = titles.filter((t): t is string => Boolean(t))
  if (!mine.length || !Number.isFinite(since)) return null
  try {
    const later = (await payload.recentArticles()).filter((a) => a.published && a.publishedAt && Date.parse(a.publishedAt) > since)
    // One title at a time: each of them counts like a cluster headline
    for (const t of mine) {
      const v = findSameStory([t], later, now)
      if (v.kind !== 'none') return v.article
    }
  } catch (e) {
    logger.warn({ err: e instanceof Error ? e.message : e }, 'twin check failed, continuing')
  }
  return null
}
