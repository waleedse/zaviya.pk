import { getPayloadClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'

/**
 * Slugs of stories marked `seo.gone`, per locale. Read by src/proxy.ts (cached there for 10 minutes) to answer 410.
 * Public on purpose: these URLs are already gone, the list holds nothing else.
 */
export async function GET() {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'articles',
    where: { 'seo.gone': { equals: true } },
    locale: 'all',
    select: { slug: true },
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const en: string[] = []
  const ur: string[] = []
  for (const a of res.docs) {
    const s = a.slug as Record<string, string> | string | undefined
    if (typeof s === 'string') en.push(s)
    else if (s) {
      if (s.en) en.push(s.en)
      if (s.ur) ur.push(s.ur)
    }
  }
  return Response.json({ en, ur }, { headers: { 'cache-control': 'private, max-age=0, no-store' } })
}
