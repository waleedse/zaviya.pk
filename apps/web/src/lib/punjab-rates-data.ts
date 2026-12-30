import { unstable_cache } from 'next/cache'
import { getPayloadClient } from './payload'
import { parsePunjabRates, PUNJAB_DAY_LIST, PUNJAB_SOURCE_URL, type PunjabRates, type PunjabRow } from './punjab-rates'
import snapshot from './punjab-rates.snapshot.json'
import { OFFICIAL_RATES_TAG } from './revalidate'

/** Reads the department's table now, past every cache; throws when it cannot be read */
export async function fetchPunjabRates(): Promise<PunjabRates> {
  const res = await fetch(PUNJAB_SOURCE_URL, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; ZaviyaBot/1.0; +https://zaviya.pk)' }, signal: AbortSignal.timeout(8000), cache: 'no-store' })
  const rates = res.ok ? parsePunjabRates(await res.text()) : null
  // thrown, not returned: the cache then keeps the last good table
  if (!rates) throw new Error(`Punjab rates not readable (${res.status})`)
  return rates
}

const cached = unstable_cache(fetchPunjabRates, ['punjab-rates-1'], { revalidate: 3 * 3600 })

export const savedPunjabRates = snapshot as PunjabRates

/** Today's table, or the one saved with the code when the department's site is down */
export async function getPunjabRates(): Promise<PunjabRates> {
  const saved = savedPunjabRates
  try {
    const live = await cached()
    return live.date >= saved.date ? live : saved
  } catch {
    return saved
  }
}

const readDays = async (limit: number): Promise<PunjabRates[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'official-rates', where: { list: { equals: PUNJAB_DAY_LIST } }, sort: '-listDate', limit, depth: 0, pagination: false, overrideAccess: true })
  return docs.map((d) => ({ date: String(d.listDate).slice(0, 10), rows: (d.items ?? []) as unknown as PunjabRow[] }))
}

const days = unstable_cache(() => readDays(14), ['punjab-days-1'], { revalidate: 1800, tags: [OFFICIAL_RATES_TAG] })

/** Every saved table for the open data file. Not cached here (it outgrows the data cache); the file itself is cached at the edge. */
export async function getPunjabRecord(): Promise<PunjabRates[]> {
  return [await getPunjabRates(), ...(await readDays(1000)), savedPunjabRates]
}

/** Today's table and the saved ones before it, newest first. Never throws: without the saved days the pages show today alone. */
export async function getPunjabDays(): Promise<PunjabRates[]> {
  const live = await getPunjabRates()
  const saved = await days().catch(() => [])
  return [live, ...saved, savedPunjabRates]
}
