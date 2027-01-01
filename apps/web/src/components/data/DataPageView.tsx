import type { DataPageFull, Locale } from '@zaviya/shared'
import { FeaturedVideoCard } from '@/components/marketing/FeaturedVideoCard'
import { RateTable } from '@/components/data/RateTable'
import { RateChart } from '@/components/data/RateChart'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { ArticleCard } from '@/components/article/ArticleCard'
import { PageHero } from '@/components/layout/PageHero'
import { GoldCalculator } from '@/components/data/GoldCalculator'
import { TOOLS } from '@/components/home/tools'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { Coins, DollarSign, Fuel } from 'lucide-react'
import { SectionHeader } from '@/components/home/SectionHeader'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd, dataPageJsonLd, faqJsonLd } from '@/lib/seo'
import { formatChange, formatNumber, formatPktTime, todayPktDate } from '@/lib/format'
import { localePath, t } from '@/lib/i18n'
import { nextPetrol } from '@/lib/data-page-seo'

type Change = { date: string; label: string; href: string; value: number; change: number }

/** Litres to fill a typical tank: how Pakistanis feel a petrol change */
const TANKS = [
  { en: '70cc motorcycle', ur: '70 سی سی موٹر سائیکل', litres: 8 },
  { en: '125cc motorcycle', ur: '125 سی سی موٹر سائیکل', litres: 12 },
  { en: '660cc car (Alto)', ur: '660 سی سی گاڑی (آلٹو)', litres: 27 },
  { en: '1000cc car (Cultus)', ur: '1000 سی سی گاڑی (کلٹس)', litres: 35 },
  { en: '1300cc car (City, Corolla)', ur: '1300 سی سی گاڑی (سٹی، کرولا)', litres: 45 },
]

function dieselValue(table: DataPageFull['table']): number | undefined {
  const row = table.find((r) => /diesel|hsd/i.test(r.label))
  const v = row ? Object.values(row.values).find((x) => typeof x === 'number') : undefined
  return typeof v === 'number' ? v : undefined
}

/**
 * Plain-words summary of the petrol price built from our own change log (6 Dec 2026: GSC showed the petrol page
 * "Crawled - currently not indexed"; it was numbers only, with more nav text than content). Every figure comes
 * from `changes`, newest first; nothing is invented.
 */
function PetrolExplainer({ isUr, today, changes, diesel }: { isUr: boolean; today: number; changes: Change[]; diesel?: number }) {
  const last = changes[0]
  const oldest = changes[changes.length - 1]
  const since = Math.round((today - (oldest.value - oldest.change)) * 100) / 100
  const cutoff = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10)
  const in30 = changes.filter((c) => c.date >= cutoff).length
  const ups = changes.filter((c) => c.change > 0).length
  const downs = changes.length - ups
  const rs = (n: number) => `Rs ${formatNumber(Math.abs(n))}`
  const dir = (n: number, up: string, down: string) => (n > 0 ? up : down)
  return (
    <section className="mt-8 card-surface p-5 md:p-6">
      <SectionHeader title={isUr ? 'پیٹرول کی قیمت: آسان الفاظ میں' : 'Petrol price in Pakistan, explained'} />
      {isUr ? (
        <div className="space-y-3 text-[15px] leading-relaxed">
          <p>آج پاکستان میں پیٹرول (سپر) کی قیمت <strong>{rs(today)}</strong> فی لیٹر ہے{diesel ? <> اور ہائی اسپیڈ ڈیزل <strong>{rs(diesel)}</strong> فی لیٹر</> : null}۔ آخری تبدیلی {last.label} کو ہوئی، جب قیمت {rs(last.change)} {dir(last.change, 'بڑھی', 'کم ہوئی')}۔</p>
          <p>{oldest.label} سے اب تک قیمت {changes.length} بار بدلی ({ups} بار اضافہ، {downs} بار کمی)، اور کل ملا کر {rs(since)} {dir(since, 'مہنگا', 'سستا')} ہوا۔ پچھلے 30 دن میں {in30} بار تبدیلی آئی۔</p>
          <p> 2026 سے اوگرا حکومت کے نئے نظام کے تحت قیمت روزانہ طے کرتی ہے، اس لیے یہ کسی بھی دن بدل سکتی ہے۔ قیمت میں تیل کی اصل لاگت کے علاوہ پیٹرولیم لیوی، کسٹمز ڈیوٹی اور آئل کمپنیوں اور ڈیلرز کا مارجن شامل ہوتا ہے۔</p>
          <p>زاویہ یہ قیمت تب ہی بدلتا ہے جب کم از کم دو پاکستانی خبر رساں ادارے ایک ہی سرکاری قیمت رپورٹ کریں۔</p>
        </div>
      ) : (
        <div className="space-y-3 text-[15px] leading-relaxed">
          <p>Petrol (super) costs <strong>{rs(today)}</strong> per litre in Pakistan today{diesel ? <>, and high-speed diesel <strong>{rs(diesel)}</strong> per litre</> : null}. The last change came on {last.label}, when petrol went {dir(last.change, 'up', 'down')} by {rs(last.change)} a litre.</p>
          <p>Since {oldest.label} the price has changed {changes.length} times ({ups} increases, {downs} cuts) and is now {rs(since)} {dir(since, 'higher', 'lower')} a litre. In the last 30 days it changed {in30} times, so a price from last week may already be out of date.</p>
          <p>Since July 2026 the regulator OGRA sets the price of petrol and diesel daily under the government&apos;s new mechanism (<a href="https://www.dawn.com/news/2016227" className="underline" rel="noopener noreferrer" target="_blank">Dawn, 17 Jul 2026</a>), so it can change on any day. On top of the cost of the fuel itself, the price includes the petroleum levy, customs duty and the margins of oil marketing companies and petrol pump dealers.</p>
          <p>Zaviya updates this page only when at least two Pakistani news outlets report the same notified price.</p>
        </div>
      )}
    </section>
  )
}

/**
 * Plain-words summary for the gold and dollar pages, from our own change log (same reason as PetrolExplainer).
 * Gold: 24K per tola from the international spot price at the market dollar rate. Dollar: open-market selling rate.
 */
function MarketExplainer({ isUr, kind, changes }: { isUr: boolean; kind: 'gold' | 'usd'; changes: Change[] }) {
  const last = changes[0]
  const oldest = changes[changes.length - 1]
  const start = oldest.value - oldest.change
  const net = Math.round((last.value - start) * 100) / 100
  const pct = start ? Math.round((net / start) * 1000) / 10 : 0
  const cutoff = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10)
  const week = changes.filter((c) => c.date >= cutoff)
  const weekNet = Math.round(week.reduce((a, c) => a + c.change, 0) * 100) / 100
  const ups = changes.filter((c) => c.change > 0).length
  const rs = (n: number) => `Rs ${formatNumber(Math.abs(n))}`
  const gold = kind === 'gold'
  if (isUr) {
    return (
      <section className="mt-8 card-surface p-5 md:p-6">
        <SectionHeader title={gold ? 'سونے کا ریٹ: آسان الفاظ میں' : 'ڈالر کا ریٹ: آسان الفاظ میں'} />
        <div className="space-y-3 text-[15px] leading-relaxed">
          <p>{gold ? '24 قیراط سونا' : 'اوپن مارکیٹ میں ڈالر (فروخت)'} آج <strong>{rs(last.value)}</strong> {gold ? 'فی تولہ' : ''} ہے۔ {oldest.label} سے اب تک یہ {rs(net)} ({Math.abs(pct)}٪) {net >= 0 ? 'بڑھا' : 'کم ہوا'}؛ {changes.length} میں سے {ups} دن اضافہ ہوا۔ پچھلے 7 دن میں فرق {weekNet >= 0 ? '+' : '−'}{rs(weekNet)} رہا۔</p>
          <p>{gold ? 'یہ ریٹ آل پاکستان جیمز اینڈ جیولرز صرافہ ایسوسی ایشن (APGJSA) کا روزانہ ریٹ ہے، اور اگر تازہ ریٹ نہ ہو تو عالمی مارکیٹ میں سونے کی قیمت کو مارکیٹ ڈالر ریٹ پر روپے میں بدل کر زاویہ کا تخمینہ۔ آپ کا مقامی جیولر کچھ مختلف ریٹ بتا سکتا ہے، اور زیور پر بنوائی الگ لگتی ہے۔' : 'انٹربینک ریٹ بینکوں کے درمیان لین دین سے بنتا ہے اور اسٹیٹ بینک روزانہ اوسط شائع کرتا ہے؛ نقد ڈالر کا ریٹ ایکسچینج کمپنیاں طے کرتی ہیں اور یہ عموماً چند روپے زیادہ ہوتا ہے۔'}</p>
        </div>
      </section>
    )
  }
  return (
    <section className="mt-8 card-surface p-5 md:p-6">
      <SectionHeader title={gold ? 'Gold rate in Pakistan, explained' : 'Dollar rate in Pakistan, explained'} />
      <div className="space-y-3 text-[15px] leading-relaxed">
        <p>{gold ? '24K gold' : 'The US dollar (open market, selling)'} is <strong>{rs(last.value)}</strong>{gold ? ' per tola' : ''} in Pakistan today; it last changed on {last.label}. Since {oldest.label} it has moved {net >= 0 ? 'up' : 'down'} by {rs(net)} ({Math.abs(pct)}%), rising on {ups} of the {changes.length} days it changed. Over the last 7 days the net move is {weekNet >= 0 ? '+' : '−'}{rs(weekNet)}.</p>
        <p>{gold ? 'The headline is the daily rate of the All Pakistan Gems and Jewellers Sarafa Association (APGJSA) when we have a recent one; otherwise it is Zaviya&apos;s estimate from the international spot price of gold converted to rupees at the market dollar rate (1 tola = 11.66 grams). Your local jeweller may quote slightly differently, and jewellery adds making charges on top.' : 'Two dollar rates matter in Pakistan. The interbank rate comes from trading between banks, and the State Bank of Pakistan publishes its daily average. The open-market rate is what exchange companies charge for cash dollars, usually a few rupees higher. Importers and remittances follow the interbank rate; travellers and cash buyers pay the open-market rate.'}</p>
      </div>
    </section>
  )
}

export default function DataPageView({ locale, page, slug, pastDays = [], changes = [], nextReview }: { locale: Locale; page: DataPageFull; slug: string; pastDays?: { date: string; label: string; href: string }[]; changes?: Change[]; nextReview?: { href: string; label: string } }) {
  const d = t(locale)
  const isUr = locale === 'ur'
  const h = page.headline
  const ch = h ? formatChange(h.change, h.changePct, locale) : null
  const history = page.history[0]?.points ?? []

  const meta = page.key === 'gold' ? { icon: Coins, color: '#b45309' } : page.key === 'usd-pkr' ? { icon: DollarSign, color: '#1d4ed8' } : { icon: Fuel, color: '#dc2626' }
  const others = TOOLS.filter((tool) => tool.path !== `/${slug}`).slice(0, 6)

  return (
    <div className="pb-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: d.nav.home, url: localePath(locale, '/') },
            { name: page.title, url: isUr ? `/ur/${slug}` : `/${slug}` },
          ]),
          dataPageJsonLd(page, isUr ? `/ur/${slug}` : `/${slug}`, locale),
          ...(page.faqs.length ? [faqJsonLd(page.faqs)] : []),
        ]}
      />
      <PageHero
        title={page.title}
        description={page.intro}
        crumbs={[{ label: d.nav.home, href: localePath(locale, '/') }, { label: d.nav.rates }, { label: page.title }]}
        icon={meta.icon}
        color={meta.color}
        eyebrow={todayPktDate(locale)}
      />
      <div className="container-wide grid gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {nextReview && !isUr && (
            <p className="mb-4 rounded-2xl bg-surface-2 p-3 font-semibold">
              <Link href={nextReview.href} className="underline">
                Petrol price on {nextReview.label}: what we know
              </Link>
            </p>
          )}
          {h ? (
            <div className="overflow-hidden rounded-[22px] bg-ink text-ink-muted">
              <div className="flex flex-wrap items-end justify-between gap-6 p-6 md:p-8">
                <div>
                  <p className="text-sm font-semibold">{h.label}</p>
                  <p dir="ltr" className="mt-1 font-display text-[clamp(2.6rem,6vw,4.2rem)] font-extrabold leading-none text-white tabular-nums">
                    {formatNumber(h.value)}
                    <span className="ms-2 font-sans text-base font-medium text-ink-muted">{h.unit}</span>
                  </p>
                  {h.sarafa && (
                    <div className="mt-3 space-y-1 text-sm">
                      {h.sarafa.url && (
                        <p>
                          {isUr ? 'ماخذ: ' : 'Source: '}
                          <a href={h.sarafa.url} target="_blank" rel="noopener nofollow" className="font-semibold text-white underline">
                            {h.sarafa.outlet ?? (isUr ? 'خبر' : 'story')}
                          </a>
                        </p>
                      )}
                      {h.sarafa.spotEstimate ? (
                        <p dir="ltr" className="tabular-nums">
                          {isUr ? 'بین الاقوامی اسپاٹ تخمینہ' : 'International spot estimate'}: <span className="font-bold text-white">Rs {formatNumber(h.sarafa.spotEstimate)}</span>{' '}
                          {isUr ? '(ہر 30 منٹ بعد اپ ڈیٹ)' : '(updates every 30 min)'}
                        </p>
                      ) : null}
                    </div>
                  )}
                  {ch && (
                    <p
                      dir="ltr"
                      className={cn(
                        'mt-4 inline-flex rounded-full px-3 py-1.5 text-sm font-extrabold tabular-nums',
                        h.change === 0 ? 'bg-ink-line text-slate-300' : ch.up ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300',
                      )}
                    >
                      {h.change === 0 ? (isUr ? 'کوئی تبدیلی نہیں' : 'No change') : ch.text}
                    </p>
                  )}
                </div>
                <p className="text-sm">
                  {d.lastUpdated}
                  <br />
                  <span className="font-bold text-white">{formatPktTime(page.updatedAt, locale)} PKT</span>
                </p>
              </div>
              {history.length > 1 && (
                <div className="border-t border-ink-line bg-surface p-4 text-fg md:p-6">
                  <RateChart locale={locale} points={history} />
                  {h.sarafa && <p className="mt-2 text-xs text-fg-subtle">{isUr ? 'چارٹ: بین الاقوامی اسپاٹ تخمینہ (ہر 30 منٹ)۔' : 'Chart: international spot estimate (every 30 min).'}</p>}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-[22px] border border-dashed border-border bg-surface p-10 text-center text-fg-muted">
              {isUr ? 'تازہ ترین ریٹ جلد یہاں دستیاب ہوں گے۔' : 'Today’s rates will appear here as soon as the source publishes them.'}
            </div>
          )}

          {page.key === 'petrol' && h && (() => {
            const next = nextPetrol(page)
            if (!next) return null
            const diff = Math.round((next.value - h.value) * 100) / 100
            return (
              <section className="mt-6 rounded-[18px] border-2 border-accent bg-surface p-5">
                <h2 className="font-display text-xl font-extrabold">{isUr ? `کل سے پیٹرول کی قیمت (${next.day})` : `Petrol price from tomorrow (${next.day})`}</h2>
                <p dir="ltr" className="mt-2 text-lg tabular-nums">
                  <strong>Rs {formatNumber(next.value)}</strong> {isUr ? 'فی لیٹر' : 'per litre'}{' '}
                  {diff !== 0 ? <span className={diff > 0 ? 'text-rose-600' : 'text-emerald-600'}>({diff > 0 ? '+' : '−'}Rs {formatNumber(Math.abs(diff))})</span> : null}
                </p>
                <p className="mt-1 text-sm text-fg-muted">{isUr ? `آج کی قیمت Rs ${formatNumber(h.value)} ہے؛ نئی قیمت ${next.day} سے لاگو ہوگی۔` : `Today’s price stays Rs ${formatNumber(h.value)}; the announced price applies from ${next.day}.`}</p>
              </section>
            )
          })()}

          {page.key === 'gold' && h && h.series === 'gold_24k_tola' && <GoldCalculator locale={locale} rate24kTola={h.value} />}

          {page.table.length > 0 && (
            <section className="mt-8 card-surface p-5 md:p-6">
              <SectionHeader title={isUr ? 'تفصیلی ریٹ' : 'Full rate table'} />
              <RateTable locale={locale} rows={page.table} />
            </section>
          )}

          {page.key === 'usd-pkr' && (
            <p className="mt-4 text-sm">
              <Link href={localePath(locale, '/riyal-dirham-rate-pakistan')} className="font-semibold underline">
                {isUr ? 'سعودی ریال اور درہم کا آج کا ریٹ' : 'Saudi riyal and UAE dirham rate today'}
              </Link>
            </p>
          )}

          {(page.key === 'gold' || page.key === 'petrol') && (
            <p className="mt-4 text-sm">
              <Link href="/prices/meat-chicken-eggs/live-chicken-price" className="font-semibold underline">
                {isUr ? 'مرغی کا ریٹ: ہفتہ وار پی بی ایس اوسط' : 'Chicken price in Pakistan: weekly PBS average'}
              </Link>
            </p>
          )}

          {page.key === 'petrol' && (
            <p className="mt-4 text-sm">
              <Link href="/kerosene-oil-price-in-pakistan" className="font-semibold underline">
                {isUr ? 'مٹی کے تیل کی قیمت: اوگرا کا ہفتہ وار نوٹس' : 'Kerosene oil price in Pakistan: weekly OGRA notice'}
              </Link>
            </p>
          )}

          {page.key === 'petrol' && (
            <p className="mt-4 text-sm">
              <Link href={localePath(locale, '/fuel-relief-9771-pakistan')} className="font-semibold underline">
                {isUr ? 'Rs100 فی لیٹر ریلیف (9771) 20 دسمبر کو ختم: ٹوکن کی آخری تاریخ' : 'Rs100 per litre relief (9771) ended on 20 December: last token dates'}
              </Link>
            </p>
          )}

          <p className="mt-4 text-xs leading-relaxed text-fg-subtle">
            <strong className="text-fg-muted">{d.source}:</strong> {page.source}
          </p>

          {page.key === 'petrol' && h && (
            <section className="mt-8 card-surface p-5 md:p-6">
              <SectionHeader title={isUr ? 'ٹنکی بھروانے کا خرچ آج' : 'Cost to fill a tank today'} />
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-start text-fg-muted">
                    <th className="py-2 text-start font-semibold">{isUr ? 'گاڑی' : 'Vehicle'}</th>
                    <th className="py-2 text-end font-semibold">{isUr ? 'لیٹر' : 'Litres'}</th>
                    <th className="py-2 text-end font-semibold">{isUr ? 'خرچ' : 'Cost'}</th>
                    {h.change !== 0 ? <th className="py-2 text-end font-semibold">{isUr ? 'فرق' : 'Change'}</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {TANKS.map((tk) => (
                    <tr key={tk.en} className="border-t border-border">
                      <td className="py-2">{isUr ? tk.ur : tk.en}</td>
                      <td className="py-2 text-end tabular-nums">{tk.litres}</td>
                      <td className="py-2 text-end font-bold tabular-nums">Rs {formatNumber(Math.round(tk.litres * h.value))}</td>
                      {h.change !== 0 ? <td className="py-2 text-end tabular-nums">{h.change > 0 ? '+' : '−'}Rs {formatNumber(Math.abs(Math.round(tk.litres * h.change)))}</td> : null}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-fg-subtle">{isUr ? 'اندازہ: پوری ٹنکی خالی سے بھری، آج کی سرکاری قیمت پر۔' : 'Estimate: a typical tank filled from empty at today’s notified price.'}</p>
            </section>
          )}

          {page.key === 'petrol' && h && changes.length > 1 && <PetrolExplainer isUr={isUr} today={h.value} changes={changes} diesel={dieselValue(page.table)} />}

          {(page.key === 'gold' || page.key === 'usd-pkr') && changes.length > 1 && <MarketExplainer isUr={isUr} kind={page.key === 'gold' ? 'gold' : 'usd'} changes={changes} />}

          {changes.length > 0 && (
            <section className="mt-8 card-surface p-5 md:p-6">
              <SectionHeader title={isUr ? 'قیمت کب کب بدلی': `Every change in the ${page.key === 'petrol' ? 'petrol price' : page.key === 'gold' ? 'gold rate' : 'dollar rate'}`} />
              <ul className="divide-y divide-border text-sm">
                {changes.map((c) => (
                  <li key={c.date} className="flex items-center justify-between gap-3 py-2">
                    <Link href={c.href} className="font-semibold hover:text-accent">{c.label}</Link>
                    <span dir="ltr" className="tabular-nums">
                      <strong>Rs {formatNumber(c.value)}</strong>{' '}
                      <span className={c.change > 0 ? 'text-rose-600' : 'text-emerald-600'}>({c.change > 0 ? '+' : '−'}{formatNumber(Math.abs(c.change))})</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {pastDays.length > 0 && !isUr && (
            <section className="my-8">
              <h2 className="mb-3 font-display text-h2 font-extrabold">{page.title.replace(/ today/i, '')}: earlier days</h2>
              <ul className="flex flex-wrap gap-2">
                {pastDays.map((p) => (
                  <li key={p.date}>
                    <Link href={p.href} className="chip">
                      {p.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={`/${slug}/history`} className="chip font-bold">
                    {page.key === 'petrol' ? 'Petrol price history since 2016' : 'All days'}
                  </Link>
                </li>
              </ul>
            </section>
          )}
          <FAQAccordion faqs={page.faqs} locale={locale} />
        </div>

        <aside className="space-y-5 lg:sticky lg:top-40 lg:self-start">
          <FeaturedVideoCard locale={locale} placement="tool-sidebar" />
          <div className="card-surface p-5">
            <p className="eyebrow mb-3 text-fg-subtle">{isUr ? 'مزید ٹولز' : 'More daily tools'}</p>
            <div className="grid grid-cols-2 gap-2">
              {others.map((tool) => (
                <Link key={tool.path} href={localePath(locale, tool.path)} className="flex items-center gap-2 rounded-xl bg-surface-2 p-2 text-[13px] font-bold hover:text-accent">
                  <span className={cn('icon-tile h-8 w-8', tool.tile)}>
                    <tool.icon className="h-4 w-4" aria-hidden />
                  </span>
                  {isUr ? tool.ur : tool.en}
                </Link>
              ))}
            </div>
          </div>
          {page.related.length > 0 && (
            <div className="space-y-3">
              <SectionHeader title={d.related} />
              {page.related.map((a) => (
                <ArticleCard key={a.id} article={a} locale={locale} variant="side" />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
