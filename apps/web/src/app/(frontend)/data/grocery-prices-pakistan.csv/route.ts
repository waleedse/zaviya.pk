import { GROCERY_LIST_PATH, groceryCsv } from '@/lib/appliances/grocery-guide'
import { getAppliances } from '@/lib/appliances/queries'
import { absoluteUrl } from '@/lib/seo'

// the prices come from the database, which is not reachable at build time
export const dynamic = 'force-dynamic'

/** Open data: this week's PBS grocery prices, one line per item and city. Free to reuse with a link to the page. */
export async function GET() {
  return new Response(groceryCsv(await getAppliances()), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="grocery-prices-pakistan.csv"',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=600',
      'Access-Control-Allow-Origin': '*',
      Link: `<${absoluteUrl(GROCERY_LIST_PATH)}>; rel="canonical"`,
    },
  })
}
