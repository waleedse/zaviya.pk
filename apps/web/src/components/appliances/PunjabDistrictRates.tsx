import Link from 'next/link'
import { PUNJAB_ISSUER, PUNJAB_ITEMS, PUNJAB_LIST_PATH, PUNJAB_SOURCE_URL, type PunjabRow } from '@/lib/punjab-rates'

/** The notified rates of one Punjab district on its city rate list */
export function PunjabDistrictRates({ row, date }: { row: PunjabRow; date: string }) {
  const items = PUNJAB_ITEMS.filter((i) => row.prices[i.key])
  if (items.length < 5) return null
  return (
    <section aria-labelledby="punjab-list" className="card-surface p-4 md:p-5">
      <h2 id="punjab-list" className="font-display text-xl font-bold">Government rate list, {row.district} district</h2>
      <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
        {items.map((i) => (
          <div key={i.key} className="flex justify-between gap-3 border-b border-border py-2 text-sm">
            <dt>
              {i.name} <span lang="ur" className="text-fg-muted">({i.nameUr})</span>
            </dt>
            <dd className="whitespace-nowrap font-semibold tabular-nums">Rs {row.prices[i.key]!.toLocaleString('en-US')} <span className="font-normal text-fg-muted">{i.unit}</span></dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-fg-muted">
        Source:{' '}
        <a href={PUNJAB_SOURCE_URL} target="_blank" rel="noopener noreferrer nofollow" className="underline">{PUNJAB_ISSUER}</a>, notified rates of {new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' })}. Compare all districts on the{' '}
        <Link href={PUNJAB_LIST_PATH} className="font-semibold underline">Punjab rate list</Link>.
      </p>
    </section>
  )
}
