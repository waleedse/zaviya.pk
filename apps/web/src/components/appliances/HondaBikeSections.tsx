import Link from 'next/link'
import { formatPkr } from '@zaviya/shared'
import { BIKE_LATE_FEE_RS, BIKE_SPECS, FEES_READ_ON, INDEXABLE_BIKES, JULY_2025, REGISTRATION_URL, SPECS_READ_ON, onRoadPunjab } from '@/lib/appliances/honda-bikes'
import { fullName, type ApplianceView } from '@/lib/appliances/logic'
import { TOKEN } from '@/lib/token-tax-punjab'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' })
const th = 'p-3 text-start font-medium text-fg-muted'
const td = 'p-3 tabular-nums'
const link = 'font-semibold underline hover:text-accent'

/** Honda 125 and Honda 70 pages only: cost with registration, the versions side by side, and the company price since 2025 */
export function HondaBikeSections({ a, models }: { a: ApplianceView; models: ApplianceView[] }) {
  const road = onRoadPunjab(a.slug, a.pricePkr)
  if (!(a.slug in INDEXABLE_BIKES) || !road) return null
  const short = a.slug === 'honda-cg-125' ? 'Honda 125' : 'Honda 70'
  const july = JULY_2025.prices[a.slug]
  const history = [...a.priceHistory].sort((x, y) => x.date.localeCompare(y.date))
  const first = history[0]
  const changes = history.filter((h, i) => i > 0 && h.pricePkr !== history[i - 1]!.pricePkr)
  return (
    <>
      <section aria-labelledby="on-road" data-testid="on-road">
        <h2 id="on-road" className="font-display text-xl font-bold">
          {short} price with registration in Punjab
        </h2>
        <p className="mt-2 text-sm text-fg-muted">Registration is paid to Punjab Excise on top of the store price. These are its printed fees for a new {BIKE_SPECS[a.slug]!.classCc}cc motorcycle{a.slug === 'honda-cd-70' ? ' (Honda sells the 72 cc CD 70 in its 70cc class)' : ''}.</p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full border-collapse text-start text-sm">
            <tbody className="divide-y divide-border">
              {(
                [
                  [`${fullName(a)}, Honda store price`, road.price],
                  ['Registration fee', road.registration],
                  ['Token tax, paid once for life', road.token],
                  ['Smart card', road.card],
                ] as const
              ).map(([label, n]) => (
                <tr key={label}>
                  <th scope="row" className={th}>{label}</th>
                  <td className={`${td} text-end`}>{formatPkr(n)}</td>
                </tr>
              ))}
              <tr className="bg-surface-2">
                <th scope="row" className="p-3 text-start font-bold">Total</th>
                <td className={`${td} text-end font-bold`} data-testid="on-road-total">{formatPkr(road.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-fg-muted">
          Not counted: the number plate (Punjab Excise prints no amount for it), dealer charges and &quot;own money&quot;. Registering more than 30 days after the sale adds {formatPkr(BIKE_LATE_FEE_RS)}. Other provinces have their own fees. Source: Punjab Excise{' '}
          <a href={TOKEN.url} rel="noopener" target="_blank" className={link}>fee table</a> and{' '}
          <a href={REGISTRATION_URL} rel="noopener" target="_blank" className={link}>registration page</a>, read on {day(FEES_READ_ON)}. More: <Link href="/token-tax-punjab" className={link}>token tax Punjab {TOKEN.year}</Link>.
        </p>
      </section>

      {models.length > 1 ? (
        <section aria-labelledby="versions">
          <h2 id="versions" className="font-display text-xl font-bold">
            {a.slug === 'honda-cg-125' ? 'CG 125, CG 125S (self start) and Gold: price and difference' : 'CD 70, CD 70 Dream and Pridor: price and difference'}
          </h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full min-w-[560px] border-collapse text-start text-sm">
              <thead className="border-b border-border">
                <tr>{['Model', 'Price', 'Start', 'Gears', 'Engine', 'Tank', 'Weight'].map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {models.map((m) => {
                  const s = BIKE_SPECS[m.slug]!
                  return (
                    <tr key={m.slug}>
                      <th scope="row" className="p-3 text-start font-semibold"><a href={s.url} rel="noopener" target="_blank" className="underline hover:text-accent">{m.name}</a></th>
                      <td className={`${td} whitespace-nowrap`}>{m.pricePkr ? formatPkr(m.pricePkr) : 'Not shown'}</td>
                      <td className={td}>{s.start}</td>
                      <td className={td}>{s.gears}</td>
                      <td className={td}>{s.displacement}</td>
                      <td className={td}>{s.tank}</td>
                      <td className={td}>{s.weightKg} kg</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fg-muted">Specifications from each model&apos;s page on atlashonda.com.pk, read on {day(SPECS_READ_ON)}. Prices are checked every day.</p>
        </section>
      ) : null}

      {july ? (
        <section aria-labelledby="changes">
          <h2 id="changes" className="font-display text-xl font-bold">
            {short} price changes since 2025
          </h2>
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
            <li className="flex justify-between gap-3 p-3"><span>Before 1 July 2025</span><span className="tabular-nums">{formatPkr(july[0])}</span></li>
            <li className="flex justify-between gap-3 p-3"><span>From 1 July 2025</span><span className="tabular-nums">{formatPkr(july[1])}</span></li>
            {first ? <li className="flex justify-between gap-3 p-3"><span>{day(first.date)}, our first reading of the Honda store</span><span className="tabular-nums">{formatPkr(first.pricePkr)}</span></li> : null}
            {changes.map((c) => (
              <li key={c.date} className="flex justify-between gap-3 p-3"><span>{day(c.date)}</span><span className="tabular-nums">{formatPkr(c.pricePkr)}</span></li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-fg-muted">
            The July 2025 rise followed a 1% levy on imported motorcycle engines in the federal budget (<a href={JULY_2025.url} rel="noopener" target="_blank" className={link}>PakWheels</a>).{' '}
            {first && changes.length === 0 && a.priceUpdatedAt ? `The store price has not moved since our first reading, last checked on ${day(a.priceUpdatedAt)}. ` : ''}
            A new 2027 price shows here within a day of Honda changing its store.
          </p>
        </section>
      ) : null}
    </>
  )
}
