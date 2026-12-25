import { LPG_PATH, lpgCsv } from '@/lib/lpg-price'
import { absoluteUrl } from '@/lib/seo'

/** Open data: OGRA's monthly maximum LPG price, free to reuse with a link to the page. */
export function GET() {
  return new Response(lpgCsv(), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="lpg-price-history-pakistan.csv"',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=600',
      'Access-Control-Allow-Origin': '*',
      Link: `<${absoluteUrl(LPG_PATH)}>; rel="canonical"`,
    },
  })
}
