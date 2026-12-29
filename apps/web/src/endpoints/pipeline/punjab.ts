import type { Endpoint } from 'payload'
import { PUNJAB_DAY_LIST, PUNJAB_ISSUER, PUNJAB_SOURCE_URL } from '../../lib/punjab-rates'
import { fetchPunjabRates } from '../../lib/punjab-rates-data'
import { json, requireBotOrAdmin } from './helpers'

/** Keeps the day's Punjab table (worker job `punjab-rates`, every 3 hours). One row per printed day, written only when it changed. */
export const punjabEndpoints: Endpoint[] = [
  {
    path: '/pipeline/punjab-rates/save',
    method: 'post',
    handler: async (req) => {
      const denied = requireBotOrAdmin(req)
      if (denied) return denied
      const rates = await fetchPunjabRates().catch((e: unknown) => e as Error)
      // the site is down now and then; the next round reads it again
      if (rates instanceof Error) return json({ ok: true, saved: false, reason: rates.message.slice(0, 200) })
      const label = `punjab-${PUNJAB_DAY_LIST}-${rates.date}`
      const { docs } = await req.payload.find({ collection: 'official-rates', where: { label: { equals: label } }, limit: 1, depth: 0, overrideAccess: true })
      const old = docs[0]
      const same = old && JSON.stringify(sortRows(old.items)) === JSON.stringify(sortRows(rates.rows))
      if (same) return json({ ok: true, saved: false, date: rates.date, reason: 'unchanged' })
      const items = rates.rows as unknown as Record<string, unknown>[]
      if (old) await req.payload.update({ collection: 'official-rates', id: old.id, data: { items }, overrideAccess: true })
      else await req.payload.create({ collection: 'official-rates', data: { city: 'punjab', list: PUNJAB_DAY_LIST, listDate: `${rates.date}T12:00:00.000Z`, issuer: PUNJAB_ISSUER, sourceUrl: PUNJAB_SOURCE_URL, items }, overrideAccess: true })
      return json({ ok: true, saved: true, date: rates.date, districts: rates.rows.length })
    },
  },
]

/** The database keeps JSON keys in its own order, so both sides are put in one order before they are compared */
function sortRows(rows: unknown): unknown {
  if (Array.isArray(rows)) return rows.map(sortRows)
  if (rows && typeof rows === 'object') return Object.fromEntries(Object.entries(rows).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sortRows(v)]))
  return rows
}
