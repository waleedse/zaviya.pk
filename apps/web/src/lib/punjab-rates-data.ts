import { unstable_cache } from 'next/cache'
import { parsePunjabRates, PUNJAB_SOURCE_URL, type PunjabRates } from './punjab-rates'
import snapshot from './punjab-rates.snapshot.json'

async function load(): Promise<PunjabRates> {
  const res = await fetch(PUNJAB_SOURCE_URL, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; ZaviyaBot/1.0; +https://zaviya.pk)' }, signal: AbortSignal.timeout(8000), cache: 'no-store' })
  const rates = res.ok ? parsePunjabRates(await res.text()) : null
  // thrown, not returned: the cache then keeps the last good table
  if (!rates) throw new Error(`Punjab rates not readable (${res.status})`)
  return rates
}

const cached = unstable_cache(load, ['punjab-rates-1'], { revalidate: 3 * 3600 })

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
