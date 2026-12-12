import { loadRemovedEntries } from '@/lib/removed-sitemap'
import { chunkRemoved, removedSitemapXml } from '@/lib/seo-prune'

/** /removed-sitemap/<n>.xml: part n (1-based) of the temporary removal sitemap, see /removed-sitemap.xml. */
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, ctx: { params: Promise<{ part: string }> }) {
  const m = /^(\d{1,3})\.xml$/.exec((await ctx.params).part)
  const parts = chunkRemoved(await loadRemovedEntries())
  const part = m ? parts[Number(m[1]) - 1] : undefined
  if (!part) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  return new Response(removedSitemapXml(part), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } })
}
