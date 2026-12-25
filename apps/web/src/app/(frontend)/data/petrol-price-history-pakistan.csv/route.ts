import { fuelCsv } from '@/lib/petrol-history'
import { getFuelChanges } from '@/lib/rate-history-data'
import { absoluteUrl } from '@/lib/seo'

/** Open data: every petrol and diesel price change since 2016, free to reuse with a link to the history page. */
export const dynamic = 'force-dynamic'

export async function GET() {
  return new Response(fuelCsv(await getFuelChanges()), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="petrol-price-history-pakistan.csv"',
      'Cache-Control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=600',
      'Access-Control-Allow-Origin': '*',
      Link: `<${absoluteUrl('/petrol-price-today-pakistan/history')}>; rel="canonical"`,
    },
  })
}
