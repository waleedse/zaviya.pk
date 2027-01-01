import Link from 'next/link'
import { Flame } from 'lucide-react'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { PageHero } from '@/components/layout/PageHero'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { cityHref, pricedCities } from '@/lib/appliances/cities'
import { priceDay, type ApplianceView } from '@/lib/appliances/logic'
import {
  CYLINDER_KG, cylinderCost, HISTORY, LPG_CSV_PATH, LPG_PATH, LPG_UPDATED, monthLabel, OGRA_LIST_URL, ograNoticeUrl, perKg, PRODUCER, PSO_CITIES, PSO_LPG, PSO_URL, SNGPL_LPG,
} from '@/lib/lpg-price'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd, organizationId } from '@/lib/seo'

const MARKET_KG = 11.67
const whole = (n: number) => `Rs ${Math.round(n).toLocaleString('en-US')}`
const paisa = (n: number) => `Rs ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const dayLabel = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const last = HISTORY[HISTORY.length - 1]!
const first = HISTORY[0]!
const high = HISTORY.reduce((a, b) => (b.consumer > a.consumer ? b : a))
const low = HISTORY.reduce((a, b) => (b.consumer < a.consumer ? b : a))

/** The day PBS collected the prices, only when the survey prints it (never the day we read it). The page is as new as its newest figure. */
const surveyDay = (m: ApplianceView | null) => {
  const d = m ? priceDay({ specs: m.specs, priceUpdatedAt: undefined })?.slice(0, 10) : undefined
  return d && /^\d{4}-\d\d-\d\d$/.test(d) ? d : undefined
}
const updatedOn = (m: ApplianceView | null) => [LPG_UPDATED, surveyDay(m) ?? ''].sort().at(-1)!

export function lpgMetadata(market: ApplianceView | null) {
  return buildPageMetadata({
    locale: 'en',
    title: 'LPG Price in Pakistan Today: Per Kg and 11.8 kg Cylinder',
    description: `PSO lists LPG at ${paisa(PSO_LPG.perKg)} per kg, about ${whole(cylinderCost(PSO_LPG.perKg))} for an 11.8 kg cylinder.${market?.pricePkr ? ` Market average: ${whole(market.pricePkr)}.` : ''} City prices and OGRA rates since 2023.`,
    enPath: LPG_PATH,
    absoluteTitle: true,
    modifiedTime: `${updatedOn(market)}T00:00:00+05:00`,
  })
}

/** OGRA's monthly maximum: it holds for the month, so the line is drawn as steps. */
function OgraChart() {
  const [w, h, l, r, t, b] = [720, 260, 46, 60, 14, 26]
  const top = 350
  const x = (i: number) => Math.round((l + (i / HISTORY.length) * (w - l - r)) * 10) / 10
  const y = (v: number) => Math.round((t + (1 - v / top) * (h - t - b)) * 10) / 10
  const d = HISTORY.map((m, i) => (i ? `H${x(i)}V${y(perKg(m))}` : `M${x(0)} ${y(perKg(m))}`)).join('') + `H${w - r}`
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`OGRA maximum LPG price per kg, ${monthLabel(first.month)} to ${monthLabel(last.month)}. The figures are in the table below.`}>
        {[0, 100, 200, 300].map((v) => (
          <g key={v}>
            <line x1={l} x2={w - r} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth="1" />
            <text x={l - 6} y={y(v) + 4} textAnchor="end" className="fill-fg-muted text-[20px] sm:text-[12px]">{v}</text>
          </g>
        ))}
        {HISTORY.map((m, i) => (m.month.endsWith('-01') ? <text key={m.month} x={x(i)} y={h - 8} className="fill-fg-muted text-[20px] sm:text-[12px]">{m.month.slice(0, 4)}</text> : null))}
        <path d={d} fill="none" stroke="#2a78d6" strokeWidth="2" strokeLinejoin="round" />
        <text x={w - r + 6} y={y(perKg(last)) + 4} className="fill-fg text-[20px] sm:text-[12px]">{Math.round(perKg(last))}</text>
      </svg>
      <figcaption className="mt-1 text-sm text-fg-muted">OGRA&apos;s maximum consumer price, rupees per kg, {monthLabel(first.month)} to {monthLabel(last.month)}.</figcaption>
    </figure>
  )
}

const th = 'py-2 pr-4'
const td = 'py-2 pr-4'

export function LpgPricePage({ market }: { market: ApplianceView | null }) {
  const cities = market ? pricedCities(market) : []
  const avg = market?.pricePkr ?? null
  const survey = surveyDay(market)
  const producer = PRODUCER[0]!
  const before = PRODUCER[1]!
  const producerStep = (producer.perTonne - before.perTonne) / 1000
  const years = [...new Set(HISTORY.map((m) => m.month.slice(0, 4)))].reverse()
  const faqs = [
    {
      q: 'What is the LPG price per kg in Pakistan today?',
      a: `Pakistan State Oil lists LPG at ${paisa(PSO_LPG.perKg)} per kg (read on ${dayLabel(PSO_LPG.readOn)}).${avg ? ` In the Pakistan Bureau of Statistics market survey${survey ? ` of ${dayLabel(survey)}` : ''}, the average works out at about ${whole(avg / MARKET_KG)} per kg.` : ''}`,
    },
    {
      q: 'How much is an 11.8 kg LPG cylinder?',
      a: `At the PSO rate, the gas in an 11.8 kg cylinder costs about ${whole(cylinderCost(PSO_LPG.perKg))}.${avg ? ` The market average for the 11.67 kg cylinder that the statistics bureau tracks is ${whole(avg)}.` : ''} A shop may add delivery.`,
    },
    {
      q: 'Does OGRA still set the LPG price?',
      a: `Not the price you pay. From 1 December 2026 OGRA notifies only the producer price. Its last maximum consumer price was ${paisa(perKg(last))} per kg, or ${paisa(last.cylinder)} per 11.8 kg cylinder, for ${monthLabel(last.month)}.`,
    },
    {
      q: 'LPG ka rate aaj kitna hai?',
      a: `PSO ka rate ${paisa(PSO_LPG.perKg)} fi kilo hai, yani 11.8 kilo ka cylinder taqreeban ${whole(cylinderCost(PSO_LPG.perKg))}.${avg ? ` Bazar mein cylinder ki ausat qeemat ${whole(avg)} hai.` : ''}`,
    },
  ]
  return (
    <div className="pb-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Prices', url: '/prices' }, { name: 'LPG price', url: LPG_PATH }]),
          faqJsonLd(faqs),
          {
            '@context': 'https://schema.org',
            '@type': 'Dataset',
            name: `OGRA maximum LPG price in Pakistan, ${monthLabel(first.month)} to ${monthLabel(last.month)}`,
            description: 'Maximum LPG consumer price per kg and per 11.8 kg cylinder for each month, with the producer price and a link to each OGRA notice.',
            url: absoluteUrl(LPG_PATH),
            isAccessibleForFree: true,
            license: 'https://creativecommons.org/licenses/by/4.0/',
            creator: { '@type': 'Organization', '@id': organizationId(), name: 'Zaviya', url: absoluteUrl('/about') },
            isBasedOn: OGRA_LIST_URL,
            temporalCoverage: `${first.month}/${last.month}`,
            spatialCoverage: 'Pakistan',
            distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: absoluteUrl(LPG_CSV_PATH) }],
          },
        ]}
      />
      <PageHero
        title="LPG price in Pakistan today"
        description={`Pakistan State Oil lists LPG at ${paisa(PSO_LPG.perKg)} per kg, so the gas in an 11.8 kg cylinder costs about ${whole(cylinderCost(PSO_LPG.perKg))}.${avg ? ` In the markets the average cylinder is ${whole(avg)}.` : ''} OGRA stopped fixing the consumer price on 1 December 2026.`}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Prices', href: '/prices' }, { label: 'LPG price' }]}
        icon={Flame}
        color="#c2410c"
      />
      <div className="container-wide max-w-[860px] space-y-8 pt-8">
        <DeskLine date={updatedOn(market)} source="PSO, OGRA and Pakistan Bureau of Statistics figures" />
        <section>
          <h2 className="font-display text-h2 font-extrabold">LPG rate per kg and per cylinder</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className={th}>Price</th>
                  <th className={th}>Per kg</th>
                  <th className={th}>Cylinder</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                <tr className="border-b border-border">
                  <td className={td}><a href={PSO_URL} rel="noopener" className="underline">Pakistan State Oil</a></td>
                  <td className={`${td} font-semibold`}>{paisa(PSO_LPG.perKg)}</td>
                  <td className={td}>about {whole(cylinderCost(PSO_LPG.perKg))} (11.8 kg)</td>
                  <td className="py-2">read {dayLabel(PSO_LPG.readOn)}</td>
                </tr>
                {avg ? (
                  <tr className="border-b border-border">
                    <td className={td}><a href={market!.officialUrl} rel="noopener nofollow" className="underline">Market average, 17 cities</a></td>
                    <td className={`${td} font-semibold`}>about {whole(avg / MARKET_KG)}</td>
                    <td className={td}>{whole(avg)} (11.67 kg)</td>
                    <td className="py-2">{survey ? `survey of ${dayLabel(survey)}` : 'latest weekly survey'}</td>
                  </tr>
                ) : null}
                <tr className="border-b border-border">
                  <td className={td}><a href={SNGPL_LPG.url} rel="noopener nofollow" className="underline">Sui Northern (SNGPL) refill</a></td>
                  <td className={`${td} font-semibold`}>{paisa(SNGPL_LPG.perKg)}</td>
                  <td className={td}>{whole(cylinderCost(SNGPL_LPG.perKg))} (11.8 kg)</td>
                  <td className="py-2">reported {dayLabel(SNGPL_LPG.asOf)}</td>
                </tr>
                <tr className="border-b border-border">
                  <td className={td}><a href={ograNoticeUrl(last.noticeId)} rel="noopener" className="underline">Last OGRA maximum</a></td>
                  <td className={`${td} font-semibold`}>{paisa(perKg(last))}</td>
                  <td className={td}>{paisa(last.cylinder)} (11.8 kg)</td>
                  <td className="py-2">{monthLabel(last.month)}, ended</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-fg-muted">PSO shows no start date beside its rate. The cylinder cost at the PSO rate and the market price per kg are our arithmetic; delivery is not included. A new Sui Northern cylinder also needs a deposit of {whole(SNGPL_LPG.deposit)}.</p>
        </section>

        {cities.length > 0 ? (
          <section>
            <h2 className="font-display text-h2 font-extrabold">LPG cylinder price in Karachi, Lahore, Islamabad and other cities</h2>
            <p className="mt-1">Market prices of the 11.67 kg cylinder{survey ? `, collected on ${dayLabel(survey)}` : ''} by the Pakistan Bureau of Statistics. It is cheapest in {cities[0]!.city} ({whole(cities[0]!.avg)}) and costliest in {cities.at(-1)!.city} ({whole(cities.at(-1)!.avg)}).</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-fg-muted">
                    <th className={th}>City</th>
                    <th className={th}>Average cylinder</th>
                    <th className={th}>Per kg, about</th>
                    <th className="py-2">Lowest to highest</th>
                  </tr>
                </thead>
                <tbody>
                  {cities.map((c) => (
                    <tr key={c.city} className="border-b border-border tabular-nums">
                      <td className={td}><Link href={cityHref(market!, c.city)} className="underline">{c.city}</Link></td>
                      <td className={`${td} font-semibold`}>{whole(c.avg)}</td>
                      <td className={td}>{whole(c.avg / MARKET_KG)}</td>
                      <td className="py-2">{c.min && c.max ? (c.min === c.max ? whole(c.min) : `${whole(c.min)} to ${whole(c.max)}`) : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        <section>
          <h2 className="font-display text-h2 font-extrabold">PSO rates by city</h2>
          <p className="mt-1">
            <a href={PSO_CITIES.url} rel="noopener nofollow" className="underline">{PSO_CITIES.source}</a> reported these PSO rates for {dayLabel(PSO_CITIES.asOf)}. The Karachi figure is the one PSO shows on its own site.
          </p>
          <ul className="mt-2 space-y-1">
            {PSO_CITIES.rows.map((c) => (
              <li key={c.city}><b>{c.city}</b>: {paisa(c.perKg)} per kg, about {whole(cylinderCost(c.perKg))} for {CYLINDER_KG} kg</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-h2 font-extrabold">LPG price in {monthLabel(producer.month)}</h2>
          <p className="mt-1">
            OGRA {producerStep < 0 ? 'cut' : 'raised'} the producer price to {paisa(producer.perTonne)} per tonne from 1 {monthLabel(producer.month)}, {paisa(Math.abs(producerStep))} per kg {producerStep < 0 ? 'less' : 'more'} than in {monthLabel(before.month)} (<a href={ograNoticeUrl(producer.noticeId)} rel="noopener" className="underline">OGRA notice</a>). That is what producers get, before levy, duties and taxes, so it is not a shop rate. PSO still listed {paisa(PSO_LPG.perKg)} per kg when we looked on {dayLabel(PSO_LPG.readOn)}.
          </p>
        </section>

        <section>
          <h2 className="font-display text-h2 font-extrabold">What changed in December 2026</h2>
          <p className="mt-1">
            Until November, OGRA announced a maximum price for the whole country every month. Under the new LPG policy it notifies only what producers get (<a href={ograNoticeUrl(PRODUCER.at(-1)!.noticeId)} rel="noopener" className="underline">first notice, {monthLabel(PRODUCER.at(-1)!.month)}</a>). State companies such as PSO publish their own rates, <a href="https://www.dawn.com/news/2041956" rel="noopener nofollow" className="underline">Dawn reported</a> when the cabinet approved the policy in November.
          </p>
          <p className="mt-2">
            Shops were already charging more than the official maximum. On 1 November the official rate was {paisa(perKg(last))} per kg while the open market charged up to Rs 630, according to <a href="https://www.dawn.com/news/2041321" rel="noopener nofollow" className="underline">Dawn</a>.
          </p>
        </section>

        <section>
          <h2 className="font-display text-h2 font-extrabold">LPG price history, month by month</h2>
          <p className="mt-1">
            OGRA&apos;s highest maximum in this period was {paisa(perKg(high))} per kg in {monthLabel(high.month)}; the lowest was {paisa(perKg(low))} in {monthLabel(low.month)}.
          </p>
          <OgraChart />
          {years.map((yr) => (
            <details key={yr} open={yr === years[0]} className="mt-3 border-b border-border pb-3">
              <summary className="cursor-pointer font-display text-lg font-bold">OGRA LPG price in {yr}</summary>
              <div className="overflow-x-auto">
                <table className="mt-2 w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-fg-muted">
                      <th className={th}>Month</th>
                      <th className={th}>Rs per kg</th>
                      <th className={th}>Change</th>
                      <th className={th}>11.8 kg cylinder</th>
                      <th className="py-2">Notice</th>
                    </tr>
                  </thead>
                  <tbody>
                    {HISTORY.map((m, i) => ({ m, p: HISTORY[i - 1] })).filter((x) => x.m.month.startsWith(yr)).reverse().map(({ m, p }) => {
                      const diff = p ? perKg(m) - perKg(p) : null
                      return (
                        <tr key={m.month} className="border-b border-border tabular-nums">
                          <td className={td}>{monthLabel(m.month)}</td>
                          <td className={`${td} font-semibold`}>{perKg(m).toFixed(2)}</td>
                          <td className={td}>{diff === null ? '' : `${diff > 0 ? '+' : ''}${diff.toFixed(2)}`}</td>
                          <td className={td}>{m.cylinder.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                          <td className="py-2"><a href={ograNoticeUrl(m.noticeId)} rel="noopener" className="underline">PDF</a></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
          <p className="mt-3">
            <a href={LPG_CSV_PATH} className="font-bold underline">Download the LPG price history (CSV)</a>. Free to use under{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" className="underline">CC BY 4.0</a>; please credit Zaviya with a link to this page. We read the figures from the {HISTORY.length} notices on <a href={OGRA_LIST_URL} rel="noopener" className="underline">OGRA&apos;s website</a>.
          </p>
        </section>
        <FAQAccordion faqs={faqs} locale="en" />
        <p className="flex flex-wrap gap-4">
          <Link href="/petrol-price-today-pakistan" className="font-bold underline">Petrol price today</Link>
          <Link href="/petrol-price-today-pakistan/history" className="font-bold underline">Petrol price history</Link>
          <Link href="/kerosene-oil-price-in-pakistan" className="font-bold underline">Kerosene oil price</Link>
          <Link href="/prices" className="font-bold underline">All prices in Pakistan</Link>
        </p>
      </div>
    </div>
  )
}
