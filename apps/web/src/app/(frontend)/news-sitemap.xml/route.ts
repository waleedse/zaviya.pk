/**
 * SEO reset (12 Dec 2026): the news sitemap is gone. About 98% of our news posts are AI rewrites that add nothing over the
 * outlets they cite, and most are noindex now. 410 Gone tells Google (and Search Console) to drop the file for good.
 * Plan: ~/.zaviya-agents/shared/SEO-RESET-PLAN-2026-12-12.md
 */
export function GET() {
  return new Response('Gone', {
    status: 410,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}

export const HEAD = GET
