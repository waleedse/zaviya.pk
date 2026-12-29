import { unstable_cache } from 'next/cache'
import type { Where } from 'payload'
import { getPayloadClient } from './payload'
import { OFFICIAL_RATES_TAG } from './revalidate'
import { PUNJAB_DAY_LIST } from './punjab-rates'
import { newestLists, STANDING_LISTS, type OfficialList, type OfficialRateItem, type OfficialRateList } from './official-rates'

async function load(): Promise<OfficialRateList[]> {
  const payload = await getPayloadClient()
  const find = (where: Where, limit: number) => payload.find({ collection: 'official-rates', where, sort: '-listDate', limit, depth: 0, pagination: false, overrideAccess: true })
  // apart, so the daily lists cannot push a list of last October (still in force) out of the newest 60
  const [daily, standing] = await Promise.all([find({ list: { not_in: [...STANDING_LISTS, PUNJAB_DAY_LIST] } }, 60), find({ list: { in: [...STANDING_LISTS] } }, 60)])
  return [...daily.docs, ...standing.docs].map((d) => ({
    city: d.city,
    list: d.list as OfficialList,
    // stored as noon UTC of the printed day, so the date part is the printed day
    listDate: String(d.listDate).slice(0, 10),
    issuer: d.issuer,
    sourceUrl: d.sourceUrl,
    items: (d.items ?? []) as unknown as OfficialRateItem[],
  }))
}

const cached = unstable_cache(load, ['official-rates-2'], { revalidate: 300, tags: [OFFICIAL_RATES_TAG] })

const pktDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' })

/** Never throws: without the table (or a list) the city page shows the PBS survey as before. */
export async function getOfficialRates(city: string): Promise<OfficialRateList[]> {
  try {
    return newestLists(await cached(), city, pktDay())
  } catch {
    return []
  }
}
