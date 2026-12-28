import { CONSTRUCTION_PATH, constructionCsv } from '@/lib/materials'
import { getMaterials } from '@/lib/materials-data'
import { absoluteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

/** Open data: the monthly PBS construction prices, one line per city. Free to reuse with a link to the page. */
export async function GET() {
  return new Response(constructionCsv(await getMaterials()), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="construction-material-prices-pakistan.csv"',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=600',
      'Access-Control-Allow-Origin': '*',
      Link: `<${absoluteUrl(CONSTRUCTION_PATH)}>; rel="canonical"`,
    },
  })
}
