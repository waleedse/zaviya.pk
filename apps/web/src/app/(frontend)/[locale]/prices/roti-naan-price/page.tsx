import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { parseLocale } from '@/lib/locale'
import { getOfficialRates } from '@/lib/official-rates-data'
import { currentBreadList, gramsText, rotiByDistrict, LAHORE_LISTS_URL, LAHORE_ROTI_HISTORY, LAHORE_TANDOOR, per100g, RAWALPINDI, ROTI_NAAN_PATH, ROTI_NAAN_UPDATED, type BreadList } from '@/lib/roti-naan'
import { PUNJAB_LIST_PATH, PUNJAB_SOURCE_URL } from '@/lib/punjab-rates'
import { getPunjabRates } from '@/lib/punjab-rates-data'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 1800

// not rendered at build: the database is not reachable there
export async function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ locale: string }> }

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' })

async function load() {
  const [lahore, karachi, punjab] = await Promise.all([getOfficialRates('lahore'), getOfficialRates('karachi'), getPunjabRates()])
  return { lahore: currentBreadList('Lahore', lahore), karachi: currentBreadList('Karachi', karachi), punjab: { date: punjab.date, ...rotiByDistrict(punjab.rows) } }
}
const roti = (l: BreadList) => l.rates.find((r) => /roti|chapati/i.test(r.name))
const naan = (l: BreadList) => l.rates.find((r) => /naan/i.test(r.name))

export async function generateMetadata({ params }: Params) {
  const { lahore, karachi } = await load()
  const n = naan(karachi)
  return buildPageMetadata({
    locale: parseLocale((await params).locale),
    title: 'Roti and Naan Price in Lahore and Karachi Today (2026)',
    description: `Official roti price in Lahore: Rs ${roti(lahore)?.price} for 100 g. Karachi: chapati Rs ${roti(karachi)?.price}${n ? `, naan from Rs ${n.price}` : ''} by weight. The notices, what tandoors really charge and where to complain.`,
    enPath: ROTI_NAAN_PATH,
    absoluteTitle: true,
  })
}

const Rates = ({ l }: { l: BreadList }) => (
  <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
    <table className="w-full border-collapse text-start text-sm">
      <thead>
        <tr className="border-b border-border text-fg-muted">
          {['Bread', 'Weight', 'Official price', 'Per 100 g'].map((h) => (
            <th key={h} scope="col" className="p-3 text-start font-medium">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {l.rates.map((r) => (
          <tr key={`${r.name}-${r.grams[0]}`} className="border-b border-border last:border-0">
            <th scope="row" className="p-3 text-start font-semibold">
              {r.name} <span lang="ur" dir="rtl" className="block font-normal text-fg-muted">{r.nameUr}</span>
            </th>
            <td className="p-3 tabular-nums">{gramsText(r.grams)}</td>
            <td className="p-3 font-bold tabular-nums">Rs {r.price}</td>
            <td className="p-3 tabular-nums">{per100g(r)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const Source = ({ l }: { l: BreadList }) => (
  <p className="mt-2 text-sm text-fg-muted">
    Source: <a href={l.sourceUrl} target="_blank" rel="noopener" className="underline">{l.issuer}</a>, notice of {day(l.date)}{l.ref ? `, No. ${l.ref}` : ''}. It is the newest one on the official site.
  </p>
)

export default async function RotiNaanPage({ params }: Params) {
  const locale = parseLocale((await params).locale)
  if (locale === 'ur') notFound()
  const { lahore, karachi, punjab } = await load()
  const [lr, kr, kn] = [roti(lahore), roti(karachi), naan(karachi)]
  if (!lr || !kr || !kn) notFound()
  const naanLahore = naan(lahore)
  const extra = (LAHORE_TANDOOR.roti - lr.price) * 10
  const first = LAHORE_ROTI_HISTORY[LAHORE_ROTI_HISTORY.length - 1]!
  const share = `Roti ka sarkari rate: Lahore Rs ${lr.price} (${gramsText(lr.grams)}), Karachi chapati Rs ${kr.price}, naan Rs ${kn.price} (${gramsText(kn.grams)}). Poori list: ${absoluteUrl(ROTI_NAAN_PATH)}?utm_source=whatsapp&utm_medium=share&utm_campaign=price`
  const faqs = [
    { q: 'What is the roti price in Lahore today?', a: `The official price is Rs ${lr.price} for a ${gramsText(lr.grams)} tandoori roti, on the ${lahore.issuer} list of ${day(lahore.date)}. Many tandoors charge Rs ${LAHORE_TANDOOR.roti}, ${LAHORE_TANDOOR.source} reported on ${day(LAHORE_TANDOOR.date)}.` },
    { q: 'What is the roti rate in Punjab today?', a: `Rs ${punjab.usual} in ${punjab.usualCount} of ${punjab.total} districts, on the government list of ${day(punjab.date)}.${punjab.other.length ? ` ${punjab.other.map((o) => `${o.district} has Rs ${o.price}`).join(', ')}.` : ''}` },
    { q: 'What is the naan price in Lahore?', a: naanLahore ? `Rs ${naanLahore.price} for ${gramsText(naanLahore.grams)}, on the list of ${day(lahore.date)}.` : `The list of ${day(lahore.date)} names a 120 g naan but leaves its price empty. Tandoors were charging Rs ${LAHORE_TANDOOR.naan} in late October 2026, up from Rs ${LAHORE_TANDOOR.naanBefore}.` },
    { q: 'What is the naan price in Karachi?', a: `${karachi.rates.filter((r) => /naan/i.test(r.name)).map((r) => `Rs ${r.price} for ${gramsText(r.grams)}`).join(', ')}. A ${gramsText(kr.grams)} chapati is Rs ${kr.price}. The Commissioner's list has been in force since ${day(karachi.date)}.` },
    { q: 'Where can I complain if a tandoor charges more?', a: 'In Lahore call 0800-02345 or use the Qeemat Punjab app; both are printed on the notice. In Karachi call the toll-free number 1299 printed on the Commissioner\'s list.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: '/' },
            { name: 'Prices', url: '/prices' },
            { name: 'Roti and naan price', url: ROTI_NAAN_PATH },
          ]),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Roti and naan price in Lahore and Karachi', url: absoluteUrl(ROTI_NAAN_PATH), dateModified: ROTI_NAAN_UPDATED },
          faqJsonLd(faqs),
        ]}
      />
      <section className="border-b border-border bg-surface py-6 md:py-9">
        <div className="container-wide flex max-w-[960px] flex-col gap-3">
          <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
            <Link href="/" className="hover:underline">Home</Link> › <Link href="/prices" className="hover:underline">Prices</Link> › Roti and naan price
          </nav>
          <h1 className="font-display text-[clamp(1.7rem,1.3rem+1.8vw,2.6rem)] font-extrabold leading-tight">Roti and naan price in Lahore and Karachi</h1>
          <p>
            The official roti price in Lahore is <strong>Rs {lr.price}</strong> for {gramsText(lr.grams)}. In Karachi a {gramsText(kr.grams)} chapati is <strong>Rs {kr.price}</strong> and a {gramsText(kn.grams)} naan is <strong>Rs {kn.price}</strong>. Tandoors often charge more.
          </p>
          <p lang="ur" dir="rtl">لاہور میں 100 گرام روٹی کی سرکاری قیمت {lr.price} روپے، کراچی میں چپاتی {kr.price} روپے اور نان {kn.price} روپے ہے۔</p>
          <p className="text-sm text-fg-muted">Checked on the official sites: <time dateTime={ROTI_NAAN_UPDATED}>{day(ROTI_NAAN_UPDATED)}</time></p>
          <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center self-start rounded-xl bg-whatsapp px-4 font-semibold text-white">Share on WhatsApp</a>
        </div>
      </section>

      <div className="container-wide mt-6 max-w-[960px] space-y-9">
        <section aria-labelledby="lahore">
          <h2 id="lahore" className="font-display text-2xl font-bold">Roti price in Lahore</h2>
          <Rates l={lahore} />
          <Source l={lahore} />
          {naanLahore ? null : <p className="mt-2">The same notice has a line for a 120 g naan, but its price is left empty, so Lahore has no printed official naan price.</p>}
          <h3 className="mt-5 font-display text-lg font-bold">What tandoors charge</h3>
          <p className="mt-1">
            Roti was selling for Rs {LAHORE_TANDOOR.roti} and naan for Rs {LAHORE_TANDOOR.naan} in Lahore, <a href={LAHORE_TANDOOR.url} target="_blank" rel="noopener" className="underline">{LAHORE_TANDOOR.source}</a> reported on {day(LAHORE_TANDOOR.date)}. Naan was Rs {LAHORE_TANDOOR.naanBefore} before. At that rate ten rotis cost Rs {LAHORE_TANDOOR.roti * 10}, which is Rs {extra} more than the official price.
          </p>
        </section>

        <section aria-labelledby="karachi">
          <h2 id="karachi" className="font-display text-2xl font-bold">Naan and chapati price in Karachi</h2>
          <Rates l={karachi} />
          <Source l={karachi} />
          <p className="mt-2">Karachi sets the naan price by weight. A tandoor that sells a lighter naan at the price of a heavier one is overcharging, so the weight matters as much as the price.</p>
        </section>

        <section aria-labelledby="history">
          <h2 id="history" className="font-display text-2xl font-bold">Lahore&apos;s official roti price since 2025</h2>
          <p className="mt-1">It has been Rs {first.price} on every list since {day(first.date)}. We read all the lists kept on the <a href={LAHORE_LISTS_URL} target="_blank" rel="noopener" className="underline">district&apos;s site</a>.</p>
          <ul className="mt-3 divide-y divide-border">
            {LAHORE_ROTI_HISTORY.map((h) => (
              <li key={h.date} className="flex justify-between gap-3 py-2"><span>{day(h.date)}</span><span className="font-semibold tabular-nums">Rs {h.price} (100 g)</span></li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="punjab">
          <h2 id="punjab" className="font-display text-2xl font-bold">Roti rate in Punjab, district by district</h2>
          <p className="mt-1">
            Roti is Rs {punjab.usual} in {punjab.usualCount} of {punjab.total} districts on the <a href={PUNJAB_SOURCE_URL} target="_blank" rel="noopener" className="underline">Punjab government&apos;s list</a> of {day(punjab.date)}.{punjab.other.length ? ` It is different in ${punjab.other.map((o) => `${o.district} (Rs ${o.price})`).join(', ')}.` : ''}
          </p>
          <p className="mt-2">
            In Rawalpindi the administration took naan off its list, <a href={RAWALPINDI.url} target="_blank" rel="noopener" className="underline">{RAWALPINDI.source}</a> reported on {day(RAWALPINDI.date)}. All other rates are on the <Link href={PUNJAB_LIST_PATH} className="font-semibold underline">Punjab rate list</Link>.
          </p>
        </section>

        <section aria-labelledby="complain">
          <h2 id="complain" className="font-display text-2xl font-bold">Where to complain about overcharging</h2>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            <li><strong>Lahore:</strong> call <a href="tel:080002345" className="underline">0800-02345</a> or use the Qeemat Punjab app.</li>
            <li><strong>Karachi:</strong> call <a href="tel:1299" className="underline">1299</a>. Tandoors must display the list.</li>
          </ul>
        </section>

        <section aria-labelledby="more">
          <h2 id="more" className="font-display text-2xl font-bold">Other official prices</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[
              [PUNJAB_LIST_PATH, 'Punjab rate list'],
              ['/prices/rate-list/lahore', 'Lahore rate list'],
              ['/prices/rate-list/karachi', 'Karachi rate list'],
              ['/prices/atta-rice/atta-20kg-price', 'Atta price 20 kg'],
              ['/prices/grocery-price-list', 'Grocery price list'],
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
