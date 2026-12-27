import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import {
  DATE_SHEET_UPDATED,
  FBISE_NOTICE,
  FBISE_START,
  FEE_STAGES,
  feeStageOn,
  INTER_ORDER_REPORT,
  INTER_ORDER_REPORT_2,
  LAHORE_NOTICE,
  LAST_YEAR,
  MOCK_PHASE_2,
  MOCK_REPORT,
  MULTAN_NOTICE,
  PUNJAB_START,
  QUETTA_SHEET,
  RAWALPINDI_NOTICE,
  SAHIWAL_NOTICE,
  SHEET_2026,
  type NoticeLink,
} from '@/lib/date-sheet-2027'
import { PBCC_REVISED } from '@/lib/matric-admission-fee-2027'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { boardPath, dateLabel, INTER_DATE_SHEET_PATH, MATRIC_DATE_SHEET_PATH, MATRIC_FEE_PATH, MATRIC_SUPPLEMENTARY_PATH, RESULT_BOARDS, resultsPath } from '@/lib/result-boards'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'
import { vacationRegionPath } from '@/lib/vacations'

/**
 * "matric date sheet 2027 punjab board", "9th class date sheet 2027 punjab board", "10th class date sheet 2027" and
 * "mock exam date sheet 2027" (autocomplete gl=pk, 22 Dec 2026). The facts and their sources are in lib/date-sheet-2027.ts.
 */

export const revalidate = 300

const PATH = MATRIC_DATE_SHEET_PATH
const TITLE = 'Matric Date Sheet 2027 Punjab Board: 9th and 10th Class'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: TITLE,
    description:
      'Matric date sheet 2027 of the Punjab boards: 9th and 10th class exams start on 16 March 2027. Mock exam date sheet for January, form fee dates, and FBISE and Quetta board dates with official notices.',
    enPath: PATH,
    absoluteTitle: true,
  })
}

const day = (d: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${d}T12:00:00Z`))
const pktToday = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10)

const Source = ({ n }: { n: NoticeLink }) => (
  <a href={n.url} rel="noopener nofollow" className="underline">
    {n.label}
  </a>
)

const Head = ({ cols }: { cols: string[] }) => (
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

export default async function Page({ params }: Props) {
  englishOnly(parseLocale((await params).locale), PATH)
  const punjab = RESULT_BOARDS.filter((b) => b.region === 'punjab')
  const stage = feeStageOn(pktToday())

  const answer = `The matric date sheet 2027 of the Punjab boards starts on ${dateLabel(PUNJAB_START)}: that is the first day of the 9th and 10th class first annual exam in the board notices. The paper-by-paper sheet is not out yet (checked ${dateLabel(DATE_SHEET_UPDATED)}).`

  const faqs = [
    { q: 'When will the 9th class date sheet 2027 of the Punjab boards come?', a: `The paper-by-paper sheet was not out on ${dateLabel(DATE_SHEET_UPDATED)}. The Lahore and Multan notices give 16 March 2027 as the start of the exam for class 9 and class 10 together. In 2026 the class 9 papers began after class 10 had finished, on 17 April, so your own first paper can be later than 16 March.` },
    { q: 'When do 10th class exams start in 2027?', a: 'On Tuesday 16 March 2027 in all nine Punjab boards. The Federal Board gives Thursday 18 March 2027 as a tentative date.' },
    { q: 'What is the mock exam date sheet for January 2027?', a: 'News reports of the School Education Department date sheet give 20 January to 1 February 2027 for class 9 and class 10, starting with Physics. The full list is in the table on this page.' },
    { q: 'When is the matric result 2027?', a: 'The Punjab boards committee notification of 11 December 2026 gives 20 July 2027 for the 10th class result. We found no official notice with a 9th class result date.' },
    { q: 'Can I still send my admission form?', a: 'In Punjab the double fee runs from 22 to 28 December 2026 and the triple fee from 29 December 2026 to 11 January 2027. BISE Lahore takes no form after 11 January. Rawalpindi and Sahiwal take late forms until 28 February 2027 with a daily fine.' },
    { q: 'Will the 12th class exams 2027 start right after matric?', a: 'No. BISE Lahore said on 22 December 2026, according to news reports, that this claim is false and that the intermediate exams follow the same order as in past years.' },
    { q: 'Is there a date sheet for the Sindh and KP boards?', a: `We found no 2027 exam date for the Sindh, Khyber Pakhtunkhwa or Azad Kashmir boards on ${dateLabel(DATE_SHEET_UPDATED)}. We add a date only when a board or a named news report gives one.` },
  ]

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Results', url: resultsPath() }, { name: 'Matric date sheet 2027', url: PATH }]),
          faqJsonLd(faqs),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: TITLE, url: absoluteUrl(PATH), dateModified: DATE_SHEET_UPDATED, inLanguage: 'en' },
        ]}
      />
      <PageHero
        title={TITLE}
        description={answer}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Results', href: resultsPath() }, { label: 'Matric date sheet 2027' }]}
        icon={CalendarDays}
        color="#0f766e"
        eyebrow="Date sheet"
      >
        <WhatsAppShare fact={answer} path={PATH} />
      </PageHero>
      <div className="container-wide mt-8 max-w-[960px] space-y-10">
        <p className="text-sm text-fg-muted">Updated {dateLabel(DATE_SHEET_UPDATED)}</p>

        <section>
          <h2 className="font-display text-xl font-bold">Exam start 2027, board by board</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <Head cols={['Board', '9th and 10th class exam', 'Paper-wise date sheet', 'Source']} />
              <tbody>
                <tr className="border-b border-border align-top">
                  <td className="py-2 pr-4 font-semibold">
                    All nine Punjab boards
                    <span className="block text-xs font-normal text-fg-muted">
                      {punjab.map((b, i) => (
                        <span key={b.slug}>
                          {i ? ', ' : ''}
                          <Link href={boardPath(b.slug)} className="hover:text-accent">
                            {b.city}
                          </Link>
                        </span>
                      ))}
                    </span>
                  </td>
                  <td className="py-2 pr-4">Starts {dateLabel(PUNJAB_START)}</td>
                  <td className="py-2 pr-4">Not out yet</td>
                  <td className="space-y-1 py-2 pr-4 text-sm">
                    <div><Source n={LAHORE_NOTICE} /></div>
                    <div><Source n={MULTAN_NOTICE} /></div>
                    <div><Source n={SAHIWAL_NOTICE} /></div>
                  </td>
                </tr>
                <tr className="border-b border-border align-top">
                  <td className="py-2 pr-4 font-semibold">
                    <Link href={boardPath('fbise')} className="hover:text-accent">FBISE (Federal Board)</Link>
                  </td>
                  <td className="py-2 pr-4">Starts {dateLabel(FBISE_START)} (tentative)</td>
                  <td className="py-2 pr-4">Not out yet</td>
                  <td className="py-2 pr-4 text-sm"><Source n={FBISE_NOTICE} /></td>
                </tr>
                <tr className="border-b border-border align-top">
                  <td className="py-2 pr-4 font-semibold">
                    <Link href={boardPath('bise-quetta')} className="hover:text-accent">BBISE Quetta (Balochistan)</Link>
                  </td>
                  <td className="py-2 pr-4">1 to 29 December 2026: the annual exam 2027 is held in winter</td>
                  <td className="py-2 pr-4">Out</td>
                  <td className="py-2 pr-4 text-sm"><Source n={QUETTA_SHEET} /></td>
                </tr>
                <tr className="border-b border-border align-top">
                  <td className="py-2 pr-4 font-semibold">Sindh, KP and AJK boards</td>
                  <td className="py-2 pr-4">No 2027 date found on {dateLabel(DATE_SHEET_UPDATED)}</td>
                  <td className="py-2 pr-4">Not out yet</td>
                  <td className="py-2 pr-4 text-sm text-fg-muted">See your board&apos;s site</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            The 10th class result in Punjab is due on 20 July 2027 (<Source n={PBCC_REVISED} />).
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Mock exam date sheet 2027 (Punjab, 9th and 10th class)</h2>
          <p className="mt-2">Phase II of the Punjab mock exams runs from 20 January to 1 February 2027. Both classes sit the same paper each day, except on 21 January.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <Head cols={['Date', '9th class', '10th class', 'Time']} />
              <tbody>
                {MOCK_PHASE_2.map((p) => (
                  <tr key={p.date} className="border-b border-border align-top">
                    <td className="py-2 pr-4 font-semibold">{day(p.date)}</td>
                    <td className="py-2 pr-4">{p.class9}</td>
                    <td className="py-2 pr-4">{p.class10}</td>
                    <td className="py-2 pr-4 text-sm">{p.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            Source: news report, <Source n={MOCK_REPORT} />. We have not seen the department&apos;s own PDF, so confirm the time with your school. Punjab schools reopen on 18 January, after the{' '}
            <Link href={vacationRegionPath('punjab')} className="underline">winter vacation</Link>.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Matric 2027 admission form: fee dates</h2>
          {stage ? (
            <p className="mt-2 text-lg">
              Punjab boards today: <strong>{stage.name.toLowerCase()}</strong>, until {dateLabel(stage.to)}.
            </p>
          ) : null}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <Head cols={['Fee', 'Punjab boards', 'Federal Board']} />
              <tbody>
                {FEE_STAGES.map((s, i) => (
                  <tr key={s.name} className="border-b border-border">
                    <td className="py-2 pr-4 font-semibold">{s.name}</td>
                    <td className="py-2 pr-4">{dateLabel(s.from)} to {dateLabel(s.to)}</td>
                    <td className="py-2 pr-4">{['Until 28 December 2026', '29 December 2026 to 4 January 2027', '5 to 11 January 2027'][i]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[0.95rem]">
            <li>Lahore: no form is taken after 11 January 2027 (<Source n={LAHORE_NOTICE} />).</li>
            <li>Rawalpindi: triple fee plus Rs 200 a day from 12 January to 28 February 2027 (<Source n={RAWALPINDI_NOTICE} />).</li>
            <li>Sahiwal: triple fee plus Rs 500 a day until 28 February 2027 (<Source n={SAHIWAL_NOTICE} />).</li>
            <li>Federal Board fee: Rs 2,700 for class 9 or class 10, Rs 5,400 for both (<Source n={FBISE_NOTICE} />).</li>
          </ul>
          <p className="mt-3">
            The amounts of all nine boards are on the <Link href={MATRIC_FEE_PATH} className="underline">matric admission fee 2027</Link> page.
          </p>
          <p className="mt-3 text-sm text-fg-muted">
            The Lahore notice of 14 November ended the single fee on 11 December. The Punjab boards committee moved that to 21 December in a letter dated 11 December 2026, printed in the Multan, Rawalpindi and Sahiwal notices.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">12th class exams 2027: no early start, says BISE Lahore</h2>
          <p className="mt-2">
            On 22 December 2026 BISE Lahore called reports that the 2nd year exams will be held right after the matric exams false. The intermediate exams follow the usual order of past years and will not be held earlier than usual. We found no 2027 start date from a Punjab board for class 11 or class 12. Last year&apos;s papers and the other boards are on the{' '}
            <Link href={INTER_DATE_SHEET_PATH} className="underline">2nd year and 1st year date sheet 2027</Link> page.
          </p>
          <p className="mt-3 text-sm text-fg-muted">
            Source: news reports, <Source n={INTER_ORDER_REPORT} /> and <Source n={INTER_ORDER_REPORT_2} />.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Last year&apos;s order of papers (2026)</h2>
          <p className="mt-2">
            In 2026 the 10th class papers ran from 27 March to 16 April and the 9th class papers from 17 April to 8 May in the Gujranwala board. Use it to plan revision; the 2027 order can be different.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <Head cols={['Paper', '10th class, 2026', '9th class, 2026']} />
              <tbody>
                {LAST_YEAR.map((r) => (
                  <tr key={r.subject} className="border-b border-border">
                    <td className="py-2 pr-4 font-semibold">{r.subject}</td>
                    <td className="py-2 pr-4">{day(r.class10)}</td>
                    <td className="py-2 pr-4">{day(r.class9)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">Source: <Source n={SHEET_2026} />.</p>
        </section>

        <p lang="ur" dir="rtl" className="font-urdu text-lg leading-loose">
          پنجاب کے تمام تعلیمی بورڈز کے میٹرک (نہم و دہم) پہلا سالانہ امتحان 2027 کا آغاز 16 مارچ 2027 سے ہوگا۔ مضمون وار ڈیٹ شیٹ ابھی جاری نہیں ہوئی۔ خبروں کے مطابق نہم اور دہم کے ماک امتحانات 20 جنوری سے یکم فروری 2027 تک ہوں گے۔
        </p>

        <section>
          <h2 className="font-display text-xl font-bold">Questions</h2>
          <FAQAccordion faqs={faqs} locale="en" />
        </section>

        <p className="text-sm">
          More:{' '}
          <Link href={MATRIC_SUPPLEMENTARY_PATH} className="underline">Matric supplementary result 2026</Link>
          {' · '}
          <Link href={resultsPath()} className="underline">Board results 2026 Pakistan</Link>
        </p>
      </div>
    </div>
  )
}
