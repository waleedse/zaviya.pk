import Link from 'next/link'
import { Fuel } from 'lucide-react'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd, dataPageJsonLd } from '@/lib/seo'
import { formatRs, rateDateLabel, rateDayPath, rateHistoryPath, type RateFamily } from '@/lib/rate-history'
import { DAILY_PRICING_SOURCES, nextReviewFirstLine, nextReviewTitle, nextReviewUpdatedAt, type NextReviewFacts } from '@/lib/petrol-next-review'

/**
 * Pending page for the next price-review date of the petrol family, served while we hold no data for that date.
 * Nothing here is a forecast: every number comes from our own recorded history.
 */
export function NextReviewPage({ family, facts }: { family: RateFamily; facts: NextReviewFacts }) {
  const title = nextReviewTitle(facts.review)
  const firstLine = nextReviewFirstLine(facts, formatRs)
  const review = rateDateLabel(facts.review)
  const mainPath = `/${family.slug}`
  const path = rateDayPath(family, facts.review)
  const updatedAt = nextReviewUpdatedAt(facts)
  const intro = `${firstLine} The price in force on ${review} appears here as soon as it applies.`
  return (
    <div className="pb-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: '/' },
            { name: `${family.noun} today`, url: mainPath },
            { name: `From ${review}`, url: path },
          ]),
          dataPageJsonLd({ title, intro, updatedAt }, path, 'en'),
        ]}
      />
      <PageHero
        title={title}
        description={firstLine}
        crumbs={[{ label: 'Home', href: '/' }, { label: `${family.noun} today`, href: mainPath }, { label: `From ${review}` }]}
        icon={Fuel}
        color="#dc2626"
        eyebrow={`Price on ${review}`}
      />
      <div className="container-wide max-w-[860px] space-y-8 pt-8">
        <p className="text-lg font-semibold">{firstLine}</p>
        <p className="text-sm text-fg-muted">
          <Link href={mainPath} className="font-bold underline">
            Today&apos;s petrol and diesel prices in Pakistan
          </Link>
          . Sources for the daily mechanism:{' '}
          {DAILY_PRICING_SOURCES.map((src, i) => (
            <span key={src.url}>
              {i > 0 && ', '}
              <a href={src.url} className="underline" rel="noopener noreferrer" target="_blank">
                {src.label}
              </a>
            </span>
          ))}
          .
        </p>

        {facts.changes.length > 0 && (
          <section>
            <h2 className="font-display text-xl font-bold">The last {facts.changes.length} petrol price changes</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[0.95rem]">
                <thead>
                  <tr className="border-b border-border text-fg-muted">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Petrol per litre</th>
                    <th className="py-2">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {facts.changes.map((c) => (
                    <tr key={c.date} className="border-b border-border">
                      <td className="py-2 pr-4 font-semibold">
                        <Link href={rateDayPath(family, c.date)} className="underline">
                          {rateDateLabel(c.date)}
                        </Link>
                      </td>
                      <td className="py-2 pr-4 tabular-nums">{formatRs(c.value)}</td>
                      <td className="py-2 tabular-nums">{`${c.change > 0 ? '+' : '-'}Rs ${Math.abs(c.change).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-fg-muted">
              <strong>Source:</strong> Zaviya&apos;s own record of the notified prices. {family.basisNote}
            </p>
          </section>
        )}

        <section>
          <h2 className="font-display text-xl font-bold">What decides the new price</h2>
          <ul className="mt-3 list-disc space-y-2 ps-6">
            <li>
              <strong>OGRA working.</strong> The Oil and Gas Regulatory Authority works out the price of petrol and diesel from the cost of imported fuel (international product prices and the dollar rate), freight and the margins of oil companies and dealers.
            </li>
            <li>
              <strong>Petroleum levy.</strong> The government adds a petroleum levy and other taxes per litre, and can raise or lower it to absorb or pass on the change in cost.
            </li>
            <li>
              <strong>Daily pricing.</strong> The government approved the new mechanism on 20 July 2026: OGRA calculates and publishes the prices of petrol and diesel every day, so there is no fortnightly review and no announcement evening before {review}.
            </li>
          </ul>
          <p className="mt-3">We do not forecast the figure for {review}. The prices above are the latest ones we recorded; the page for {review} shows the price in force that day as soon as it applies.</p>
        </section>

        <section dir="rtl" lang="ur" className="rounded-2xl bg-surface-2 p-4 leading-8">
          <h2 className="font-display text-xl font-bold">{review} کو پیٹرول کی قیمت</h2>
          <p className="mt-2">
            پیٹرول اس وقت {formatRs(facts.petrol)} فی لیٹر ہے
            {facts.diesel !== undefined ? `، ڈیزل ${formatRs(facts.diesel)} فی لیٹر` : ''}۔ جولائی 2026 سے اوگرا حکومت کے نئے نظام کے تحت پیٹرول اور ڈیزل کی قیمت روزانہ طے کرتی ہے، اس لیے {review} کو الگ سے کوئی نظرِ ثانی نہیں ہوتی۔ اس دن لاگو قیمت یہ صفحہ لاگو ہوتے ہی دکھا دے گا۔
          </p>
          <p className="mt-2">قیمت اوگرا کے حساب (درآمدی لاگت اور ڈالر کا ریٹ) اور پیٹرولیم لیوی سے بنتی ہے۔ ہم آنے والی قیمت کا اندازہ نہیں لگاتے۔ آج کی قیمتیں ہمارے مرکزی صفحے پر دیکھیں۔</p>
        </section>

        <p className="rounded-2xl bg-surface-2 p-4">
          <strong>The price in force on {review} appears here as soon as it applies.</strong> See{' '}
          <Link href={mainPath} className="font-bold underline">
            today&apos;s petrol price in Pakistan
          </Link>{' '}
          or the{' '}
          <Link href={rateHistoryPath(family)} className="font-bold underline">
            full petrol price history
          </Link>
          .
        </p>
        <p className="text-sm text-fg-muted">Last updated {rateDateLabel(updatedAt.slice(0, 10))}.</p>
      </div>
    </div>
  )
}
