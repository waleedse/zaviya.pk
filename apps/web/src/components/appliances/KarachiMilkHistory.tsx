import { formatPkr } from '@zaviya/shared'
import { farmersWarningOpen, KARACHI_MILK_STEPS, milkQuantities, milkRiseSince2018 } from '@/lib/appliances/karachi-milk'

const rs = (n: number | null) => (n ? formatPkr(n) : '—')

/** Karachi only: what the official price costs by quantity, and every official price since 2018 with its source. */
export function KarachiMilkHistory({ official }: { official: number | null }) {
  const rise = milkRiseSince2018()
  return (
    <>
      {official ? (
        <section className="card-surface p-5">
          <h2 className="font-display text-xl font-bold">What you should pay at the official price</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {milkQuantities(official).map((q) => (
              <li key={q.label} className="flex justify-between gap-3 py-2">
                <span>{q.label}</span>
                <span className="whitespace-nowrap font-semibold tabular-nums">{rs(q.cost)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="milk-history" className="card-surface p-5">
        <h2 id="milk-history" className="font-display text-xl font-bold">
          Official milk price in Karachi since 2018
        </h2>
        <p className="mt-1 text-sm text-fg-muted">
          The Commissioner’s shop price went from {rs(rise.from)} in March 2018 to {rs(rise.to)} in December 2026, a rise of {rise.pct}%. All prices are per litre.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-2 pr-3 font-semibold">Notified</th>
                <th className="py-2 pr-3 text-right font-semibold">Farm</th>
                <th className="py-2 pr-3 text-right font-semibold">Wholesale</th>
                <th className="py-2 pr-3 text-right font-semibold">Shop</th>
                <th className="py-2 text-right font-semibold">Source</th>
              </tr>
            </thead>
            <tbody>
              {KARACHI_MILK_STEPS.map((s) => (
                <tr key={s.date} className="border-b border-border last:border-0">
                  <td className="py-2 pr-3">{s.label}</td>
                  <td className="py-2 pr-3 text-right">{rs(s.farm)}</td>
                  <td className="py-2 pr-3 text-right">{rs(s.wholesale)}</td>
                  <td className="py-2 pr-3 text-right font-semibold">{rs(s.retail)}</td>
                  <td className="py-2 text-right">
                    <a href={s.source} target="_blank" rel="noopener noreferrer nofollow" className="underline">
                      {s.publisher}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-fg-muted">
          Shops have often charged more than the notified price. In October 2023, for example, retailers were selling at Rs 230 while the official price was still Rs 180.
        </p>
        {farmersWarningOpen(new Date()) ? (
          <p className="mt-2 text-sm">
            A dairy farmers’ association has rejected the Rs 250 price and says it will set its own from 1 January 2027 if the notification is not revised. Until the Commissioner issues a new notification, Rs 250 stays the official price.
          </p>
        ) : null}
      </section>
    </>
  )
}
