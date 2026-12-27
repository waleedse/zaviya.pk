import Link from 'next/link'
import { formatPkr } from '@zaviya/shared'
import { GROCERY_LIST_PATH, groceryGuide } from '@/lib/appliances/grocery-guide'
import type { ApplianceView } from '@/lib/appliances/logic'
import { searchName } from '@/lib/appliances/searchNames'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' })
const weight = (kg: number) => (kg === 0.5 ? 'Half kg' : kg === 40 ? '40 kg (1 maund)' : `${kg} kg`)

/** The answers people want next to a grocery price: other weights, the gap between cities, and a year ago */
export function GroceryGuide({ a }: { a: ApplianceView }) {
  const g = groceryGuide(a)
  if (!g) return null
  const name = searchName(a)
  const thing = name.replace(/ (Price|Rate)$/, '')
  const rs = (n: number) => formatPkr(Math.round(n))
  return (
    <section aria-labelledby="by-weight" data-testid="grocery-guide">
      <h2 id="by-weight" className="font-display text-xl font-bold">
        {thing} price for {g.rows.map((r) => (r.kg === 0.5 ? 'half' : r.kg)).join(', ')} kg
      </h2>
      <p className="mt-2">
        {thing} costs {rs(a.pricePkr!)} for {a.unit ?? '1 kg'} on average{g.day ? ` in the survey of ${day(g.day)}` : ''}. {g.cheapest.city} is cheapest at {rs(g.cheapest.avg)} and {g.costliest.city} is dearest at {rs(g.costliest.avg)}, {g.gapPct}% more for the same weight.
      </p>
      {g.yearAgo ? (
        <p className="mt-2" data-testid="year-ago">
          A year ago it was {rs(g.yearAgo.price)} (recorded on {day(g.yearAgo.day)}).{' '}
          {g.yearAgo.abs === 0 ? 'The price is the same today.' : `It is ${rs(Math.abs(g.yearAgo.abs))} (${Math.abs(g.yearAgo.pct)}%) ${g.yearAgo.abs > 0 ? 'dearer' : 'cheaper'} now.`}
        </p>
      ) : null}
      <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-border text-fg-muted">
              {['Weight', 'Pakistan average', g.cheapest.city, g.costliest.city].map((h) => (
                <th key={h} scope="col" className="p-3 text-start font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {g.rows.map((r) => (
              <tr key={r.kg}>
                <th scope="row" className="p-3 text-start font-medium">{weight(r.kg)}</th>
                <td className="p-3 font-bold tabular-nums">{rs(r.average)}</td>
                <td className="p-3 tabular-nums">{rs(r.cheapest)}</td>
                <td className="p-3 tabular-nums">{rs(r.costliest)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-fg-muted">
        Worked out from the surveyed retail price for {a.unit ?? '1 kg'}. A full bag, tin or load bought wholesale can cost less. See also the <Link href={GROCERY_LIST_PATH} className="font-semibold underline hover:text-accent">price list of all grocery items</Link>.
      </p>
    </section>
  )
}
