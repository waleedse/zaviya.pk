import type { CollectionBeforeValidateHook, CollectionBeforeChangeHook, CollectionAfterChangeHook, FieldHook } from 'payload'
import { computeReadingTimeMinutes } from './readingTime'
import { revalidateArticleHook } from './revalidate'
import { pingIndexNowOnFirstPublish } from './indexNow'
import { savedSlug } from '../lib/publish-guard'

export const articleSlugUnique: CollectionBeforeValidateHook = async ({ data, req, originalDoc }) => {
  const id = originalDoc?.id
  if (!data?.slug) return data
  const locales = ['en', 'ur'] as const
  for (const locale of locales) {
    const slugVal = typeof data.slug === 'object' ? data.slug[locale] : data.slug
    if (!slugVal || typeof slugVal !== 'string') continue
    // ZAV-158: an article that already holds this slug may be edited (status, headline, text). Only a slug change
    // can collide; otherwise a duplicate pair (1476/1477) could never be unpublished, every PATCH returned 500.
    if (id) {
      let held = savedSlug(originalDoc, locale, req.locale ?? undefined)
      if (held === undefined) {
        const saved = await req.payload
          .findByID({ collection: 'articles', id, locale, depth: 0, overrideAccess: true })
          .catch(() => undefined)
        held = saved && typeof saved.slug === 'string' ? saved.slug : undefined
      }
      if (held === slugVal) continue
    }
    const existing = await req.payload.find({
      collection: 'articles',
      locale,
      where: {
        slug: { equals: slugVal },
        ...(id ? { id: { not_equals: id } } : {}),
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs.length > 0) {
      throw new Error(`Slug "${slugVal}" already exists for locale ${locale}`)
    }
  }
  return data
}

export const articleReadingTime: CollectionBeforeValidateHook = async ({ data }) => {
  if (!data) return data
  const body = data.body
  if (body && typeof body === 'object') {
    const rt: Record<string, number> = {}
    for (const locale of ['en', 'ur'] as const) {
      const localizedBody = (body as Record<string, unknown>)[locale] ?? body
      rt[locale] = computeReadingTimeMinutes(localizedBody)
    }
    data.readingTime = rt.en ?? rt.ur ?? computeReadingTimeMinutes(body)
  }
  return data
}

export const articleAuditLog: CollectionAfterChangeHook = async ({ doc, operation, req, previousDoc }) => {
  const actor = req.user
    ? `user:${req.user.id}`
    : req.headers.get('x-zaviya-actor') ?? 'system'
  let action: string = operation
  if (operation === 'update' && doc._status === 'published' && previousDoc?._status !== 'published') {
    action = 'publish'
  }
  await req.payload.create({
    collection: 'audit-log',
    data: {
      entity: 'articles',
      entityId: String(doc.id),
      action,
      actor,
      at: new Date().toISOString(),
      payload: { workflow: doc.workflow, _status: doc._status },
    },
    overrideAccess: true,
    req,
  })
  return doc
}

/**
 * Records when a story is switched to LIVE (ZAV-297). The 4 h live expiry counts from this moment, so an editor who
 * sets isLive on an older developing story is not undone by the next sweep.
 */
export const logLiveSet: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  if (!doc.isLive || previousDoc?.isLive) return doc
  await req.payload
    .create({
      collection: 'audit-log',
      data: {
        entity: 'articles',
        entityId: String(doc.id),
        action: 'live-set',
        actor: req.user ? `user:${req.user.id}` : 'system',
        at: new Date().toISOString(),
      },
      req,
      overrideAccess: true,
    })
    .catch((err) => req.payload.logger.warn({ err }, 'live-set audit log write failed'))
  return doc
}

/** Bulk jobs (scripts/seo-prune.ts) pass `context: { skipSideEffects: true }`: no audit row, revalidation or IndexNow ping per story. */
const unlessBulk =
  (hook: CollectionAfterChangeHook): CollectionAfterChangeHook =>
  (args) =>
    args.context?.skipSideEffects ? args.doc : hook(args)

export const articleAfterChangeHooks: CollectionAfterChangeHook[] = [
  articleAuditLog,
  logLiveSet,
  revalidateArticleHook,
  pingIndexNowOnFirstPublish,
].map(unlessBulk)

/**
 * A published article never loses its hero image by accident. On 13 Oct the editor agent's edits
 * (headline fixes, "write back" after a gate publish) sent heroImage empty and most live stories went
 * out imageless. An empty value keeps the current image and an object becomes its id. An editor can
 * replace the image but never remove it.
 */
export const keepHeroImage: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (!data || !originalDoc || !('heroImage' in data)) return data
  const incoming = data.heroImage as unknown
  if (incoming && typeof incoming === 'object') {
    const id = (incoming as { id?: number | string }).id
    if (id !== undefined) data.heroImage = id
    return data
  }
  const current = originalDoc.heroImage as unknown
  const currentId = current && typeof current === 'object' ? (current as { id?: number | string }).id : current
  if (!incoming && currentId) data.heroImage = currentId
  return data
}

/** A published article always has a publish date: without one it sorts above every newer story (NULLs come first in a descending sort). */
export const ensurePublishedAt: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (!data || data._status !== 'published') return data
  if (!data.publishedAt && !originalDoc?.publishedAt) data.publishedAt = new Date().toISOString()
  return data
}

const KEEP_TEXT_FIELDS = ['dek', 'keyPoints', 'body', 'whatItMeans', 'faqs'] as const

const hasContent = (v: unknown): boolean => {
  if (v === null || v === undefined || v === '') return false
  if (Array.isArray(v)) return v.length > 0
  // A Lexical document with no blocks is an empty body (ZAV-278: a blank-markdown write wiped article 2824).
  const root = (v as { root?: { children?: unknown } }).root
  if (root && Array.isArray(root.children)) return root.children.length > 0
  return true
}

/**
 * A partial edit (title, slug, priority) never blanks the article text (ZAV-80). On 15 Oct a PATCH
 * without ?locale=en left dek, body and whatItMeans null on articles 868, 817 and 862. When an update
 * leaves one of these fields missing or empty and the saved article has it, the saved value is kept.
 */
export const keepArticleText: CollectionBeforeChangeHook = ({ data, originalDoc, operation }) => {
  if (!data || !originalDoc || operation !== 'update') return data
  for (const f of KEEP_TEXT_FIELDS) {
    if (!hasContent(data[f]) && hasContent(originalDoc[f])) data[f] = originalDoc[f]
  }
  return data
}

/**
 * Second guard behind keepArticleText. Title edits on published stories still lost the text now and then (125 times since
 * 15 Oct 2026; 38 live stories stood empty on 22 Dec): the hook was given an originalDoc without the text, so there was
 * nothing to keep. When an update would save a story with no body, the newest saved version that has one is used, together
 * with the other text fields that are missing. A story that never had a text (an Urdu page not written yet) stays as it is.
 */
export const restoreLostText: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (!data || operation !== 'update' || hasContent(data.body)) return data
  const id = (originalDoc as { id?: number | string } | undefined)?.id
  if (id === undefined) return data
  const found = await req.payload
    .findVersions({
      collection: 'articles',
      where: { parent: { equals: id } },
      sort: '-updatedAt',
      limit: 30,
      depth: 0,
      locale: req.locale ?? 'en',
      fallbackLocale: false,
      overrideAccess: true,
      req,
    })
    .catch(() => undefined)
  const saved = found?.docs.map((d) => d.version as unknown as Record<string, unknown>).find((v) => hasContent(v.body))
  if (!saved) return data
  const back = KEEP_TEXT_FIELDS.filter((f) => !hasContent(data[f]) && hasContent(saved[f]))
  for (const f of back) data[f] = saved[f]
  req.payload.logger.warn({ articleId: id, fields: back, query: req.query, changed: Object.keys(data) }, 'article update without its text: restored from the last version that had it')
  return data
}

/**
 * seo.noindex changes only when an update says so (explicit true or false). A PATCH that edits other seo fields
 * (metaDescription, keywords) used to reset it: on 15 Dec 2026 the editor's 30-minute edits flipped article 5825
 * from noindex to indexable because the checkbox fell back to its default (false). Runs as a field beforeValidate
 * hook, where an omitted value is still undefined; the saved flag comes from the document, else from the latest saved version.
 */
export const keepSeoNoindex: FieldHook = async ({ operation, originalDoc, siblingData, req }) => {
  if (operation !== 'update') return undefined
  if (typeof siblingData?.noindex === 'boolean') return undefined
  const fromDoc = (originalDoc as { seo?: { noindex?: unknown } } | undefined)?.seo?.noindex
  if (typeof fromDoc === 'boolean') return fromDoc
  const id = (originalDoc as { id?: number | string } | undefined)?.id
  if (id === undefined) return undefined
  const saved = await req.payload
    .findByID({ collection: 'articles', id, draft: true, depth: 0, overrideAccess: true })
    .catch(() => undefined)
  const v = (saved as { seo?: { noindex?: unknown } } | undefined)?.seo?.noindex
  return typeof v === 'boolean' ? v : undefined
}
