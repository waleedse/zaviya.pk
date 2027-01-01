import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { KEROSENE, KEROSENE_LEVY, KEROSENE_LIST, KEROSENE_PATH, KEROSENE_READ_ON, keroseneOn, LDO, money } from '@/lib/kerosene-price'
import { parseLocale } from '@/lib/locale'
import { longDay } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { pktDate } from '@/lib/web-stories'

export const revalidate = 1800

const moved = (now: number, before: number) => {
  const d = Math.round((now - before) * 100) / 100
  return d === 0 ? 'the same as the week before' : `${money(Math.abs(d))} ${d < 0 ? 'less' : 'more'} than the week before`
}

export async function generateMetadata() {
  const { now, next } = keroseneOn(pktDate(new Date()))
  return buildPageMetadata({
    locale: 'en',
    title: `Kerosene Oil Price in Pakistan Today: ${money(now.max)} per Litre`,
    description: next
      ? `Kerosene oil (mitti ka tel) is ${money(now.max)} a litre and becomes ${money(next.max)} from ${longDay(next.from)}. OGRA's official weekly price, with every change since September 2026.`
      : `Kerosene oil (mitti ka tel) is ${money(now.max)} a litre from ${longDay(now.from)}. OGRA's official weekly price, with every change since September 2026.`,
    enPath: KEROSENE_PATH,
    absoluteTitle: true,
  })
}

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} rel="noopener nofollow" className="underline">
    {children}
  </a>
)

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), KEROSENE_PATH)
  const today = pktDate(new Date())
  const { now, before, next, weekOver } = keroseneOn(today)
  const latest = next ?? now
  const top = KEROSENE.reduce((a, b) => (b.max > a.max ? b : a))
  const faqs = [
    { q: 'What is the kerosene oil price in Pakistan today?', a: `${money(now.max)} per litre, in force from ${longDay(now.from)}. This is the maximum ex-depot price set by OGRA.${next ? ` From ${longDay(next.from)} it is ${money(next.max)}.` : ''}` },
    { q: 'When does the kerosene price change?', a: 'OGRA issues a new kerosene price every week, in force from Saturday. Petrol and diesel now change on other days too.' },
    { q: 'What is the price of 5 litres of kerosene oil?', a: `${money(now.max * 5)} at the official price of ${money(now.max)} per litre.` },
    { q: 'Is the kerosene price the same in Karachi, Lahore and Peshawar?', a: 'OGRA sets one maximum price for 23 depots across the country. Far from those depots, oil companies may add the cost of transport.' },
    { q: 'Why does my shop charge more for kerosene?', a: 'The OGRA price is for sale from the depot. The notice shows no dealer commission, so a shop adds its own margin and transport.' },
    { q: 'Mitti ka tel kitne ka litre hai?', a: `Sarkari qeemat ${money(now.max)} fi litre hai${next ? `, aur ${longDay(next.from)} se ${money(next.max)}` : ''}. Dukaan par is se zyada ho sakti hai.` },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Kerosene oil price', url: KEROSENE_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Kerosene oil price in Pakistan today</h1>
          <p className="max-w-[720px] text-lg">
            Kerosene oil (mitti ka tel) is <strong>{money(now.max)} per litre</strong>, in force from {longDay(now.from)}
            {before ? `. That is ${moved(now.max, before.max)}` : ''}.
          </p>
          {next && (
            <p className="max-w-[720px] rounded-2xl bg-surface-2 p-4 text-lg">
              From {longDay(next.from)}: <strong>{money(next.max)} per litre</strong>, {moved(next.max, now.max)}. OGRA has already issued the notice.
            </p>
          )}
          {weekOver && <p className="max-w-[720px] rounded-2xl bg-surface-2 p-4">A newer weekly notice may be out. Check OGRA&apos;s list below before you buy in bulk.</p>}
          <DeskLine date={KEROSENE_READ_ON} source="OGRA's weekly kerosene notices" />
          <WhatsAppShare fact={`Mitti ka tel: ${money(latest.max)} fi litre, ${longDay(latest.from)} se. Har hafte ki sarkari qeemat:`} path={KEROSENE_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Kerosene price by quantity</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">Quantity</th>
                  <th className="py-2 pe-4 text-end">{next ? 'Today' : 'Official price'}</th>
                  {next && <th className="py-2 text-end">From {longDay(next.from)}</th>}
                </tr>
              </thead>
              <tbody>
                {[1, 5, 10, 20, 200].map((q) => (
                  <tr key={q} className="border-b border-border">
                    <td className="py-2 pe-4 font-semibold">{q === 1 ? '1 litre' : q === 200 ? '200 litres (drum)' : `${q} litres`}</td>
                    <td className="py-2 pe-4 text-end tabular-nums">{money(now.max * q)}</td>
                    {next && <td className="py-2 text-end tabular-nums">{money(next.max * q)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Is this the price at the shop?</h2>
          <p className="mt-2">
            Not always. OGRA sets the maximum price at which oil companies sell kerosene from 23 depots. A shop adds its own margin and transport, so expect to pay more. In far areas of Balochistan, Azad Kashmir and the north, companies may also add extra freight.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Kerosene oil price history, week by week</h2>
          <p className="mt-2">
            The highest price in this list is {money(top.max)}, from {longDay(top.from)}. The latest notice is {money(Math.abs(latest.max - top.max))} below that.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pe-4 text-start">In force from</th>
                  <th className="py-2 pe-4 text-end">Rs per litre</th>
                  <th className="py-2 pe-4 text-end">Change</th>
                  <th className="py-2 text-end">Notice</th>
                </tr>
              </thead>
              <tbody>
                {KEROSENE.map((k, i) => {
                  const p = KEROSENE[i + 1]
                  const d = p ? k.max - p.max : null
                  return (
                    <tr key={k.from} className="border-b border-border">
                      <td className="py-2 pe-4 font-semibold">{longDay(k.from)}</td>
                      <td className="py-2 pe-4 text-end tabular-nums">{k.max.toFixed(2)}</td>
                      <td className="py-2 pe-4 text-end tabular-nums">{d == null ? '' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}`}</td>
                      <td className="py-2 text-end">
                        <Out href={k.url}>OGRA</Out>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">What is inside the price</h2>
          <p className="mt-2">
            In the notice for {longDay(latest.from)}, the {money(latest.max)} is made of a prescribed price of {money(latest.prescribed)} and {money(latest.freight)} for inland freight. The prescribed price includes a petroleum levy of {money(KEROSENE_LEVY)}. The sales tax column is empty.
          </p>
          <p className="mt-3 text-sm text-fg-muted">
            Source: <Out href={KEROSENE_LIST}>OGRA kerosene price notices</Out>, read on {longDay(KEROSENE_READ_ON)}.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Light diesel oil price</h2>
          <p className="mt-2">
            Pakistan State Oil lists light diesel oil (LDO) at {money(LDO.price)} per litre, effective {longDay(LDO.from)}. Source: <Out href={LDO.url}>PSO fuel prices</Out>, read on {longDay(KEROSENE_READ_ON)}.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Aasan alfaaz mein</h2>
          <p className="mt-2">
            Mitti ke tel ki sarkari qeemat {money(now.max)} fi litre hai{next ? `. ${longDay(next.from)} se yeh ${money(next.max)} ho jayegi` : ''}. OGRA har hafte nayi qeemat deta hai jo Saturday se lagti hai. Dukaandar apna munafa aur kiraya jorta hai, is liye dukaan par tel mehnga mil sakta hai.
          </p>
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/petrol-price-today-pakistan" className="font-bold underline">
            Petrol and diesel price today
          </Link>
          {' · '}
          <Link href="/lpg-price-today-pakistan" className="font-bold underline">
            LPG price per kg
          </Link>
          {' · '}
          <Link href="/prices/lpg-fuel-household/firewood-price" className="font-bold underline">
            Firewood price in Pakistan
          </Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
