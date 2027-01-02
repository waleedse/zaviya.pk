import { PageReadResultSchema } from '@zaviya/shared'
import type { BridgeServer } from '../bridge/server.js'
import { WriterOutputSchema, type WriterOutput } from '@zaviya/shared'
import { isQuotaExhausted, zodToJsonSchema, type LLMRouter } from '@zaviya/llm'
import type { ClusterItem, PayloadClient } from '../payload-client.js'
import { writeEnSystemPrompt, WRITE_EN_PROMPT_VERSION } from '../prompts/write_en.js'
import { writeUrSystemPrompt, WRITE_UR_PROMPT_VERSION } from '../prompts/write_ur.js'
import { parseModelJson } from './json-tolerant.js'
import { extractUrls, dropUnsupportedFaqs } from './qa-checks.js'
import { logger } from '../logger.js'
import { freshForApproved } from './pitch.js'
import type { WorkerEnv } from '../config.js'
import type { Redis } from 'ioredis'
import { fetchArticleText } from '../ingest/extract.js'
import { isAllowedByRobots } from '../ingest/robots.js'
import { researchSeo, seoBrief, type SeoPlan } from './seo.js'
import { scrubWriterCopy } from './seo-scrub.js'
import { opinionCue, pageFromWrongOutlet, pageUnrelatedToHeadline } from './story-kind.js'
import { globalTopicBrief } from './global-news.js'
import { publishedMeanwhile } from './write-line.js'
import { isTrendMarked } from '../ingest/trend-gap-mark.js'

export interface WriteResult {
  en: WriterOutput & { title: string }
  /** Missing while the site runs English-only (WRITE_URDU=false) */
  ur?: WriterOutput & { title: string }
  allowedUrls: string[]
  promptVersions: { en: string; ur: string }
  seo?: SeoPlan
  /** Which model actually wrote each locale (after any rotation/fallback) */
  models?: { en: string; ur?: string }
  /** When this story was last compared with our published ones (ms); the publish step looks only at newer articles */
  twinCheckedAt?: number
}

function wrapSources(items: { id?: string; title: string; contentText?: string; summary?: string; url: string }[]) {
  // ~12k characters of source text keeps the prompt inside a local model's 8k-token window.
  const perItem = Math.max(1200, Math.floor(12_000 / Math.max(1, items.length)))
  return items
    .slice(0, 8)
    .map((it) => ({ ...it, contentText: it.contentText?.slice(0, perItem) }))
    .map(
      (it, i) =>
        `<source id="${it.id ?? i}">\n${it.title}\n${it.summary ?? ''}\n${it.contentText ?? ''}\nURL: ${it.url}\n</source>`,
    )
    .join('\n\n')
}

/** Related Zaviya stories the writer may link to (fetched up front instead of via tool calls). */
async function internalLinksBlock(payload: PayloadClient, keywords: string[], locale: 'en' | 'ur', urlLog: Set<string>): Promise<string> {
  if (!keywords.length) return ''
  try {
    const { links } = await payload.internalLinks(keywords.slice(0, 6), locale, 5)
    if (!links.length) return ''
    for (const l of links) urlLog.add(l.url)
    return `\n\nRelated Zaviya articles you may link to where genuinely relevant (use the exact URLs):\n${links.map((l) => `- ${l.title}: ${l.url}`).join('\n')}`
  } catch {
    return ''
  }
}

export function pickBestTitle(options: string[], checks: { maxSimilarity: number }[]): string {
  let best = options[0]!
  let bestScore = Infinity
  for (let i = 0; i < options.length; i++) {
    const t = options[i]!
    const sim = checks[i]?.maxSimilarity ?? 1
    const lenPenalty = Math.abs(t.length - 60) * 0.01
    const score = sim + lenPenalty
    if (score < bestScore) {
      bestScore = score
      best = t
    }
  }
  return best
}

export function stripUnverifiedUrls(body: string, allowed: Set<string>): string {
  const urls = extractUrls(body)
  let out = body
  for (const u of urls) {
    if (!allowed.has(u)) {
      out = out.replaceAll(u, '')
      logger.warn({ url: u }, 'stripped unverified URL from draft')
    }
  }
  return out
}

async function runLocaleWrite(
  task: 'write_en' | 'write_ur',
  deps: {
    router: LLMRouter
    payload: PayloadClient
    system: string
    userContent: string
    urlLog: Set<string>
    locale: 'en' | 'ur'
    /** a story trending in Pakistan: first call on the daily Gemini budget */
    urgent?: boolean
  },
): Promise<WriterOutput & { title: string; model: string }> {
  const format = zodToJsonSchema(WriterOutputSchema, { target: 'openApi3' }) as Record<string, unknown>
  const messages = [
    { role: 'system' as const, content: deps.system },
    { role: 'user' as const, content: deps.userContent },
  ]
  // One request per locale: the sources and links are already in the prompt.
  const res = await deps.router.chat(task, { messages, format, temperature: 0.4, maxTokens: 8192, timeoutMs: 180_000, urgent: deps.urgent })
  let model = `${res.provider}:${res.model}`
  let parsed: WriterOutput
  try {
    parsed = WriterOutputSchema.parse(parseModelJson(res.content))
  } catch (err) {
    // One repair pass with the validation error, instead of discarding the draft.
    try {
      const repair = await deps.router.chat(task, {
        messages: [
          ...messages,
          { role: 'assistant', content: res.content },
          { role: 'user', content: `That JSON is invalid: ${err instanceof Error ? err.message.slice(0, 800) : String(err)}. Return the corrected JSON only.` },
        ],
        format,
        temperature: 0,
        timeoutMs: 180_000,
        urgent: deps.urgent,
      })
      model = `${repair.provider}:${repair.model}`
      parsed = WriterOutputSchema.parse(parseModelJson(repair.content))
    } catch (err2) {
      if (isQuotaExhausted(err2)) throw err2
      // ZAV-210: the repair failed too; one fresh attempt before the cluster is left stuck in 'writing'
      logger.warn({ task, err: err2 instanceof Error ? err2.message : err2 }, 'writer JSON repair failed, retrying once')
      const retry = await deps.router.chat(task, { messages, format, temperature: 0.2, maxTokens: 8192, timeoutMs: 180_000, urgent: deps.urgent })
      model = `${retry.provider}:${retry.model}`
      parsed = WriterOutputSchema.parse(parseModelJson(retry.content))
    }
  }

  const checks = await Promise.all(
    parsed.titleOptions.map((t) => deps.payload.titleCheck(t, deps.locale).catch(() => ({ maxSimilarity: 1 }))),
  )
  const title = pickBestTitle(parsed.titleOptions, checks)
  const bodyMarkdown = stripUnverifiedUrls(parsed.bodyMarkdown, deps.urlLog)
  return { ...parsed, bodyMarkdown, title, model }
}

/** Read up to three thin source items through the extension; true when any text was saved. */
export async function enrichFromExtension(
  items: { id?: string; title: string; summary?: string; contentText?: string; url: string }[],
  payload: PayloadClient,
  bridge: Pick<BridgeServer, 'isOnline' | 'send'>,
  clusterId: string,
  max = 3,
): Promise<boolean> {
  let saved = false
  // ZAV-107: a snippet of a couple of hundred characters (ProPakistani) is as unreadable as no text at all
  const thin = items.filter((it) => it.id && sourceTextChars([it]) < 300).slice(0, max)
  for (const it of thin) {
    try {
      const raw = await bridge.send({ id: `read_${clusterId}_${it.id}_${Date.now()}`, type: 'page.read', payload: { url: it.url } }, 60_000)
      const page = PageReadResultSchema.parse(raw)
      if (page.text.length < 300) continue
      // The extension must have read the outlet the headline names (a stale tab once returned a Dawn editorial for a Nikkei item)
      if (pageFromWrongOutlet(it.title, page.url)) {
        logger.warn({ clusterId, itemId: it.id, host: new URL(page.url).hostname, title: it.title }, 'extension page is from a different outlet than the headline, ignored')
        continue
      }
      // ... and the right story: the same outlet's other article must not stand in for it (ZAV-234)
      if (pageUnrelatedToHeadline(it.title, page)) {
        logger.warn({ clusterId, itemId: it.id, pageTitle: page.title, title: it.title }, 'extension page is about a different story than the headline, ignored')
        continue
      }
      await payload.patchSourceItem(it.id!, { contentText: `${page.text}\n\n(Read from ${new URL(page.url).hostname})` })
      saved = true
      logger.info({ clusterId, itemId: it.id, host: new URL(page.url).hostname, chars: page.text.length }, 'source text read by extension')
    } catch (e) {
      logger.warn({ clusterId, itemId: it.id, err: e instanceof Error ? e.message : e }, 'extension page read failed')
    }
  }
  return saved
}

/**
 * ZAV-285: an item that was thin at ingest (fetch failed or timed out) may read fine now. Before an approved cluster is
 * skipped for lack of text, fetch up to three thin items again server-side (robots.txt respected, no extension needed).
 * True when any text was saved.
 */
export async function refetchThinItems(
  items: { id?: string; title: string; summary?: string; contentText?: string; url: string }[],
  payload: Pick<PayloadClient, 'patchSourceItem'>,
  clusterId: string,
  deps: { fetchText?: (url: string) => Promise<string | null>; allowed?: (url: string) => Promise<boolean> } = {},
  max = 3,
): Promise<boolean> {
  const fetchText = deps.fetchText ?? ((u: string) => fetchArticleText(u))
  const allowed = deps.allowed ?? ((u: string) => isAllowedByRobots(u).catch(() => false))
  const thin = items.filter((it) => it.id && !/news\.google\.com/.test(it.url) && sourceTextChars([it]) < 300).slice(0, max)
  let saved = false
  for (const it of thin) {
    try {
      if (!(await allowed(it.url))) continue
      const text = await fetchText(it.url)
      if (!text || text.length < 300) continue
      await payload.patchSourceItem(it.id!, { contentText: text })
      saved = true
      logger.info({ clusterId, itemId: it.id, chars: text.length }, 'source text re-fetched server-side')
    } catch (e) {
      logger.warn({ clusterId, itemId: it.id, err: e instanceof Error ? e.message : e }, 'source text re-fetch failed')
    }
  }
  return saved
}

/** Characters of real reporting in the sources (summary + extracted text, not titles). */
export function sourceTextChars(items: { title: string; summary?: string; contentText?: string }[]): number {
  return items.reduce((n, it) => {
    const text = `${it.summary ?? ''} ${it.contentText ?? ''}`.replace(/\s+/g, ' ').trim()
    // Google News summaries just repeat the headline and outlet name
    return n + (text.length > it.title.length + 40 ? text.length : 0)
  }, 0)
}

export async function processWriteJob(
  data: { clusterId: string; feedback?: string[]; queuedAt?: number },
  deps: {
    router: LLMRouter
    payload: PayloadClient
    env: WorkerEnv
    redis?: Redis
    bridge?: Pick<BridgeServer, 'isOnline' | 'send'>
    /** ZAV-301: finds readable text for a headline-only cluster (publisher RSS, another outlet's report) before the write is skipped */
    recoverText?: (cluster: { id: string; headline?: string; items: ClusterItem[] }) => Promise<boolean>
  },
): Promise<WriteResult | null> {
  let cluster = await deps.payload.getCluster(data.clusterId)
  // 22 Dec 2026: 970 jobs waited for the writer, most of them for stories the publish step refuses as stale (no source from the
  // last 18 h). Same rule, asked before the calls are spent instead of after.
  const waiting = (cluster.triage ?? {}) as Record<string, unknown>
  if (!cluster.article && !waiting.isUpdateOfExisting && cluster.items.length && !freshForApproved(cluster.items, waiting)) {
    await deps.payload.patchCluster(data.clusterId, { status: 'rejected', triage: { ...waiting, codeOutcome: 'reject', deferReason: 'stale sources: went past 18 hours while waiting for the writer' } })
    logger.info({ clusterId: data.clusterId }, 'write skipped: stale sources')
    return null
  }
  // Twins (23 Dec 2026): a second job for a story that is already live, or another outlet's report of one published while this waited
  const twinCheckedAt = Date.now()
  if (!waiting.isUpdateOfExisting) {
    if (cluster.article && cluster.status === 'published') {
      logger.info({ clusterId: data.clusterId, articleId: cluster.article }, 'write skipped: this story is already published')
      return null
    }
    const approvedAt = Date.parse(String(waiting.editorApprovedAt ?? ''))
    const since = Math.min(data.queuedAt ?? twinCheckedAt, Number.isFinite(approvedAt) ? approvedAt : Infinity)
    const twin = cluster.article ? null : await publishedMeanwhile([cluster.headline ?? cluster.items[0]?.title], since, deps.payload, twinCheckedAt)
    if (twin) {
      await deps.payload.patchCluster(data.clusterId, { status: 'rejected', triage: { ...waiting, codeOutcome: 'reject', deferReason: `same story as article ${twin.id}, published while this one waited` } })
      logger.info({ clusterId: data.clusterId, articleId: twin.id, title: twin.title }, 'write skipped: the same story was published meanwhile')
      return null
    }
  }
  // Hybrid sourcing: when the sources carry only headlines (blocked outlets, Google News links),
  // the Chrome extension opens the pages in Waleed's browser and sends back the article text.
  if (sourceTextChars(cluster.items) < deps.env.MIN_SOURCE_CHARS && deps.bridge?.isOnline()) {
    if (await enrichFromExtension(cluster.items, deps.payload, deps.bridge, data.clusterId)) {
      cluster = await deps.payload.getCluster(data.clusterId)
    }
  }
  if (sourceTextChars(cluster.items) < deps.env.MIN_SOURCE_CHARS && (await refetchThinItems(cluster.items, deps.payload, data.clusterId))) {
    cluster = await deps.payload.getCluster(data.clusterId)
  }
  // An editorial or column is not a news report (ZAV-155); the text read just now may reveal one
  const opinion = opinionCue(cluster.items)
  if (opinion) {
    await deps.payload.patchCluster(data.clusterId, { status: 'rejected', triage: { ...((cluster.triage ?? {}) as Record<string, unknown>), codeOutcome: 'reject', deferReason: opinion } })
    logger.info({ clusterId: data.clusterId, reason: opinion }, 'write skipped: the source is opinion')
    return null
  }
  // ZAV-301: before giving up on a headline-only cluster, read the outlet's own feed or attach another outlet's report
  if (sourceTextChars(cluster.items) < deps.env.MIN_SOURCE_CHARS && deps.recoverText) {
    try {
      if (await deps.recoverText({ id: data.clusterId, headline: cluster.headline, items: cluster.items })) cluster = await deps.payload.getCluster(data.clusterId)
    } catch (e) {
      logger.warn({ clusterId: data.clusterId, err: e instanceof Error ? e.message : e }, 'readable-text recovery failed')
    }
    const late = opinionCue(cluster.items)
    if (late) {
      await deps.payload.patchCluster(data.clusterId, { status: 'rejected', triage: { ...((cluster.triage ?? {}) as Record<string, unknown>), codeOutcome: 'reject', deferReason: late } })
      logger.info({ clusterId: data.clusterId, reason: late }, 'write skipped: the recovered source is opinion')
      return null
    }
  }
  // Headline-only items (Google News links, blocked outlets) give the writer nothing to report.
  // Without real source text it writes "about the headline" instead of the news: skip until an
  // outlet with readable text joins the cluster (a new item re-triggers triage).
  const sourceChars = sourceTextChars(cluster.items)
  if (sourceChars < deps.env.MIN_SOURCE_CHARS) {
    await deps.payload.patchCluster(data.clusterId, { status: 'triaged' })
    logger.info({ clusterId: data.clusterId, sourceChars }, 'write skipped: not enough source text yet')
    return null
  }
  const seo = await researchSeo(cluster, deps)
  if (seo) logger.info({ clusterId: data.clusterId, keyword: seo.plan.primaryKeyword, trends: seo.matchedTrends }, 'SEO plan ready')
  const urgent = isTrendMarked(cluster.items) || Boolean((cluster.triage as { trendGap?: boolean } | undefined)?.trendGap)
  const urlLog = new Set<string>()
  for (const it of cluster.items) urlLog.add(it.url)

  const globalBrief = globalTopicBrief((cluster.triage as { globalTopic?: unknown } | undefined)?.globalTopic)
  const sourcesBlock = wrapSources(cluster.items)
  const feedbackBlock = data.feedback?.length
    ? `\n\nA previous draft failed editorial QA. Fix every issue below:\n${data.feedback.map((f) => `- ${f}`).join('\n')}`
    : ''
  let en: WriterOutput & { title: string; model: string }
  let ur: (WriterOutput & { title: string; model: string }) | undefined

  const keywords = seo ? [seo.plan.primaryKeyword, ...seo.plan.secondaryKeywords] : [cluster.headline ?? cluster.items[0]?.title ?? '']
  const linksEn = await internalLinksBlock(deps.payload, keywords.filter(Boolean), 'en', urlLog)

  try {
    en = await runLocaleWrite('write_en', {
      ...deps,
      system: writeEnSystemPrompt(),
      userContent: `Write the English article for this cluster.\n\n${globalBrief ? `${globalBrief}\n\n` : ''}${seo ? `${seoBrief(seo.plan, 'en')}\n\n` : ''}${sourcesBlock}${linksEn}${feedbackBlock}`,
      urlLog,
      locale: 'en',
      urgent,
    })
  } catch (e) {
    if (isQuotaExhausted(e)) throw e
    logger.warn({ err: e instanceof Error ? e.message : e }, 'write_en failed')
    return null
  }

  if (deps.env.WRITE_URDU) try {
    const linksUr = await internalLinksBlock(deps.payload, keywords.filter(Boolean), 'ur', urlLog)
    ur = await runLocaleWrite('write_ur', {
      ...deps,
      system: writeUrSystemPrompt({ title: en.title, dek: en.dek }),
      userContent: `Write the Urdu article using sources and the English reference.\n\n${seo ? `${seoBrief(seo.plan, 'ur')}\n\n` : ''}${sourcesBlock}${linksUr}${feedbackBlock}`,
      urlLog,
      locale: 'ur',
      urgent,
    })
  } catch (e) {
    if (isQuotaExhausted(e)) throw e
    logger.warn({ err: e instanceof Error ? e.message : e }, 'write_ur failed')
    return null
  }

  // ZAV-200: a FAQ question about a person, place or number that no source mentions is dropped
  const sourceText = cluster.items.map((it) => `${it.title} ${it.summary ?? ''} ${it.contentText ?? ''}`).join('\n')
  for (const part of [en, ur]) {
    if (!part?.faqs?.length) continue
    const { kept, dropped } = dropUnsupportedFaqs(part.faqs, sourceText)
    if (dropped.length) {
      part.faqs = kept
      logger.info({ clusterId: data.clusterId, dropped: dropped.map((f) => f.q) }, 'FAQ questions not supported by the sources dropped')
    }
  }

  // ZAV-228: strip pasted search phrases ("X news", "news today", "live match") from headline, dek, slug and lede
  if (scrubWriterCopy(en)) logger.info({ clusterId: data.clusterId, title: en.title }, 'SEO stuffing scrubbed from the English copy')

  logger.info({ clusterId: data.clusterId, en: en.model, ur: ur?.model, title: en.title }, 'article written')
  return {
    en,
    ur,
    allowedUrls: [...urlLog],
    promptVersions: { en: WRITE_EN_PROMPT_VERSION, ur: WRITE_UR_PROMPT_VERSION },
    seo: seo?.plan,
    models: { en: en.model, ur: ur?.model },
    twinCheckedAt,
  }
}
