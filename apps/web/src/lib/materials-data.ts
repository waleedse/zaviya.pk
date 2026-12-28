import { unstable_cache } from 'next/cache'
import { MATERIALS_SOURCE_URL, materialFiles, parseMonthly, parseWeekly, type Materials } from './materials'
import snapshot from './materials.snapshot.json'
import { readXlsx } from './xlsx'

const get = async (url: string) => {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; ZaviyaBot/1.0; +https://zaviya.pk)' }, signal: AbortSignal.timeout(10_000), cache: 'no-store' })
  if (!res.ok) throw new Error(`PBS answered ${res.status}`)
  return res
}
const sheets = async (url: string) => readXlsx(Buffer.from(await (await get(url)).arrayBuffer()))

async function load(): Promise<Materials> {
  const files = materialFiles(await (await get(MATERIALS_SOURCE_URL)).text())
  if (!files.weekly || !files.monthly) throw new Error('PBS price files not found')
  const [w, m] = await Promise.all([sheets(files.weekly), sheets(files.monthly)])
  const weekly = w.map(parseWeekly).find((x) => x)
  const monthly = m.map(parseMonthly).find((x) => x)
  // thrown, not returned: the cache then keeps the last good tables
  if (!weekly || !monthly) throw new Error('PBS price files not readable')
  return { weekly, monthly }
}

const cached = unstable_cache(load, ['pbs-materials-1'], { revalidate: 6 * 3600 })

/** The newest PBS tables, or the ones saved with the code when the site is down */
export async function getMaterials(): Promise<Materials> {
  const saved = snapshot as Materials
  try {
    const live = await cached()
    return { weekly: live.weekly.date >= saved.weekly.date ? live.weekly : saved.weekly, monthly: live.monthly.month >= saved.monthly.month ? live.monthly : saved.monthly }
  } catch {
    return saved
  }
}
