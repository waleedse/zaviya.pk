import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { DistrictHistory } from '@/components/appliances/DistrictHistory'
import { dataDay } from '@/lib/appliances/logic'
import { DISTRICT_PAGES, districtHeadline, districtPageHref, PUNJAB_ISSUER, PUNJAB_LIST_PATH, PUNJAB_SOURCE_URL, type DistrictDay, type DistrictItem, type DistrictView } from '@/lib/punjab-rates'
import { ROTI_NAAN_PATH } from '@/lib/roti-naan'
import { absoluteUrl, breadcrumbJsonLd, faqJsonLd } from '@/lib/seo'

const rs = (n: number | null | undefined) => (n ? `Rs ${n.toLocaleString('en-US')}` : '—')
const list = (i: DistrictItem[]) => i.slice(0, 4).map((x) => `${x.item.name} ${rs(x.price)} (${rs(x.median)})`).join(', ')

/** The rate list of a Punjab district that PBS does not survey: the notified list against Punjab's middle price and the neighbours */
export function DistrictRatePage({ view, days }: { view: DistrictView; days: DistrictDay[] }) {
  const { row, date, items, near, cheaper, dearer } = view
  const place = row.district
  const href = districtPageHref(place)
  const day = dataDay(`${date}T07:00:00.000Z`)
  const long = new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' })
  const lead = districtHeadline(row)
  const veg = items.filter((i) => ['potato', 'tomato', 'onion'].includes(i.item.key))
  const meat = items.filter((i) => ['chickenLive', 'chicken', 'beef', 'mutton'].includes(i.item.key))
  const say = (x: DistrictItem[]) => x.map((i) => `${i.item.name} ${rs(i.price)} a ${i.item.unit}`).join(', ')
  const faqs = [
    { q: `What is the rate list in ${place} today?`, a: `${lead.join(', ')}. This is the government list of ${long}${day.today ? '' : ', the newest one we have'}.` },
    ...(meat.length ? [{ q: `What is the chicken and meat rate in ${place}?`, a: `${say(meat)}.` }] : []),
    ...(veg.length ? [{ q: `What is the sabzi rate in ${place}?`, a: `${say(veg)}. The list carries only these three vegetables.` }] : []),
    { q: `Is this the DC rate list of ${place}?`, a: `Yes, for daily-use items: these are the notified rates of ${place} district, as printed in the daily table of the ${PUNJAB_ISSUER}. It is not the DC valuation table for property.` },
    { q: 'What if a shop charges more?', a: 'Overcharging in Punjab can be reported on 0800-02345 or in the Qeemat Punjab app.' },
  ]
  const share = `${place} ki sarkari rate list (${day.date}): ${lead.join(', ')}. Poori list: ${absoluteUrl(href)}?utm_source=whatsapp&utm_medium=share&utm_campaign=price`
  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: '/' },
            { name: 'Prices', url: '/prices' },
            { name: 'Punjab rate list', url: PUNJAB_LIST_PATH },
            { name: place, url: href },
          ]),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: `Rate list ${place}`, url: absoluteUrl(href), dateModified: date, isBasedOn: PUNJAB_SOURCE_URL },
          faqJsonLd(faqs),
        ]}
      />
      <section className="border-b border-border bg-surface py-6 md:py-9">
        <div className="container-wide flex max-w-[960px] flex-col gap-3">
          <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
            <Link href="/" className="hover:underline">Home</Link> › <Link href="/prices" className="hover:underline">Prices</Link> › <Link href={PUNJAB_LIST_PATH} className="hover:underline">Punjab rate list</Link> › {place}
          </nav>
          <h1 className="font-display text-[clamp(1.7rem,1.3rem+1.8vw,2.6rem)] font-extrabold leading-tight">Rate list {place}{day.today ? ' today' : ''}, {long}</h1>
          <p><strong>{lead.join(', ')}</strong> in {place}, on the government list of {long}. All {items.length} items are below, next to the middle price of Punjab.</p>
          <div>
            <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-xl bg-whatsapp px-4 font-semibold text-white">Share on WhatsApp</a>
          </div>
        </div>
      </section>
      <div className="container-wide mt-6 max-w-[960px] space-y-9">
        <section aria-labelledby="list">
          <h2 id="list" className="font-display text-2xl font-bold">Government rate list, {place} district</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full border-collapse text-start text-sm">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  {['Item', place, 'Punjab middle'].map((h) => <th key={h} scope="col" className="p-3 text-start font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.item.key} className="border-b border-border last:border-0">
                    <th scope="row" className="p-3 text-start font-semibold">
                      {i.item.name} <span lang="ur" className="font-normal text-fg-muted">({i.item.nameUr})</span>
                      <span className="block text-xs font-normal text-fg-muted">{i.item.unit}</span>
                    </th>
                    <td className="whitespace-nowrap p-3 font-bold tabular-nums">{rs(i.price)}</td>
                    <td className="whitespace-nowrap p-3 tabular-nums text-fg-muted">{rs(i.median)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fg-muted">
            Source: <a href={PUNJAB_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="underline">{PUNJAB_ISSUER}</a>, notified rates of {long}. We work out the middle price: half of Punjab&apos;s districts are above it and half below.
          </p>
        </section>
        <DistrictHistory place={place} days={days} />
        {cheaper.length || dearer.length ? (
          <section aria-labelledby="gap">
            <h2 id="gap" className="font-display text-2xl font-bold">What costs less or more in {place}</h2>
            {cheaper.length ? <p className="mt-2"><strong>Cheaper than most of Punjab:</strong> {list(cheaper)}.</p> : null}
            {dearer.length ? <p className="mt-2"><strong>Dearer than most of Punjab:</strong> {list(dearer)}.</p> : null}
            <p className="mt-2 text-sm text-fg-muted">The Punjab middle price is in brackets. Gaps under 5% are left out.</p>
          </section>
        ) : null}
        {near.length ? (
          <section aria-labelledby="near">
            <h2 id="near" className="font-display text-2xl font-bold">{place} and its neighbours in {row.division} division</h2>
            <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-border text-fg-muted">
                    <th scope="col" className="p-3 text-start font-medium">Item</th>
                    {[row, ...near].map((r) => <th key={r.district} scope="col" className="p-3 text-start font-medium">{r.district}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => (
                    <tr key={i.item.key} className="border-b border-border last:border-0">
                      <th scope="row" className="p-3 text-start font-semibold">{i.item.name}</th>
                      {[row, ...near].map((r) => <td key={r.district} className="p-3 tabular-nums">{r.prices[i.item.key]?.toLocaleString('en-US') ?? '—'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
        <section aria-labelledby="complain">
          <h2 id="complain" className="font-display text-2xl font-bold">If a shop charges more</h2>
          <p className="mt-1">Call <a href="tel:080002345" className="font-semibold underline">0800-02345</a> or use the Qeemat Punjab app. Note the shop&apos;s name, the item, the price and the time.</p>
        </section>
        <section aria-labelledby="more">
          <h2 id="more" className="font-display text-2xl font-bold">More price lists</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[
              [PUNJAB_LIST_PATH, 'All Punjab districts'],
              ...DISTRICT_PAGES.filter((d) => d !== place).map((d) => [districtPageHref(d), `${d} rate list`]),
              ['/prices/rate-list/lahore', 'Lahore rate list'],
              [ROTI_NAAN_PATH, 'Roti and naan price'],
              ['/prices/grocery-price-list', 'Pakistan grocery price list'],
            ].map(([h, label]) => <li key={h}><Link href={h!} className="chip">{label}</Link></li>)}
          </ul>
        </section>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
