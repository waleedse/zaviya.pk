import { QAResultSchema } from '@zaviya/shared'
import { zodToJsonSchema } from '@zaviya/llm'
import type { LLMRouter } from '@zaviya/llm'
import type { Queue } from 'bullmq'
import type { WriteResult } from './write.js'
import {
  checkBannedAndClickbait,
  checkLength,
  checkOriginality,
  checkUrduLocale,
} from './qa-checks.js'
import { checkKeywordUsage } from './seo.js'
import { checkSeoStuffing } from './seo-scrub.js'
import { qaSystemPrompt, QA_PROMPT_VERSION } from '../prompts/qa.js'
import { logger } from '../logger.js'
import { chatJson, EmptyModelReplyError } from './json-tolerant.js'
import type { PayloadClient } from '../payload-client.js'
import type { Priority } from '@zaviya/shared'

export interface QaJobResult {
  pass: boolean
  issues: string[]
  qaScore: number
  /** The model step of QA did not run (empty or bad reply after one retry, or the call failed); the rule checks still ran. */
  llmSkipped?: 'empty_reply' | 'bad_json' | 'error'
}

export async function runQaChecks(
  write: WriteResult,
  sources: string[],
  priority: Priority,
  router: LLMRouter,
): Promise<QaJobResult> {
  const issues: string[] = []

  issues.push(...checkOriginality(write.en.bodyMarkdown, sources))
  issues.push(...checkLength(write.en.bodyMarkdown, priority))
  issues.push(...checkBannedAndClickbait(write.en.title, write.en.bodyMarkdown))
  issues.push(...checkSeoStuffing(write.en.title, write.en.dek, write.en.bodyMarkdown))
  if (write.ur) issues.push(...checkUrduLocale(write.ur.bodyMarkdown))

  let llmPass = true
  let llmSkipped: QaJobResult['llmSkipped']
  try {
    const format = zodToJsonSchema(QAResultSchema, { target: 'openApi3' }) as Record<string, unknown>
    const raw = await chatJson(
      () =>
        router.chat('qa', {
          messages: [
            { role: 'system', content: qaSystemPrompt() },
            {
              role: 'user',
              // English article vs the full sources: truncated sources made true facts look "unsupported".
              content: `Sources:\n${sources.map((x) => x.slice(0, 6000)).slice(0, 6).join('\n---\n')}\n\nARTICLE:\n${write.en.bodyMarkdown}`,
            },
          ],
          format,
          maxTokens: 800,
        }),
      'qa',
      (info) => logger.warn({ ...info, qaLlmRetry: true }, 'QA LLM reply unusable, retrying once'),
    )
    const qa = QAResultSchema.parse(raw)
    // Only invented facts block publishing; a small model's style opinions are logged, not enforced.
    llmPass = qa.unsupportedClaims.length === 0
    if (qa.unsupportedClaims.length) {
      issues.push(...qa.unsupportedClaims.map((c) => `Unsupported: ${c}`))
    }
    if (qa.styleIssues.length) logger.info({ styleIssues: qa.styleIssues.slice(0, 3) }, 'QA style notes (non-blocking)')
  } catch (e) {
    llmSkipped = e instanceof EmptyModelReplyError ? 'empty_reply' : /not valid JSON/.test(String(e instanceof Error ? e.message : e)) ? 'bad_json' : 'error'
    // qaLlmSkipped + reason: grep/count these to see how often the model step of QA did not run (ZAV-280)
    logger.warn({ err: e instanceof Error ? e.message : e, qaLlmSkipped: true, reason: llmSkipped }, 'QA LLM skipped')
  }

  // Missing keywords are only reported; stuffing and broken capitalisation must be fixed before publishing.
  const seoIssues = write.seo ? checkKeywordUsage(write.seo, write.en) : []
  const blocking = seoIssues.filter((i) => /stuffing|capitalised/.test(i))
  const pass = issues.length === 0 && blocking.length === 0 && llmPass
  issues.push(...seoIssues)
  const qaScore = Math.max(0, 1 - issues.length * 0.1)
  void QA_PROMPT_VERSION
  return { pass, issues, qaScore, ...(llmSkipped ? { llmSkipped } : {}) }
}

export async function processQaJob(
  data: { clusterId: string; write: WriteResult; priority: Priority; attempt?: number },
  deps: {
    router: LLMRouter
    payload: PayloadClient
    writeQueue: Queue
    mediaQueue: Queue
    autoApprove?: 'off' | 'safe' | 'all'
    notifyReview?: (args: { clusterId: string; reviewId: string; summary: string }) => Promise<void>
  },
): Promise<void> {
  const cluster = await deps.payload.getCluster(data.clusterId)
  const sources = cluster.items.map((i) => i.contentText ?? i.summary ?? i.title)
  const result = await runQaChecks(data.write, sources, data.priority, deps.router)
  const attempt = data.attempt ?? 0

  if (!result.pass) {
    if (attempt < 2) {
      await deps.writeQueue.add(
        'write-retry',
        { clusterId: data.clusterId, attempt: attempt + 1, feedback: result.issues, priority: data.priority },
        // A draft that needs one more pass is closer to a published story than one not started yet
        { priority: 1 },
      )
      return
    }
    if (deps.autoApprove && deps.autoApprove !== 'off') {
      // Publish if only style/SEO/length issues remain; unsupported facts go to the review queue below.
      const factual = result.issues.filter((i) => /^Unsupported|originality|overlap|copied/i.test(i))
      if (!factual.length) {
        await deps.mediaQueue.add('media', { clusterId: data.clusterId, write: data.write, qaScore: result.qaScore, priority: data.priority }, { priority: 5 })
        return
      }
      // Facts did not check out three times: a person decides (editor agent or Waleed), it is not binned.
      logger.warn({ clusterId: data.clusterId, issues: factual.slice(0, 3) }, 'QA flagged unsupported claims: sent to review')
    }
    const review = await deps.payload.postReview({
      clusterId: data.clusterId,
      reason: `QA failed: ${result.issues.slice(0, 3).join('; ')}`,
      flags: ['unverified'],
    })
    await deps.notifyReview?.({
      clusterId: data.clusterId,
      reviewId: review.id,
      summary: result.issues.join('\n'),
    })
    await deps.payload.patchCluster(data.clusterId, { status: 'in_review' })
    return
  }

  await deps.mediaQueue.add(
    'media',
    { clusterId: data.clusterId, write: data.write, qaScore: result.qaScore, priority: data.priority },
    { priority: data.priority === 'breaking' ? 1 : 5 },
  )
}
