import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { INTER_ORDER_REPORT, INTER_ORDER_REPORT_2, type NoticeLink } from '@/lib/date-sheet-2027'
import { englishOnly } from '@/lib/english-only'
import {
  ABBOTTABAD_FORMS,
  ABBOTTABAD_NOTICE,
  FBISE_PATTERN,
  FBISE_POSTER_REPORT,
  FBISE_SHEET_2026,
  FORMS_2026,
  GUJRANWALA_SHEET_2026,
  INTER_DATE_SHEET_UPDATED,
  INTER_PAPERS_2026,
  MULTAN_SHEET_2026,
  PBCC_2026,
  SAHIWAL_FORMS_2026,
  START_2026,
} from '@/lib/inter-date-sheet-2027'
import { parseLocale } from '@/lib/locale'
import { boardPath, dateLabel, INTER_DATE_SHEET_PATH, INTER_SUPPLEMENTARY_PATH, MATRIC_DATE_SHEET_PATH, RESULT_BOARDS, resultsPath } from '@/lib/result-boards'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

/**
 * "2nd year date sheet 2027 punjab board", "1st year date sheet 2027 punjab board" and "12th class date sheet 2027
 * punjab board" (autocomplete gl=pk, 22 Dec 2026). The facts and their sources are in lib/inter-date-sheet-2027.ts.
 */

export const revalidate = 300

const PATH = INTER_DATE_SHEET_PATH
const TITLE = '2nd Year and 1st Year Date Sheet 2027 Punjab Board'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: TITLE,
    description:
      '2nd year and 1st year date sheet 2027 of the Punjab boards: not out yet. What the boards have said, FBISE and Abbottabad 2027 exam months, and last year’s 11th and 12th class papers day by day.',
    enPath: PATH,
    absoluteTitle: true,
  })
}

const day = (d: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${d}T12:00:00Z`))
const rs = (n: number) => `Rs ${n.toLocaleString('en-US')}`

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
  const checked = dateLabel(INTER_DATE_SHEET_UPDATED)

  const answer = `The 2nd year and 1st year date sheet 2027 of the Punjab boards is not out yet, and we found no official start date (checked ${checked}). Last year 2nd year papers began on ${dateLabel(START_2026.class12)} and 1st year papers on ${dateLabel(START_2026.class11)}.`

  const faqs = [
    { q: 'When will the 2nd year date sheet 2027 of the Punjab boards come?', a: `No date has been given (checked ${checked}). Last year the boards committee fixed the start of the exam in January 2026, and the exam began on 20 May 2026.` },
    { q: 'Will 2nd year exams 2027 be held right after matric?', a: 'No. According to news reports of 22 December 2026, BISE Lahore called this claim false. It said the intermediate exams follow the same order as in past years and will not be held earlier than usual.' },
    { q: 'When did 1st year exams start last year?', a: 'On 15 June 2026 in the Gujranwala and Multan date sheets, three days after the last 2nd year paper on 12 June.' },
    { q: 'When do FBISE HSSC exams 2027 start?', a: 'In the middle of May 2027, according to an FBISE announcement carried by Pakadmissions on 21 November 2026. We did not find it on the FBISE site, and no exact day is given. In 2026 the FBISE exam began on 14 May.' },
    { q: 'When is the last date for the inter admission form 2027 in Punjab?', a: `We found no 2027 form schedule on the sites of the Multan, Gujranwala, Rawalpindi and Sahiwal boards on ${checked}. Last year forms with single fee were taken from 19 January to 20 February 2026.` },
    { q: 'Is there a date sheet for the Sindh boards?', a: `We found no 2027 date for the 11th and 12th class exams of the Sindh boards on ${checked}. We add a date only when a board or a named report gives one.` },
  ]

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Results', url: resultsPath() }, { name: 'Inter date sheet 2027', url: PATH }]),
          faqJsonLd(faqs),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: TITLE, url: absoluteUrl(PATH), dateModified: INTER_DATE_SHEET_UPDATED, inLanguage: 'en' },
        ]}
      />
      <PageHero
        title={TITLE}
        description={answer}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Results', href: resultsPath() }, { label: 'Inter date sheet 2027' }]}
        icon={CalendarDays}
        color="#0f766e"
        eyebrow="Date sheet"
      >
        <WhatsAppShare fact={answer} path={PATH} />
      </PageHero>
      <div className="container-wide mt-8 max-w-[960px] space-y-10">
        <p className="text-sm text-fg-muted">Updated {checked}</p>

        <section>
          <h2 className="font-display text-xl font-bold">11th and 12th class exams 2027, board by board</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <Head cols={['Board', 'Exam start 2027', 'Exam start 2026', 'Source']} />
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
                  <td className="py-2 pr-4">Not announced</td>
                  <td className="py-2 pr-4">12th class: {dateLabel(START_2026.class12)}</td>
                  <td className="py-2 pr-4 text-sm"><Source n={PBCC_2026} /></td>
                </tr>
                <tr className="border-b border-border align-top">
                  <td className="py-2 pr-4 font-semibold">
                    <Link href={boardPath('fbise')} className="hover:text-accent">FBISE (Federal Board)</Link>
                  </td>
                  <td className="py-2 pr-4">Middle of May (reported, no exact day)</td>
                  <td className="py-2 pr-4">Both classes: 14 May 2026</td>
                  <td className="space-y-1 py-2 pr-4 text-sm">
                    <div><Source n={FBISE_POSTER_REPORT} /></div>
                    <div><Source n={FBISE_SHEET_2026} /></div>
                  </td>
                </tr>
                <tr className="border-b border-border align-top">
                  <td className="py-2 pr-4 font-semibold">
                    <Link href={boardPath('bise-abbottabad')} className="hover:text-accent">BISE Abbottabad (KP)</Link>
                  </td>
                  <td className="py-2 pr-4">End of April (tentative)</td>
                  <td className="py-2 pr-4 text-fg-muted">Not checked</td>
                  <td className="py-2 pr-4 text-sm"><Source n={ABBOTTABAD_NOTICE} /></td>
                </tr>
                <tr className="border-b border-border align-top">
                  <td className="py-2 pr-4 font-semibold">Sindh, Balochistan, AJK and other KP boards</td>
                  <td className="py-2 pr-4">No date found on {checked}</td>
                  <td className="py-2 pr-4 text-fg-muted">Not checked</td>
                  <td className="py-2 pr-4 text-sm text-fg-muted">See your board&apos;s site</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">No board in this table had put out its paper-by-paper sheet for 2027 when we checked.</p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Will 12th class exams be held right after matric?</h2>
          <p className="mt-2">
            No, says BISE Lahore. On 22 December 2026 the board called reports of 2nd year exams right after the matric exams false. It said the intermediate exams keep the order of past years and will not be held earlier than usual. The{' '}
            <Link href={MATRIC_DATE_SHEET_PATH} className="underline">matric exams 2027</Link> of the Punjab boards start on 16 March.
          </p>
          <p className="mt-3 text-sm text-fg-muted">
            Source: news reports, <Source n={INTER_ORDER_REPORT} /> and <Source n={INTER_ORDER_REPORT_2} />.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Last year&apos;s date sheet, paper by paper (2026)</h2>
          <p className="mt-2">
            The 12th class sat first, from 20 May to 12 June 2026. The 11th class followed from 15 June to 8 July, and the 12th class practicals were set from 10 July. Use the order and the gaps to plan revision; the 2027 sheet can be different.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <Head cols={['Paper', '2nd year (12th), 2026', '1st year (11th), 2026']} />
              <tbody>
                {INTER_PAPERS_2026.map((r) => (
                  <tr key={r.subject} className="border-b border-border">
                    <td className="py-2 pr-4 font-semibold">{r.subject}</td>
                    <td className="py-2 pr-4">{day(r.class12)}</td>
                    <td className="py-2 pr-4">{day(r.class11)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            Source: <Source n={GUJRANWALA_SHEET_2026} />. The <Source n={MULTAN_SHEET_2026} /> has the same start dates for both classes. Some news sites printed other 2026 dates; these are from the boards&apos; own sheets.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Inter admission forms: 2027 dates and last year&apos;s</h2>
          <p className="mt-2">
            Punjab: we found no form schedule for the first annual exam 2027 yet. Last year the boards took forms from 19 January 2026, two days after the Sahiwal board&apos;s notice (<Source n={SAHIWAL_FORMS_2026} />).
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <Head cols={['Fee', 'Punjab boards, last year (2026)']} />
              <tbody>
                {FORMS_2026.map((s) => (
                  <tr key={s.name} className="border-b border-border">
                    <td className="py-2 pr-4 font-semibold">{s.name}</td>
                    <td className="py-2 pr-4">{dateLabel(s.from)} to {dateLabel(s.to)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">Source: <Source n={PBCC_2026} />.</p>

          <h3 className="mt-6 font-display text-lg font-bold">BISE Abbottabad, first annual 2027</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <Head cols={['Fee', 'Last date', '11th class', '12th class']} />
              <tbody>
                {ABBOTTABAD_FORMS.map((s) => (
                  <tr key={s.name} className="border-b border-border">
                    <td className="py-2 pr-4 font-semibold">{s.name}</td>
                    <td className="py-2 pr-4">{dateLabel(s.last)}</td>
                    <td className="py-2 pr-4">{rs(s.class11)}</td>
                    <td className="py-2 pr-4">{rs(s.class12)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            The board takes no form after 18 March 2027. Source: <Source n={ABBOTTABAD_NOTICE} />.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">FBISE 2027: half of the paper is MCQs</h2>
          <p className="mt-2">
            In the first annual exam 2027 all HSSC-I students on the 2024 scheme of studies get the new Federal Board pattern: 50% multiple choice and 50% descriptive questions in Mathematics, Biology, Chemistry, Physics and Computer Science. HSSC-II students get it in 2027 only if they already sat the second annual exam 2026 under the new pattern.
          </p>
          <p className="mt-2">
            To practise filling one in, you can print a <a href="https://campusportal.pk/tools/bubble-sheet-maker" rel="noopener" className="underline">free MCQ bubble sheet</a> from Campus Portal, our sister site.
          </p>
          <p className="mt-3 text-sm text-fg-muted">Source: <Source n={FBISE_PATTERN} />.</p>
        </section>

        <p lang="ur" dir="rtl" className="font-urdu text-lg leading-loose">
          پنجاب بورڈز کی انٹرمیڈیٹ (فرسٹ ایئر اور سیکنڈ ایئر) پہلا سالانہ امتحان 2027 کی ڈیٹ شیٹ ابھی جاری نہیں ہوئی۔ گزشتہ سال سیکنڈ ایئر کے پرچے 20 مئی 2026 اور فرسٹ ایئر کے پرچے 15 جون 2026 سے شروع ہوئے تھے۔
        </p>

        <section>
          <h2 className="font-display text-xl font-bold">Questions</h2>
          <FAQAccordion faqs={faqs} locale="en" />
        </section>

        <p className="text-sm">
          More:{' '}
          <Link href={MATRIC_DATE_SHEET_PATH} className="underline">Matric date sheet 2027 Punjab board</Link>
          {' · '}
          <Link href={INTER_SUPPLEMENTARY_PATH} className="underline">12th class 2nd annual result 2026 date</Link>
          {' · '}
          <Link href={resultsPath()} className="underline">Board results 2026 Pakistan</Link>
        </p>
      </div>
    </div>
  )
}
