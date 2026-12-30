import { PUNJAB_LIST_PATH, punjabCsv } from '@/lib/punjab-rates'
import { getPunjabRecord } from '@/lib/punjab-rates-data'
import { absoluteUrl } from '@/lib/seo'

// the saved days come from the database, which is not reachable at build time
export const dynamic = 'force-dynamic'

/** Open data: the notified rates of every Punjab district for every day we saved. Free to reuse with a link to the page. */
export async function GET() {
  return new Response(punjabCsv(await getPunjabRecord()), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="punjab-district-prices.csv"',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=600',
      'Access-Control-Allow-Origin': '*',
      Link: `<${absoluteUrl(PUNJAB_LIST_PATH)}>; rel="canonical"`,
    },
  })
}
