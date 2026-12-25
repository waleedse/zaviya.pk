import Link from 'next/link'
import { Fuel } from 'lucide-react'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { fuelYears, PETROL_CSV_PATH, type FuelChange } from '@/lib/petrol-history'
import { PSO_ARCHIVE_URL, PSO_READ_ON } from '@/lib/petrol-history-data'
import { formatRs, rateDateLabel, rateDayPath, rateFamilyByKey, rateHistoryPath } from '@/lib/rate-history'
import type { RateDayRow } from '@/lib/rate-history-data'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, organizationId } from '@/lib/seo'

const PETROL = '#2a78d6'
const DIESEL = '#d9622b'

const facts = (changes: FuelChange[]) => {
  const last = changes[changes.length - 1]!
  const peak = changes.reduce((a, b) => (b.petrol > a.petrol ? b : a))
  return { first: changes[0]!, last, peak, lastYear: last.date.slice(0, 4) }
}

export function petrolHistoryMetadata(changes: FuelChange[]) {
  const { first, last, peak, lastYear } = facts(changes)
  return buildPageMetadata({
    locale: 'en',
    title: `Petrol Price History in Pakistan, 2016 to ${lastYear} (Table, CSV)`,
    description: `Petrol was ${formatRs(first.petrol)} a litre in January 2016 and is ${formatRs(last.petrol)} since ${rateDateLabel(last.date)}. Highest: ${formatRs(peak.petrol)} on ${rateDateLabel(peak.date)}. Every petrol and diesel change, with a free CSV file.`,
    enPath: rateHistoryPath(rateFamilyByKey('petrol')),
    absoluteTitle: true,
    modifiedTime: `${last.date}T00:00:00+05:00`,
  })
}

const signed = (n: number) => {
  const r = Math.round(n * 100) / 100
  return r === 0 ? '0' : `${r > 0 ? '+' : ''}${r.toLocaleString('en-US')}`
}

/** Both prices as steps: a price holds until the next notice, so the line must not slope between two dates. */
function StepChart({ changes }: { changes: FuelChange[] }) {
  const w = 720
  const h = 300
  const box = { l: 46, r: 104, t: 14, b: 26 }
  const day = (d: string) => Date.parse(`${d}T00:00:00Z`)
  const { first, last } = facts(changes)
  const t0 = day(first.date)
  const t1 = day(last.date) + 20 * 86_400_000
  const top = Math.ceil(Math.max(...changes.flatMap((c) => [c.petrol, c.diesel])) / 100) * 100
  const x = (d: string) => Math.round((box.l + ((day(d) - t0) / (t1 - t0)) * (w - box.l - box.r)) * 10) / 10
  const y = (v: number) => Math.round((box.t + (1 - v / top) * (h - box.t - box.b)) * 10) / 10
  const path = (key: 'petrol' | 'diesel') =>
    changes.map((c, i) => (i ? `H${x(c.date)}V${y(c[key])}` : `M${x(c.date)} ${y(c[key])}`)).join('') + `H${w - box.r}`
  const years = [...new Set(changes.map((c) => c.date.slice(0, 4)))]
  // Keep the two end labels at least 22 units apart
  const ends = { petrol: y(last.petrol), diesel: y(last.diesel) }
  const mid = (ends.petrol + ends.diesel) / 2
  if (Math.abs(ends.petrol - ends.diesel) < 22) {
    const petrolLower = last.petrol <= last.diesel
    ends.petrol = mid + (petrolLower ? 11 : -11)
    ends.diesel = mid + (petrolLower ? -11 : 11)
  }
  return (
    <figure>
      <div className="mb-2 flex gap-4 text-sm">
        {([['Petrol', PETROL], ['Diesel', DIESEL]] as const).map(([name, color]) => (
          <span key={name} className="flex items-center gap-2">
            <span aria-hidden className="inline-block h-0.5 w-5" style={{ background: color }} />
            {name}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`Petrol and diesel price per litre in Pakistan, ${years[0]} to ${years[years.length - 1]}. The figures are in the tables below.`}>
        {Array.from({ length: top / 100 + 1 }, (_, i) => i * 100).map((v) => (
          <g key={v}>
            <line x1={box.l} x2={w - box.r} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth="1" />
            <text x={box.l - 6} y={y(v) + 4} textAnchor="end" className="fill-fg-muted text-[20px] sm:text-[12px]">{v}</text>
          </g>
        ))}
        {years.filter((_, i) => i % 2 === 0).map((yr) => (
          <text key={yr} x={x(`${yr}-01-01`)} y={h - 8} className="fill-fg-muted text-[20px] sm:text-[12px]">{yr}</text>
        ))}
        <path d={path('diesel')} fill="none" stroke={DIESEL} strokeWidth="2" strokeLinejoin="round" />
        <path d={path('petrol')} fill="none" stroke={PETROL} strokeWidth="2" strokeLinejoin="round" />
        <text x={w - box.r + 6} y={ends.petrol + 4} className="fill-fg text-[20px] sm:text-[12px]">Petrol {Math.round(last.petrol)}</text>
        <text x={w - box.r + 6} y={ends.diesel + 4} className="fill-fg text-[20px] sm:text-[12px]">Diesel {Math.round(last.diesel)}</text>
      </svg>
      <figcaption className="mt-1 text-sm text-fg-muted">Rupees per litre.</figcaption>
    </figure>
  )
}

export function PetrolHistoryPage({ changes, days }: { changes: FuelChange[]; days: RateDayRow[] }) {
  const family = rateFamilyByKey('petrol')
  const { first, last, peak, lastYear } = facts(changes)
  const years = fuelYears(changes)
  const title = `Petrol price history in Pakistan, 2016 to ${lastYear}`
  const url = absoluteUrl(rateHistoryPath(family))
  const before = new Map(changes.map((c, i) => [c.date, changes[i - 1]]))
  return (
    <div className="pb-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: '/' },
            { name: 'Petrol price today', url: `/${family.slug}` },
            { name: 'History', url: rateHistoryPath(family) },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'Dataset',
            name: title,
            description: `Every change of the petrol and high speed diesel price in Pakistan from ${rateDateLabel(first.date)} to ${rateDateLabel(last.date)}, in rupees per litre, with the date it took effect.`,
            url,
            isAccessibleForFree: true,
            license: 'https://creativecommons.org/licenses/by/4.0/',
            creator: { '@type': 'Organization', '@id': organizationId(), name: 'Zaviya', url: absoluteUrl('/about') },
            isBasedOn: PSO_ARCHIVE_URL,
            temporalCoverage: `${first.date}/${last.date}`,
            spatialCoverage: 'Pakistan',
            dateModified: `${last.date}T00:00:00+05:00`,
            variableMeasured: ['Petrol price (Rs per litre)', 'High speed diesel price (Rs per litre)'],
            distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: absoluteUrl(PETROL_CSV_PATH) }],
          },
        ]}
      />
      <PageHero
        title={title}
        description={`Petrol was ${formatRs(first.petrol)} a litre on ${rateDateLabel(first.date)}. It has been ${formatRs(last.petrol)} since ${rateDateLabel(last.date)}. The highest price was ${formatRs(peak.petrol)}, from ${rateDateLabel(peak.date)}.`}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Petrol price today', href: `/${family.slug}` }, { label: 'History' }]}
        icon={Fuel}
        color="#dc2626"
      />
      <div className="container-wide max-w-[860px] space-y-8 pt-8">
        <section>
          <h2 className="font-display text-h2 font-extrabold">Petrol price by year</h2>
          <p className="mt-1 text-fg-muted">Rupees per litre.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pr-4">Year</th>
                  <th className="py-2 pr-4">1 January</th>
                  <th className="py-2 pr-4">Lowest</th>
                  <th className="py-2 pr-4">Highest</th>
                  <th className="py-2 pr-4">Year end</th>
                  <th className="py-2">Changes</th>
                </tr>
              </thead>
              <tbody>
                {years.map((y) => (
                  <tr key={y.year} className="border-b border-border tabular-nums">
                    <td className="py-2 pr-4 font-semibold"><a href={`#y${y.year}`} className="underline">{y.year}</a></td>
                    <td className="py-2 pr-4">{y.start.toFixed(2)}</td>
                    <td className="py-2 pr-4">{y.low.toFixed(2)}</td>
                    <td className="py-2 pr-4">{y.high.toFixed(2)}</td>
                    <td className="py-2 pr-4">{y.end.toFixed(2)}{y.year === lastYear ? ' now' : ''}</td>
                    <td className="py-2">{y.moves}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <StepChart changes={changes} />
        <section className="rounded-2xl bg-surface-2 p-4">
          <h2 className="font-display text-lg font-bold">Download the data</h2>
          <p className="mt-1">
            <a href={PETROL_CSV_PATH} className="font-bold underline">Petrol and diesel price history (CSV)</a>: {changes.length} rows, opens in Excel or Google Sheets. Free to use in a story, a report or a classroom under{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" className="underline">CC BY 4.0</a>; please credit Zaviya with a link to this page.
          </p>
        </section>
        <section>
          <h2 className="font-display text-h2 font-extrabold">Every change, with dates</h2>
          <p className="mt-1 text-fg-muted">The date is the day the price took effect. Rupees per litre.</p>
          {years.map((y) => (
            <details key={y.year} id={`y${y.year}`} open={y.year === lastYear} className="mt-3 border-b border-border pb-3">
              <summary className="cursor-pointer font-display text-lg font-bold">Petrol and diesel price in {y.year}</summary>
              <div className="overflow-x-auto">
                <table className="mt-2 w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-fg-muted">
                      <th className="py-1.5 pr-4">From</th>
                      <th className="py-1.5 pr-4">Petrol</th>
                      <th className="py-1.5 pr-4">Change</th>
                      <th className="py-1.5 pr-4">Diesel</th>
                      <th className="py-1.5">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...y.rows].reverse().map((c) => {
                      const p = before.get(c.date)
                      return (
                        <tr key={c.date} className="border-b border-border tabular-nums">
                          <td className="py-1.5 pr-4">{rateDateLabel(c.date)}</td>
                          <td className="py-1.5 pr-4 font-semibold">{c.petrol.toFixed(2)}</td>
                          <td className="py-1.5 pr-4">{p ? signed(c.petrol - p.petrol) : ''}</td>
                          <td className="py-1.5 pr-4 font-semibold">{c.diesel.toFixed(2)}</td>
                          <td className="py-1.5">{p ? signed(c.diesel - p.diesel) : ''}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </section>
        <section>
          <h2 className="font-display text-h2 font-extrabold">Where the figures come from</h2>
          <p className="mt-1">
            Prices up to {rateDateLabel(PSO_READ_ON)} are from the <a href={PSO_ARCHIVE_URL} className="underline">price archive of Pakistan State Oil</a>, the state fuel company, which lists each price notice. We removed one test entry, repeated notices and notices that changed neither price. PSO shows the Rs 305 notice under 24 December 2026; it took effect on 25 December, so we use that date. Later changes are from our own daily record of the notified price. The table starts in 2016 because older entries in the archive have wrong dates.
          </p>
        </section>
        {days.length > 0 ? (
          <details>
            <summary className="cursor-pointer font-bold">Day pages since October 2026</summary>
            <ul className="mt-2 flex flex-wrap gap-2">
              {days.map((d) => (
                <li key={d.date}>
                  <Link href={rateDayPath(family, d.date)} className="chip">{rateDateLabel(d.date)}</Link>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        <p>
          <Link href={`/${family.slug}`} className="font-bold underline">Today&apos;s petrol price in Pakistan</Link>
        </p>
      </div>
    </div>
  )
}
