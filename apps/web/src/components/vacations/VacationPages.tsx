import Link from 'next/link'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { CalendarDays, SnowflakeIcon } from 'lucide-react'
import { PageHero } from '@/components/layout/PageHero'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { absoluteUrl, breadcrumbJsonLd, faqJsonLd } from '@/lib/seo'
import { dateLabel } from '@/lib/result-boards'
import {
  activeClosures,
  closureRange,
  closuresPath,
  closureTomorrow,
  REASON_LABEL,
  schoolDay,
  SEASON,
  vacationRegionPath,
  vacationsHubPath,
  vacationText,
  VACATION_REGIONS,
  type ClosureView,
  type SchoolDay,
  type VacationRegionDef,
  type VacationView,
} from '@/lib/vacations'
import { addDays, longDay } from '@/lib/pk-dates-2027'

const COLOR = '#0369a1'

const latestDay = (...days: (string | undefined)[]): string | undefined => days.filter((d): d is string => Boolean(d)).sort().pop()

function SourceLine({ v }: { v: Pick<VacationView, 'sourceUrl' | 'sourceNote' | 'sourceDate'> }) {
  if (!v.sourceUrl && !v.sourceNote) return null
  return (
    <p className="mt-1 text-sm">
      Source:{' '}
      {v.sourceUrl ? (
        <a href={v.sourceUrl} rel="noopener nofollow" className="underline">
          {v.sourceNote ?? v.sourceUrl}
        </a>
      ) : (
        v.sourceNote
      )}
      {v.sourceDate ? ` (${dateLabel(v.sourceDate)})` : ''}
    </p>
  )
}

function ClosureList({ items, empty }: { items: (ClosureView & { state: string })[]; empty: string }) {
  if (!items.length) return <p className="text-fg-muted">{empty}</p>
  return (
    <ul className="space-y-3">
      {items.map((c) => (
        <li key={`${c.region}-${c.date}-${c.scope}`} className="rounded-2xl border border-border p-4">
          <p className="font-bold">
            {c.scope}{' '}
            <span className="ms-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold">{c.state === 'tomorrow' ? 'Tomorrow' : c.state === 'today' ? 'Today' : 'Upcoming'}</span>
          </p>
          <p className="text-sm">
            {closureRange(c)} · {REASON_LABEL[c.reason]}
            {c.status === 'extended' ? ' · extended' : ''}
          </p>
          <SourceLine v={c} />
          {c.notes && <p className="mt-1 text-sm">{c.notes}</p>}
        </li>
      ))}
    </ul>
  )
}

export function VacationsHub({ vacations, closures, today }: { vacations: VacationView[]; closures: ClosureView[]; today: string }) {
  const tomorrow = closureTomorrow(closures, today)
  const faqs = [
    { q: `Winter vacations ${SEASON} kab se shuru hongi?`, a: 'Every province notifies its own dates. The table shows a date only when it comes from a notification or a named report, with the source. Where it says "Not announced yet", no date exists to publish.' },
    { q: 'Are schools closed tomorrow because of smog?', a: `Closures are listed on the schools-closed-tomorrow tracker the moment an official notice or a named report appears. See ${absoluteUrl(closuresPath())}.` },
    { q: 'Do the winter vacations apply to private schools and universities?', a: 'Provincial notifications usually name the schools covered. Private schools and universities follow their own notices; check the notification linked on your province page.' },
  ]
  const updated = latestDay(...vacations.map((v) => v.updatedAt?.slice(0, 10)))
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: `Winter vacations ${SEASON}`, url: vacationsHubPath() }]), faqJsonLd(faqs)]} />
      <PageHero
        title={`Winter Vacations ${SEASON} in Pakistan: Punjab, Sindh, KP, Balochistan, Islamabad`}
        description="Winter break dates for every province and Islamabad, with the source of each date, plus smog and weather school closures."
        crumbs={[{ label: 'Home', href: '/' }, { label: `Winter vacations ${SEASON}` }]}
        icon={SnowflakeIcon}
        color={COLOR}
        eyebrow="Winter break tracker"
      >
        <WhatsAppShare fact={`Winter vacations ${SEASON}: dates for every province`} path={vacationsHubPath()} />
      </PageHero>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        {tomorrow.length > 0 && (
          <section>
            <h2 className="font-display text-xl font-bold">Schools closed tomorrow</h2>
            <div className="mt-3">
              <ClosureList items={tomorrow} empty="" />
            </div>
          </section>
        )}
        <section>
          <h2 className="font-display text-xl font-bold">Winter break dates by province</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pr-4">Region</th>
                  <th className="py-2">{`Winter break ${SEASON}`}</th>
                </tr>
              </thead>
              <tbody>
                {VACATION_REGIONS.map((r) => {
                  const v = vacations.find((x) => x.region === r.slug) ?? { region: r.slug, status: 'not_announced' as const }
                  return (
                    <tr key={r.slug} className="border-b border-border align-top">
                      <td className="py-2 pr-4 font-semibold">
                        <Link href={vacationRegionPath(r.slug)} className="hover:text-accent">
                          {r.name}
                        </Link>
                      </td>
                      <td className="py-2">
                        {vacationText(v)}
                        <SourceLine v={v} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {updated && <p className="mt-3 text-sm text-fg-muted">Last updated: {dateLabel(updated)}</p>}
        </section>
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href={closuresPath()} className="font-bold underline">
            Schools closed tomorrow: smog and weather closures
          </Link>
          {' · '}
          <Link href="/aqi-pakistan" className="font-bold underline">
            Air quality (AQI) in Pakistan today
          </Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}

export function VacationRegionPage({ region, v, closures, today }: { region: VacationRegionDef; v: VacationView; closures: ClosureView[]; today: string }) {
  const mine = activeClosures(closures.filter((c) => c.region === region.slug), today)
  const day = schoolDay(addDays(today, 1), [v], closures).find((d) => d.region.slug === region.slug)!
  const path = vacationRegionPath(region.slug)
  const faqs = [
    { q: `${region.romanUrdu} (When are the winter vacations in ${region.name}?)`, a: v.status === 'not_announced' || !v.startDate ? `${region.name} has not announced the ${SEASON} winter vacations yet. We do not guess a date: this page changes when ${region.authority} notifies them or a named report gives the dates.` : `${vacationText(v)}.${v.sourceNote ? ` Source: ${v.sourceNote}.` : ''}` },
    { q: `Are schools closed tomorrow in ${region.name}?`, a: `${STATE_WORD[day.state]}, ${longDay(addDays(today, 1))}: ${day.why}.` },
    { q: 'Who announces the winter vacations?', a: `${region.name[0]!.toUpperCase()}${region.name.slice(1)}'s break is notified by ${region.authority}.` },
  ]
  const updated = latestDay(v.updatedAt?.slice(0, 10), ...mine.map((c) => c.updatedAt?.slice(0, 10)))
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: `Winter vacations ${SEASON}`, url: vacationsHubPath() }, { name: region.name, url: path }]), faqJsonLd(faqs)]} />
      <PageHero
        title={`Winter Vacation 2026 in ${region.name}: Notification and Dates`}
        description={`Winter vacation ${region.name} 2026: ${vacationText(v)}. Here is when the break starts and ends, the source of the date, last year's break, and smog closures.`}
        crumbs={[{ label: 'Home', href: '/' }, { label: `Winter vacations ${SEASON}`, href: vacationsHubPath() }, { label: region.name }]}
        icon={CalendarDays}
        color={COLOR}
        eyebrow="Winter break"
      >
        <WhatsAppShare fact={`${region.name} winter vacation ${SEASON}: ${v.status === 'not_announced' || !v.startDate ? 'not announced yet' : vacationText(v)}`} path={path} />
      </PageHero>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        {updated && <DeskLine date={updated} source={region.authority} />}
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm font-semibold uppercase tracking-wide text-fg-muted">{`Winter break ${SEASON}`}</p>
          <p className="mt-1 font-display text-2xl font-bold">{vacationText(v)}</p>
          <SourceLine v={v} />
          {updated && <p className="mt-1 text-sm text-fg-muted">Last updated: {dateLabel(updated)}</p>}
        </div>
        {v.notes && <p className="whitespace-pre-line rounded-2xl bg-surface-2 p-4">{v.notes}</p>}
        {v.lastYear && (v.lastYear.note || v.lastYear.startDate) && (
          <section className="rounded-2xl border border-dashed border-border p-4">
            <h2 className="font-display text-lg font-bold">Last year (2025-26), for reference</h2>
            {v.lastYear.startDate && <p className="mt-1">{v.lastYear.endDate ? `${dateLabel(v.lastYear.startDate)} to ${dateLabel(v.lastYear.endDate)}` : `From ${dateLabel(v.lastYear.startDate)}`}</p>}
            {v.lastYear.note && <p className="mt-1 text-sm">{v.lastYear.note}</p>}
            <p className="mt-1 text-sm text-fg-muted">These are last year&apos;s dates, not this year&apos;s.</p>
          </section>
        )}
        <section>
          <h2 className="font-display text-xl font-bold">{`School closures in ${region.name}`}</h2>
          <div className="mt-3">
            <ClosureList items={mine} empty={`No ${region.name} closure notification is on record right now. Smog and weather closures appear here, with their source, as soon as they are announced.`} />
          </div>
          <p className="mt-3 text-sm">
            <Link href="/aqi-pakistan" className="font-bold underline">
              Check today&apos;s air quality (AQI)
            </Link>
            {' · '}
            <Link href={closuresPath()} className="font-bold underline">
              All schools-closed-tomorrow notices
            </Link>
          </p>
        </section>
        <FAQAccordion faqs={faqs} locale="en" />
        <section>
          <h2 className="font-display text-lg font-bold">Other regions</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {VACATION_REGIONS.filter((r) => r.slug !== region.slug).map((r) => (
              <li key={r.slug}>
                <Link href={vacationRegionPath(r.slug)} className="chip">
                  {r.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href={vacationsHubPath()} className="chip font-bold">
                All regions
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}

const STATE_WORD: Record<SchoolDay['state'], string> = { closed: 'Closed', partly: 'Closed in some districts', open: 'Not closed' }

function DayTable({ rows }: { rows: SchoolDay[] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-[0.95rem]">
        <thead>
          <tr className="border-b border-border text-fg-muted">
            <th className="py-2 pe-4 text-start">Region</th>
            <th className="py-2 pe-4 text-start">Schools</th>
            <th className="py-2 text-start">Why</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.region.slug} className="border-b border-border align-top">
              <td className="py-2 pe-4 font-semibold">
                <Link href={vacationRegionPath(r.region.slug)} className="underline">
                  {r.region.name}
                </Link>
              </td>
              <td className="py-2 pe-4 font-bold">{STATE_WORD[r.state]}</td>
              <td className="py-2">{r.why[0]!.toUpperCase() + r.why.slice(1)}.</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ClosuresPage({ closures, vacations, today }: { closures: ClosureView[]; vacations: VacationView[]; today: string }) {
  const active = activeClosures(closures, today)
  const nextDay = addDays(today, 1)
  const rows = schoolDay(nextDay, vacations, closures)
  const names = (state: SchoolDay['state']) => rows.filter((r) => r.state === state).map((r) => r.region.name)
  const answer = [
    names('closed').length ? `Closed: ${names('closed').join(', ')}` : '',
    names('partly').length ? `closed in some districts: ${names('partly').join(', ')}` : '',
    names('open').length ? `no closure on record: ${names('open').join(', ')}` : '',
  ].filter(Boolean).join('; ')
  const lead = answer[0]!.toUpperCase() + answer.slice(1)
  const faqs = [
    { q: 'Kal school band hain? (Are schools closed tomorrow?)', a: `${longDay(nextDay)}. ${lead}.` },
    ...rows.map((r) => ({ q: `Is there a school holiday tomorrow in ${r.region.name}?`, a: `${STATE_WORD[r.state]}: ${r.why}.` })),
    { q: 'Why are schools closed for smog?', a: 'Provincial governments close schools when the air quality index stays in the hazardous range. See the live AQI page for the current readings.' },
    { q: 'Where is the official notice?', a: 'Each province page names the notification its dates come from. Private schools can set their own dates in Punjab this year, so check your own school too.' },
  ]
  const updated = latestDay(...closures.map((c) => c.updatedAt?.slice(0, 10)), ...vacations.map((v) => v.updatedAt?.slice(0, 10)))
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'School closed tomorrow', url: closuresPath() }]), faqJsonLd(faqs)]} />
      <PageHero
        title="Is School Closed Tomorrow? Punjab, Sindh, KP, Balochistan, Islamabad"
        description={`${longDay(nextDay)}. ${lead}.`}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'School closed tomorrow' }]}
        icon={CalendarDays}
        color={COLOR}
        eyebrow={`Answer for ${dateLabel(nextDay)}`}
      >
        <WhatsAppShare fact={`Kal school band hai? ${dateLabel(nextDay)}: ${lead}`} path={closuresPath()} />
      </PageHero>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">Schools tomorrow, {longDay(nextDay)}</h2>
          <DayTable rows={rows} />
          <p className="mt-3 text-sm text-fg-muted">Built from the provincial winter vacation notifications, closures on record and national holidays. Punjab lets private schools set their own dates this year.</p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold">Smog, rain and weather closures</h2>
          <div className="mt-3">
            <ClosureList items={active} empty="No smog, rain or weather closure is on record right now. They appear here with their source." />
          </div>
        </section>
        {updated && <p className="text-sm text-fg-muted">Last change: {dateLabel(updated)}</p>}
        <p className="rounded-2xl bg-surface-2 p-4">
          <Link href="/aqi-pakistan" className="font-bold underline">
            Air quality (AQI) in Pakistan today
          </Link>
          {' · '}
          <Link href={vacationsHubPath()} className="font-bold underline">
            {`Winter vacations ${SEASON}`}
          </Link>
          {' · '}
          <Link href="/public-holidays-2027-pakistan" className="font-bold underline">
            Public holidays 2027
          </Link>
        </p>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
