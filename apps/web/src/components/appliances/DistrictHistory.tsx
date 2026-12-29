import { districtChanges, PUNJAB_ITEMS, type DistrictDay } from '@/lib/punjab-rates'

const COLUMNS = ['chicken', 'eggs', 'tomato', 'onion', 'potato', 'atta', 'sugar', 'ghee'] as const
const day = (iso: string, year = false) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: year ? 'long' : 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'Asia/Karachi' })

/** What changed on a district's notified list since the one before it, and the lists day by day. Shown from the second saved list on. */
export function DistrictHistory({ place, days }: { place: string; days: DistrictDay[] }) {
  const change = districtChanges(days)
  if (!change) return null
  const cols = COLUMNS.flatMap((k) => (days.some((d) => d.prices[k]) ? [PUNJAB_ITEMS.find((i) => i.key === k)!] : []))
  return (
    <section aria-labelledby="history">
      <h2 id="history" className="font-display text-2xl font-bold">What changed in {place} since {day(change.since, true)}</h2>
      {change.moves.length ? (
        <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
          {change.moves.map((m) => (
            <li key={m.item.key} className="flex justify-between gap-3 border-b border-border py-2 text-sm">
              <span className="font-semibold">{m.item.name}</span>
              <span className="tabular-nums">Rs {m.from.toLocaleString('en-US')} to <strong>Rs {m.to.toLocaleString('en-US')}</strong> ({m.to > m.from ? 'up' : 'down'} {Math.abs(m.to - m.from).toLocaleString('en-US')})</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2">No price that is on both lists has changed.</p>
      )}
      {change.missing.length ? <p className="mt-2">{place} sent no rate for {change.missing.map((i) => i.name.toLowerCase()).join(', ')} on {day(days[0]!.date, true)}.</p> : null}
      <h3 className="mt-6 font-display text-lg font-bold">{place} rate list, day by day</h3>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-border text-fg-muted">
              <th scope="col" className="p-3 text-start font-medium">Date</th>
              {cols.map((i) => <th key={i.key} scope="col" className="p-3 text-start font-medium">{i.name}<span className="block text-xs font-normal">{i.unit}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date} className="border-b border-border last:border-0">
                <th scope="row" className="whitespace-nowrap p-3 text-start font-semibold">{day(d.date)}</th>
                {cols.map((i) => <td key={i.key} className="p-3 tabular-nums">{d.prices[i.key]?.toLocaleString('en-US') ?? '—'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-fg-muted">Rupees, from the government list of each date. We keep the list every day from 27 December 2026; dates we do not have are left out.</p>
    </section>
  )
}
