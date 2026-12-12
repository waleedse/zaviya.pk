/**
 * SEO reset 3 (13 Dec 2026): the product sitemap is gone. Product, compare and price-item pages are noindex now and the
 * ranked set lives in /sitemap.xml. 410 Gone tells Google (and Search Console) to drop the file for good.
 * Plan: ~/.zaviya-agents/shared/SEO-RESET-PLAN-2026-12-12.md
 */
export function GET() {
  return new Response('Gone', {
    status: 410,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}

export const HEAD = GET
