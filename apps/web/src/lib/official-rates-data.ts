import { unstable_cache } from 'next/cache'
import { getPayloadClient } from './payload'
import { OFFICIAL_RATES_TAG } from './revalidate'
import { newestLists, type OfficialList, type OfficialRateItem, type OfficialRateList } from './official-rates'

async function load(): Promise<OfficialRateList[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'official-rates', sort: '-listDate', limit: 60, depth: 0, pagination: false, overrideAccess: true })
  return res.docs.map((d) => ({
    city: d.city,
    list: d.list as OfficialList,
    // stored as noon UTC of the printed day, so the date part is the printed day
    listDate: String(d.listDate).slice(0, 10),
    issuer: d.issuer,
    sourceUrl: d.sourceUrl,
    items: (d.items ?? []) as unknown as OfficialRateItem[],
  }))
}

const cached = unstable_cache(load, ['official-rates'], { revalidate: 300, tags: [OFFICIAL_RATES_TAG] })

const pktDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' })

/** Never throws: without the table (or a list) the city page shows the PBS survey as before. */
export async function getOfficialRates(city: string): Promise<OfficialRateList[]> {
  try {
    return newestLists(await cached(), city, pktDay())
  } catch {
    return []
  }
}
