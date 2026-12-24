import Link from 'next/link'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { parseLocale } from '@/lib/locale'
import { localePath } from '@/lib/i18n'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { DeskLine } from '@/components/seo/DeskLine'
import { formatRs, MAY_MOVE, PRIZE_BOND_DRAWS_2026, PRIZE_BOND_DRAWS_2027, SCHEDULE_NOTICE, upcomingDraws, type PrizeBondDraw } from '@/lib/prize-bonds'
import { ZaviyaTvSlot } from '@/components/marketing/ZaviyaTvSlot'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  return buildPageMetadata({
    locale,
    title: locale === 'ur' ? 'پرائز بانڈ ڈرا شیڈول 2027: اگلا ڈرا کب ہے' : 'Prize Bond Schedule 2027 Pakistan: All Draw Dates and Cities',
    description:
      locale === 'ur'
        ? 'پاکستان میں پرائز بانڈ کے اگلے ڈرا کی تاریخ، مالیت اور شہر۔ 2027 کا مکمل سرکاری شیڈول اور ٹیکس کی معلومات۔'
        : 'Prize bond schedule 2027 from National Savings: every Rs100, Rs200, Rs750, Rs1,500, Rs25,000 and Rs40,000 draw date with its city. First draw: Rs750 on 15 January 2027 in Faisalabad.',
    enPath: '/prize-bond-schedule',
    urPath: '/ur/prize-bond-schedule',
    absoluteTitle: true,
  })
}

const dayName = (iso: string, isUr: boolean) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(isUr ? 'ur-PK' : 'en-GB', { weekday: 'long', timeZone: 'UTC' })
const DENOMINATIONS = [100, 200, 750, 1500, 25000, 40000]
const datesOf = (n: number) => PRIZE_BOND_DRAWS_2027.filter((d) => d.denomination === n)

const dateLabel = (iso: string, isUr: boolean) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(isUr ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function DrawTable({ draws, isUr, upcoming }: { draws: PrizeBondDraw[]; isUr: boolean; upcoming: PrizeBondDraw[] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-start text-[0.95rem]">
        <thead>
          <tr className="border-b border-border text-fg-muted">
            <th className="py-2 pe-4 text-start">{isUr ? 'تاریخ' : 'Date'}</th>
            <th className="py-2 pe-4 text-start">{isUr ? 'مالیت' : 'Bond'}</th>
            <th className="py-2 text-start">{isUr ? 'شہر' : 'City'}</th>
          </tr>
        </thead>
        <tbody>
          {draws.map((d) => {
            const held = !upcoming.includes(d)
            return (
              <tr key={`${d.date}-${d.denomination}`} className={held ? 'border-b border-border text-fg-muted' : 'border-b border-border'}>
                <td className="py-2 pe-4">
                  {dayName(d.date, isUr)}
                  {isUr ? '، ' : ', '}
                  {dateLabel(d.date, isUr)}
                </td>
                <td className="py-2 pe-4">{formatRs(d.denomination)}</td>
                <td className="py-2">
                  {d.city}
                  {held ? (isUr ? ' (ہو چکا)' : ' (held)') : ''}
                  {!held && !isUr && MAY_MOVE[d.date] ? <span className="block text-sm text-fg-muted">May move: {MAY_MOVE[d.date]}</span> : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default async function PrizeBondSchedulePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = parseLocale((await params).locale)
  const isUr = locale === 'ur'
  const upcoming = upcomingDraws()
  const next = upcoming[0]
  const nextDay = next ? upcoming.filter((d) => d.date === next.date) : []

  const faqs = isUr
    ? [
        { q: 'پرائز بانڈ کا اگلا ڈرا کب ہے؟', a: next ? `اگلا ڈرا ${dateLabel(next.date, true)} کو ہے۔` : 'اس سال کے تمام ڈرا ہو چکے ہیں۔ نیا شیڈول قومی بچت کی ویب سائٹ پر دیکھیں۔' },
        { q: 'انعام پر ٹیکس کتنا ہے؟', a: 'فائلر کے لیے 15 فیصد اور نان فائلر کے لیے 30 فیصد۔' },
      ]
    : [
        { q: 'When is the next prize bond draw?', a: next ? `The next draw is on ${dateLabel(next.date, false)}: ${nextDay.map((d) => `${formatRs(d.denomination)} in ${d.city}`).join(' and ')}.` : 'Every draw on the 2027 schedule has been held. Check savings.gov.pk for the next schedule.' },
        { q: '750 prize bond list kab hai?', a: `The Rs750 bond has four draws in 2027: ${datesOf(750).map((d) => `${dateLabel(d.date, false)} in ${d.city}`).join(', ')}. The list comes out on the draw day.` },
        { q: 'What if a prize bond draw falls on a public holiday?', a: 'The National Savings notice says the draw is then held on the next working day. In 2027 this could touch the 10 March, 17 May and 15 June draws, because Eid ul-Fitr, Eid ul-Azha and Ashura are expected around those days, depending on the moon.' },
        { q: 'How is tax charged on prize bond winnings?', a: 'Prize money is taxed at 15% for tax filers and 30% for non-filers.' },
        { q: 'Where do I get the draw list?', a: 'Our Rs100, Rs200, Rs750 and Rs1500 list pages show the latest official National Savings result and check your numbers against the last three years of draws.' },
      ]

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: isUr ? 'ہوم' : 'Home', url: localePath(locale, '/') },
            { name: isUr ? 'پرائز بانڈ شیڈول' : 'Prize bond schedule', url: localePath(locale, '/prize-bond-schedule') },
          ]),
          faqJsonLd(faqs),
        ]}
      />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col gap-4">
          <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
            <Link href={localePath(locale, '/')} className="hover:underline">
              {isUr ? 'ہوم' : 'Home'}
            </Link>{' '}
            › {isUr ? 'پرائز بانڈ شیڈول' : 'Prize bond schedule'}
          </nav>
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">
            {isUr ? 'پرائز بانڈ ڈرا شیڈول 2027' : 'Prize bond schedule 2027'}
          </h1>
          <DeskLine date="2026-12-25" source={isUr ? 'قومی بچت کا نوٹس، 22 اکتوبر 2026' : 'the National Savings notice of 22 October 2026'} locale={locale} />
          {next ? (
            <div className="rounded-2xl border border-border bg-bg p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-fg-muted">{isUr ? 'اگلا ڈرا' : 'Next draw'}</p>
              <p className="mt-1 font-display text-2xl font-bold">{dateLabel(next.date, isUr)}</p>
              <ul className="mt-2 space-y-1 text-lg">
                {nextDay.map((d) => (
                  <li key={`${d.date}-${d.denomination}`}>
                    {formatRs(d.denomination)} · {d.city}
                    {d.drawNo ? ` · ${isUr ? 'ڈرا' : 'draw'} ${d.drawNo}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-lg">{isUr ? 'اس سال کے تمام ڈرا ہو چکے ہیں۔' : 'All draws on the schedule have been held.'}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {[100, 200, 750, 1500].map((x) => (
              <Link key={x} href={localePath(locale, `/prize-bond-list/rs-${x}`)} className="rounded-xl bg-accent px-4 py-2 font-bold text-accent-fg">
                {isUr ? `${x} بانڈ لسٹ اور چیکر` : `Rs ${x} list & checker`}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? '2027 کے تمام ڈرا' : 'All prize bond draws in 2027'}</h2>
          <DrawTable draws={PRIZE_BOND_DRAWS_2027} isUr={isUr} upcoming={upcoming} />
          <p className="mt-3 text-sm">
            {isUr
              ? 'نوٹس کے مطابق اگر ڈرا سرکاری چھٹی کے دن آئے تو اگلے کاروباری دن ہوگا۔'
              : 'The notice says a draw that falls on a public holiday is held on the next working day.'}{' '}
            <a href={SCHEDULE_NOTICE.url} rel="noopener" className="underline">
              {isUr ? 'سرکاری نوٹس' : 'See the official notice'}
            </a>
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? 'ہر بانڈ کی 2027 کی تاریخیں' : '2027 dates for each bond'}</h2>
          <ul className="mt-3 space-y-2">
            {DENOMINATIONS.map((n) => (
              <li key={n}>
                <span className="font-bold">{formatRs(n)}:</span> {datesOf(n).map((d) => `${dateLabel(d.date, isUr).replace(/[\s،,]*2027$/, '')} (${d.city})`).join(isUr ? '، ' : ', ')}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">{isUr ? '2026 کے آخری ڈرا' : 'Last draws of 2026'}</h2>
          <DrawTable draws={PRIZE_BOND_DRAWS_2026} isUr={isUr} upcoming={upcoming} />
          <p className="mt-3 text-sm text-fg-muted">
            {isUr
              ? 'انعامی رقم پر ٹیکس: فائلر 15 فیصد، نان فائلر 30 فیصد۔ سرکاری فہرست قومی بچت کی ویب سائٹ پر بھی دیکھیں۔'
              : 'Prize money is taxed at 15% for filers and 30% for non-filers. Official lists are also on '}
            {!isUr ? (
              <a href="https://savings.gov.pk/prize-bonds/" rel="noopener" className="underline">
                savings.gov.pk
              </a>
            ) : (
              <>
                {' '}
                <a href="https://savings.gov.pk/prize-bonds/" rel="noopener" className="underline">
                  savings.gov.pk
                </a>
              </>
            )}
            {!isUr ? '.' : ''}
          </p>
        </section>
        <FAQAccordion faqs={faqs} locale={locale} />
        <ZaviyaTvSlot locale={locale} path={localePath(locale, '/prize-bond-schedule')} hints={['prize', 'bond', 'schedule']} />
      </div>
    </div>
  )
}
