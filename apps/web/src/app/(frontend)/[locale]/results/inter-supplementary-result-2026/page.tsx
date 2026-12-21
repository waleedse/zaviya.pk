import Link from 'next/link'
import { GraduationCap } from 'lucide-react'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { boardPath, classPath, dateLabel, INTER_SUPPLEMENTARY_PATH, MATRIC_SUPPLEMENTARY_PATH, NO_ROW_STATUS, REGION_LABEL, resultsPath, statusText, type ExamView } from '@/lib/result-boards'
import { FAKE_SITE_WARNING, officialLink } from '@/lib/results-content'
import { getBoards, getExams } from '@/lib/results-data'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

/**
 * One page for "12th class 2nd annual result 2026", "2nd year supply result 2026 date" and "inter supplementary result 2026"
 * (autocomplete gl=pk, 22 Dec 2026). Every status comes from the result-exams data, so result day needs no deploy:
 * the results watch or the admin marks a board announced and this table changes.
 */

export const revalidate = 300

const YEAR = 2026
const PATH = INTER_SUPPLEMENTARY_PATH
const TITLE = `12th Class 2nd Annual Result ${YEAR} Date: Inter Supply, All Boards`
const SCHEDULE_SOURCE = 'https://propakistani.pk/2026/09/25/punjab-boards-announce-inter-second-annual-exam-2026-schedule/'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: TITLE,
    description: `2nd year and 1st year supply (2nd annual) result ${YEAR} date for every board: Punjab boards, FBISE, KP, Quetta and Karachi, with SMS codes and official links to check by roll number.`,
    enPath: PATH,
    absoluteTitle: true,
  })
}

const pick = (exams: ExamView[], slug: string, c: 11 | 12) =>
  exams.find((e) => e.boardSlug === slug && e.classLevel === c && e.session === 'supplementary' && e.year === YEAR)

const line = (e?: ExamView) => (e ? statusText(e) : NO_ROW_STATUS)

export default async function Page({ params }: Props) {
  englishOnly(parseLocale((await params).locale), PATH)
  const [allBoards, exams] = await Promise.all([getBoards(), getExams()])
  const all = allBoards
    .filter((b) => b.classes.includes(11) && b.classes.includes(12))
    .map((b) => ({ b, c11: pick(exams, b.slug, 11), c12: pick(exams, b.slug, 12), url: officialLink(b) }))
  const punjab = all.filter((r) => r.b.region === 'punjab')
  // Outside Punjab: boards with a date or a result first, then the ones that gave no date
  const others = all.filter((r) => r.b.region !== 'punjab').sort((a, b) => Number(Boolean(b.c12 ?? b.c11)) - Number(Boolean(a.c12 ?? a.c11)))
  const isOut = (r: (typeof all)[number]) => r.c12?.status === 'announced' || r.c11?.status === 'announced'
  const punjabOut = punjab.filter(isOut)
  const othersOut = others.filter(isOut)
  const expected = [...new Set(punjab.flatMap((r) => [r.c11, r.c12]).filter((e) => e?.status === 'expected').map((e) => e!.expectedDate))].filter(Boolean) as string[]
  const common = expected.length === 1 ? dateLabel(expected[0]!) : null
  const updated = all.flatMap((r) => [r.c11?.updatedAt, r.c12?.updatedAt]).filter(Boolean).sort().pop()

  const answer = punjabOut.length > 0
    ? `${punjabOut.length} of ${punjab.length} Punjab boards have announced the inter 2nd annual (supply) result ${YEAR}: ${punjabOut.map((r) => r.b.city).join(', ')}. Tap your board below for the official link.`
    : common
      ? `The 12th and 11th class 2nd annual (supply) result ${YEAR} of all ${punjab.length} Punjab boards is due on ${common}. The date is tentative.`
      : `Each board gives its own inter 2nd annual (supply) result ${YEAR} date; the tables below show every date with its source.`
  const outLine = othersOut.length > 0 ? `Already announced outside Punjab: ${othersOut.map((r) => `${r.b.name}${r.c12?.announcedDate ? ` (${dateLabel(r.c12.announcedDate)})` : ''}`).join(', ')}.` : ''

  const faqs = [
    { q: `What is the 2nd year supply result ${YEAR} date?`, a: `${answer}${outLine ? ` ${outLine}` : ''}` },
    { q: `Is the 11th class (1st year) 2nd annual result on the same day?`, a: 'The Punjab boards gave one date for the whole intermediate second annual exam, Part-I and Part-II. The table has a column for each class, so you can see if a board puts one of them out later.' },
    { q: `When will FBISE announce the HSSC 2nd annual result ${YEAR}?`, a: `${line(pick(exams, 'fbise', 12))}. The Federal Board published the date sheet for this exam in October ${YEAR}; we show a result date only when the board or a named news report gives one.` },
    { q: 'How do I check the inter supply result by roll number?', a: `Open your board's official website from the table, choose Intermediate / HSSC 2nd Annual ${YEAR} and enter your roll number.` },
    { q: 'How do I check it by SMS?', a: 'Send your roll number in an SMS to the code of your board. The codes of the Punjab boards are in the table. Standard SMS charges apply.' },
    { q: 'Supply, supplementary and 2nd annual: is there a difference?', a: 'No. Boards now call the exam "2nd annual" (Annual-II in Khyber Pakhtunkhwa). Students still say supply or supplementary.' },
  ]

  const cell = (slug: string, c: 11 | 12, e?: ExamView) => (
    <td className="py-2 pr-4 text-sm">
      <Link href={classPath(slug, c)} className="hover:text-accent">
        {line(e)}
      </Link>
    </td>
  )
  const site = (url?: string) => (
    <td className="py-2 pr-4 text-sm break-all">
      {url ? (
        <a href={url} rel="noopener" className="underline">
          {url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
        </a>
      ) : (
        <span className="text-fg-muted">not verified yet</span>
      )}
    </td>
  )
  const head = (cols: string[]) => (
    <thead>
      <tr className="border-b border-border text-fg-muted">
        {cols.map((h) => (
          <th key={h} className="py-2 pr-4">
            {h}
          </th>
        ))}
      </tr>
    </thead>
  )

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Results', url: resultsPath() }, { name: `Inter 2nd annual result ${YEAR}`, url: PATH }]),
          faqJsonLd(faqs),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: TITLE, url: absoluteUrl(PATH), ...(updated ? { dateModified: updated } : {}), inLanguage: 'en' },
        ]}
      />
      <PageHero
        title={TITLE}
        description={answer}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Results', href: resultsPath() }, { label: `Inter 2nd annual ${YEAR}` }]}
        icon={GraduationCap}
        color="#0f766e"
        eyebrow="Inter supply result"
      >
        <WhatsAppShare fact={answer} path={PATH} />
      </PageHero>
      <div className="container-wide mt-8 max-w-[960px] space-y-10">
        <div className="space-y-2 text-lg">
          {outLine ? <p>{outLine}</p> : null}
          {updated ? <p className="text-sm text-fg-muted">Updated {dateLabel(updated.slice(0, 10))}. The table changes when a board puts the result online.</p> : null}
        </div>

        <section>
          <h2 className="font-display text-xl font-bold">Punjab boards: 2nd annual result {YEAR} and SMS codes</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              {head(['Board', '12th class', '11th class', 'SMS roll number to', 'Official site'])}
              <tbody>
                {punjab.map(({ b, c11, c12, url }) => (
                  <tr key={b.slug} className="border-b border-border align-top">
                    <td className="py-2 pr-4 font-semibold">
                      <Link href={boardPath(b.slug)} className="hover:text-accent">
                        {b.name}
                      </Link>
                    </td>
                    {cell(b.slug, 12, c12)}
                    {cell(b.slug, 11, c11)}
                    <td className="py-2 pr-4 text-sm">{b.smsCode ?? <span className="text-fg-muted">not verified yet</span>}</td>
                    {site(url)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            Source:{' '}
            <a href={SCHEDULE_SOURCE} rel="noopener nofollow" className="underline">
              ProPakistani, 25 September {YEAR}
            </a>
            : the exam of all Punjab boards started on 3 November {YEAR} and the tentative result date is 12 January {YEAR + 1}. A board can change its own date.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">FBISE, KP, Quetta, Sindh and AJK boards</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              {head(['Board', '12th class', '11th class', 'Official site'])}
              <tbody>
                {others.map(({ b, c11, c12, url }) => (
                  <tr key={b.slug} className="border-b border-border align-top">
                    <td className="py-2 pr-4 font-semibold">
                      <Link href={boardPath(b.slug)} className="hover:text-accent">
                        {b.name}
                      </Link>
                      <span className="block text-xs font-normal text-fg-muted">{REGION_LABEL[b.region]}</span>
                    </td>
                    {cell(b.slug, 12, c12)}
                    {cell(b.slug, 11, c11)}
                    {site(url)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold">After the result</h2>
          <p>
            The 2nd annual exam is for students who failed a paper in the first annual exam or want better marks. If you pass, the board issues a new result card. If a paper is still not cleared, the next chance is the first annual exam of {YEAR + 1}.
          </p>
          <p className="rounded-2xl bg-surface-2 p-4 text-sm">
            <strong>Fake result sites:</strong> {FAKE_SITE_WARNING}
          </p>
          <p lang="ur" dir="rtl" className="font-urdu text-lg leading-loose">
            {punjabOut.length === 0 && common
              ? `پنجاب کے تمام بورڈز کے انٹر (فرسٹ ایئر اور سیکنڈ ایئر) سپلیمنٹری یعنی سیکنڈ اینول رزلٹ ${YEAR} کی متوقع تاریخ 12 جنوری ${YEAR + 1} ہے۔ رزلٹ اپنے بورڈ کی سرکاری ویب سائٹ پر رول نمبر ڈال کر دیکھیں۔`
              : `انٹر (فرسٹ ایئر اور سیکنڈ ایئر) سپلیمنٹری یعنی سیکنڈ اینول رزلٹ ${YEAR} اپنے بورڈ کی سرکاری ویب سائٹ پر رول نمبر ڈال کر دیکھیں۔`}
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Questions</h2>
          <FAQAccordion faqs={faqs} locale="en" />
        </section>

        <p className="text-sm">
          More results:{' '}
          <Link href={MATRIC_SUPPLEMENTARY_PATH} className="underline">
            Matric supplementary result {YEAR}
          </Link>
          {' · '}
          <Link href={resultsPath()} className="underline">
            Board results {YEAR} Pakistan
          </Link>
        </p>
      </div>
    </div>
  )
}
