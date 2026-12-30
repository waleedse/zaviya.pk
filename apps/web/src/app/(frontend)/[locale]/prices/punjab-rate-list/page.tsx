import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { parseLocale } from '@/lib/locale'
import { districtPageHref, districtsText, hasDistrictPage, PUNJAB_CSV_PATH, PUNJAB_GROUPS, PUNJAB_ISSUER, PUNJAB_ITEMS, PUNJAB_LIST_PATH, PUNJAB_SOURCE_URL, punjabRow, punjabSummary, type PunjabKey } from '@/lib/punjab-rates'
import { getPunjabRates, savedPunjabRates } from '@/lib/punjab-rates-data'
import { ROTI_NAAN_PATH } from '@/lib/roti-naan'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd, organizationId } from '@/lib/seo'

export const revalidate = 1800

// rendered on the first visit: the build must not depend on the department's site
export async function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ locale: string }> }

const day = (iso: string, month: 'short' | 'long' = 'long') => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric', timeZone: 'Asia/Karachi' })
const rs = (n: number | undefined) => (n ? `Rs ${n.toLocaleString('en-US')}` : '—')

async function load() {
  const rates = await getPunjabRates()
  const summary = punjabSummary(rates)
  return { rates, summary, of: (k: PunjabKey) => summary.find((s) => s.item.key === k) }
}

export async function generateMetadata({ params }: Params) {
  const { rates, of } = await load()
  const [atta, milk, beef, roti] = [of('atta'), of('milk'), of('beef'), of('roti')]
  return buildPageMetadata({
    locale: parseLocale((await params).locale),
    title: `Punjab Rate List Today (${day(rates.date, 'short')}): ${rates.rows.length} Districts`,
    description: `Government rate list of Punjab for ${day(rates.date)}: atta 20 kg ${rs(atta?.low.price)} to ${rs(atta?.high.price)}, milk ${rs(milk?.median)} a litre, beef ${rs(beef?.median)}, roti ${rs(roti?.median)}. Lahore, Rawalpindi, Faisalabad, Multan and every other district.`.slice(0, 300),
    enPath: PUNJAB_LIST_PATH,
    absoluteTitle: true,
  })
}

export default async function PunjabRateListPage({ params }: Params) {
  const locale = parseLocale((await params).locale)
  if (locale === 'ur') notFound()
  const { rates, summary, of } = await load()
  const { rows, date } = rates
  const [atta, milk, mutton, beef, roti] = [of('atta'), of('milk'), of('mutton'), of('beef'), of('roti')]
  if (!atta || !milk || !mutton || !beef || !roti) notFound()
  const lahore = punjabRow(rates, 'Lahore')
  const share = `Punjab ki sarkari rate list (${day(date, 'short')}): atta 20 kg ${rs(atta.low.price)} se ${rs(atta.high.price)}, doodh ${rs(milk.median)}, beef ${rs(beef.median)}, roti ${rs(roti.median)}. Apna zila dekhein: ${absoluteUrl(PUNJAB_LIST_PATH)}?utm_source=whatsapp&utm_medium=share&utm_campaign=price`
  const faqs = [
    ...(lahore ? [{ q: 'What is the government rate list in Lahore today?', a: `${PUNJAB_ITEMS.filter((i) => lahore.prices[i.key]).map((i) => `${i.name} ${rs(lahore.prices[i.key])} (${i.unit})`).join(', ')}. This is the notified list of ${day(date)}.` }] : []),
    { q: 'What is the roti rate in Punjab?', a: `${rs(roti.median)} in most districts. ${roti.high.price > roti.median ? `The highest notified rate is ${rs(roti.high.price)}, in ${roti.high.districts.join(', ')}.` : ''}`.trim() },
    { q: 'Which district has the cheapest beef and mutton?', a: `Beef is lowest in ${districtsText(beef.low.districts)} at ${rs(beef.low.price)} a kg, and mutton in ${districtsText(mutton.low.districts)} at ${rs(mutton.low.price)} a kg.` },
    { q: 'Why does my shop charge more than this list?', a: 'These are the rates the district administration has notified. Shops do not always follow them. Overcharging in Punjab can be reported on 0800-02345 or in the Qeemat Punjab app.' },
    { q: 'Why are some prices missing?', a: 'A dash means the district sent no rate for that item in the table of that day.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: '/' },
            { name: 'Prices', url: '/prices' },
            { name: 'Punjab rate list', url: PUNJAB_LIST_PATH },
          ]),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Punjab rate list today', url: absoluteUrl(PUNJAB_LIST_PATH), dateModified: date, isBasedOn: PUNJAB_SOURCE_URL },
          {
            '@context': 'https://schema.org',
            '@type': 'Dataset',
            name: 'Notified food prices in Punjab by district and day',
            description: `Daily government rates of ${PUNJAB_ITEMS.length} food items in ${rows.length} districts of Punjab, Pakistan, saved each day from the department's table.`,
            url: absoluteUrl(PUNJAB_LIST_PATH),
            isAccessibleForFree: true,
            license: 'https://creativecommons.org/licenses/by/4.0/',
            creator: { '@type': 'Organization', '@id': organizationId(), name: 'Zaviya', url: absoluteUrl('/about') },
            isBasedOn: PUNJAB_SOURCE_URL,
            temporalCoverage: `${savedPunjabRates.date}/${date}`,
            spatialCoverage: 'Punjab, Pakistan',
            distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: absoluteUrl(PUNJAB_CSV_PATH) }],
          },
          faqJsonLd(faqs),
        ]}
      />
      <section className="border-b border-border bg-surface py-6 md:py-9">
        <div className="container-wide flex max-w-[1100px] flex-col gap-3">
          <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
            <Link href="/" className="hover:underline">Home</Link> › <Link href="/prices" className="hover:underline">Prices</Link> › Punjab rate list
          </nav>
          <h1 className="font-display text-[clamp(1.7rem,1.3rem+1.8vw,2.6rem)] font-extrabold leading-tight">Punjab rate list today: official prices in {rows.length} districts</h1>
          <p>
            On the government list of <strong>{day(date)}</strong>, a 20 kg atta bag is {rs(atta.low.price)} to {rs(atta.high.price)}, milk is around {rs(milk.median)} a litre, mutton {rs(mutton.median)}, beef {rs(beef.median)} a kg and roti {rs(roti.median)}. Find your district below.
          </p>
          <p lang="ur" dir="rtl">پنجاب کے {rows.length} اضلاع کی سرکاری ریٹ لسٹ: آٹا، دودھ، گوشت، روٹی، مرغی، انڈے، سبزی اور دالیں</p>
          <div className="flex flex-wrap gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-xl bg-whatsapp px-4 font-semibold text-white">Share on WhatsApp</a>
            {PUNJAB_GROUPS.map((g) => (
              <a key={g.key} href={`#${g.key}`} className="inline-flex h-11 items-center rounded-xl border border-border bg-bg px-4 font-semibold">{g.title.split(/[:,]/)[0]}</a>
            ))}
          </div>
        </div>
      </section>

      <div className="container-wide mt-6 max-w-[1100px] space-y-9">
        <section aria-labelledby="range">
          <h2 id="range" className="font-display text-2xl font-bold">Cheapest and dearest district for each item</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full min-w-[560px] border-collapse text-start text-sm">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  {['Item', 'Middle price', 'Lowest', 'Highest'].map((h) => (
                    <th key={h} scope="col" className="p-3 text-start font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summary.map((s) => (
                  <tr key={s.item.key} className="border-b border-border last:border-0">
                    <th scope="row" className="p-3 text-start font-semibold">
                      {s.item.name} <span className="font-normal text-fg-muted">({s.item.unit})</span>
                      <span lang="ur" dir="rtl" className="block font-normal text-fg-muted">{s.item.nameUr}</span>
                    </th>
                    <td className="p-3 font-bold tabular-nums">{rs(s.median)}</td>
                    <td className="p-3"><span className="tabular-nums">{rs(s.low.price)}</span> <span className="block text-fg-muted">{districtsText(s.low.districts)}</span></td>
                    <td className="p-3"><span className="tabular-nums">{rs(s.high.price)}</span> <span className="block text-fg-muted">{districtsText(s.high.districts)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fg-muted">
            Source: <a href={PUNJAB_SOURCE_URL} target="_blank" rel="noopener" className="underline">{PUNJAB_ISSUER}</a>, notified rates of {day(date)}. The middle price is worked out by us: half of the districts are above it and half below.
          </p>
        </section>

        {PUNJAB_GROUPS.map((g) => {
          const items = PUNJAB_ITEMS.filter((i) => i.group === g.key)
          const listed = rows.filter((r) => items.some((i) => r.prices[i.key]))
          return (
            <section key={g.key} aria-labelledby={g.key}>
              <h2 id={g.key} className="scroll-mt-24 font-display text-2xl font-bold">{g.title}</h2>
              <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
                <table className="w-full min-w-[620px] border-collapse text-start text-sm">
                  <thead>
                    <tr className="border-b border-border text-fg-muted">
                      <th scope="col" className="sticky start-0 bg-surface p-3 text-start font-medium">District</th>
                      {items.map((i) => (
                        <th key={i.key} scope="col" className="p-3 text-start font-medium">{i.name}<span className="block text-xs">{i.unit}</span></th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {listed.map((r) => (
                      <tr key={r.district} className="border-b border-border last:border-0">
                        <th scope="row" className="sticky start-0 bg-surface p-3 text-start font-semibold">{hasDistrictPage(r.district) ? <Link href={districtPageHref(r.district)} className="underline">{r.district}</Link> : r.district}</th>
                        {items.map((i) => (
                          <td key={i.key} className="p-3 tabular-nums">{r.prices[i.key]?.toLocaleString('en-US') ?? '—'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {listed.length < rows.length ? <p className="mt-2 text-sm text-fg-muted">{rows.length - listed.length} districts sent no rates for this group.</p> : null}
            </section>
          )
        })}

        <section aria-labelledby="record">
          <h2 id="record" className="font-display text-2xl font-bold">Download the daily record</h2>
          <p className="mt-1">
            We save this table every day it changes, starting with {day(savedPunjabRates.date)}. The file has {rows.length} districts and {PUNJAB_ITEMS.length} items, one line per district and day. It is free to use in reports, news and research with a link to this page.
          </p>
          <p className="mt-3">
            <a href={PUNJAB_CSV_PATH} className="inline-flex h-11 items-center rounded-xl border border-border bg-surface px-4 font-semibold">Download CSV</a>
          </p>
        </section>

        <section aria-labelledby="complain">
          <h2 id="complain" className="font-display text-2xl font-bold">If a shop charges more</h2>
          <p className="mt-1">Call <a href="tel:080002345" className="font-semibold underline">0800-02345</a> or use the Qeemat Punjab app. Note the shop&apos;s name, the item, the price and the time.</p>
        </section>

        <section aria-labelledby="more">
          <h2 id="more" className="font-display text-2xl font-bold">More price lists</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[
              ['/prices/rate-list/lahore', 'Lahore sabzi rate list'],
              ['/prices/rate-list/rawalpindi', 'Rawalpindi rate list'],
              ['/prices/rate-list/faisalabad', 'Faisalabad rate list'],
              ['/prices/rate-list/multan', 'Multan rate list'],
              ['/prices/rate-list/karachi', 'Karachi rate list'],
              [ROTI_NAAN_PATH, 'Roti and naan price'],
              ['/prices/grocery-price-list', 'Pakistan grocery price list'],
            ].map(([href, label]) => (
              <li key={href}><Link href={href!} className="chip">{label}</Link></li>
            ))}
          </ul>
        </section>
        <FAQAccordion faqs={faqs} locale={locale} />
      </div>
    </div>
  )
}
