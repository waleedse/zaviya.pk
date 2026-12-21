import Link from 'next/link'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { GraduationCap } from 'lucide-react'
import { PageHero } from '@/components/layout/PageHero'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { boardPath, classPath, dateLabel, INTER_SUPPLEMENTARY_PATH, MATRIC_SUPPLEMENTARY_PATH, resultsPath, type ExamView } from '@/lib/result-boards'
import { FAKE_SITE_WARNING, officialLink } from '@/lib/results-content'
import { getBoards, getExams } from '@/lib/results-data'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

/**
 * One page for "matric supplementary result 2026 date" (and "9th class result 2026 2nd annual"):
 * every Punjab board's matric 2nd annual (supplementary) result in one table, from the result-exams data
 * (date, status, source per board). The board/class pages stay the detail pages; this is the hub people search for.
 */

export const revalidate = 300

const YEAR = 2026
const PATH = MATRIC_SUPPLEMENTARY_PATH
const TITLE = `Matric Supplementary Result ${YEAR} Date: All Punjab Boards`

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: TITLE,
    description: `Matric supplementary (2nd annual) result ${YEAR} date for 9th and 10th class of all 9 Punjab boards, with the time, the source of each date and the official link to check by roll number.`,
    enPath: PATH,
    absoluteTitle: true,
  })
}

function pick(exams: ExamView[], slug: string, c: 9 | 10) {
  return exams.find((e) => e.boardSlug === slug && e.classLevel === c && e.session === 'supplementary' && e.year === YEAR)
}

function statusLine(e?: ExamView) {
  if (!e) return 'Not announced yet'
  if (e.status === 'announced') return `Announced${e.announcedDate ? ` on ${dateLabel(e.announcedDate)}` : ''}`
  if (e.status === 'expected' && e.expectedDate) return `Expected ${dateLabel(e.expectedDate)}`
  return 'Not announced yet'
}

export default async function Page({ params }: Props) {
  englishOnly(parseLocale((await params).locale), PATH)
  const [allBoards, exams] = await Promise.all([getBoards(), getExams()])
  const boards = allBoards.filter((b) => b.region === 'punjab')
  const rows = boards.map((b) => ({ b, c9: pick(exams, b.slug, 9), c10: pick(exams, b.slug, 10), url: officialLink(b) }))
  const dates = [...new Set(rows.flatMap((r) => [r.c9, r.c10]).map((e) => (e?.status === 'announced' ? e.announcedDate : e?.expectedDate)).filter(Boolean))] as string[]
  const announcedCount = rows.filter((r) => r.c10?.status === 'announced' || r.c9?.status === 'announced').length
  const common = dates.length === 1 ? dateLabel(dates[0]!) : null
  const pressNote = rows.map((r) => r.c10).find((e) => e?.sourceUrl && /edu\.pk/.test(e.sourceUrl))
  const updated = rows.flatMap((r) => [r.c9?.updatedAt, r.c10?.updatedAt]).filter(Boolean).sort().pop()

  const answer = announcedCount > 0
    ? `${announcedCount} of ${rows.length} Punjab boards have announced the matric supplementary result ${YEAR}. Tap your board below for the official link.`
    : common
      ? `The matric supplementary (2nd annual) result ${YEAR} of all ${rows.length} Punjab boards is due on ${common}, for both 9th and 10th class.`
      : `Each Punjab board gives its own matric supplementary result ${YEAR} date; the table below shows each date with its source.`

  const faqs = [
    { q: `What is the matric supplementary result ${YEAR} date?`, a: answer + (pressNote ? ` BISE Sargodha's own press note says the result comes at 10:00 AM on its website.` : '') },
    {
      q: 'Is the 9th class 2nd annual result on the same day?',
      a:
        announcedCount > 0 && !rows.some((r) => r.c9?.status === 'announced')
          ? `No. On 8 December ${YEAR} the boards put only the 10th class (SSC Part-II) and combined 2nd annual result online; no separate 9th class result is on any board site yet. The 9th class column shows the latest status for your board.`
          : `The Punjab boards' schedule listed 9th and 10th class 2nd annual results for the same day. Check the 9th class column in the table for your board.`,
    },
    { q: 'How do I check the result?', a: `Open your board's official website from the table, choose SSC / Matric 2nd Annual ${YEAR}, and enter your roll number. Keep your roll number slip with you; some boards also send results by SMS, which is listed on each board's page here.` },
    { q: 'The website is not opening. What should I do?', a: 'Board sites slow down in the first hour. Wait 10-15 minutes and try again, or check the gazette later in the day. Do not pay any website or app that asks money for your result.' },
    { q: 'When is the inter (11th, 12th) supplementary result?', a: 'Punjab boards scheduled the intermediate supplementary result for 12 January 2027 (tentative). Each board page here shows it.' },
  ]

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Results', url: resultsPath() }, { name: `Matric supplementary result ${YEAR}`, url: PATH }]),
          faqJsonLd(faqs),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: TITLE, url: absoluteUrl(PATH), ...(updated ? { dateModified: updated } : {}), inLanguage: 'en' },
        ]}
      />
      <PageHero
        title={TITLE}
        description={answer}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Results', href: resultsPath() }, { label: `Matric supplementary ${YEAR}` }]}
        icon={GraduationCap}
        color="#0f766e"
        eyebrow="Punjab boards"
      >
        <WhatsAppShare fact={answer} path={PATH} />
      </PageHero>
      <div className="container-wide mt-8 max-w-[960px] space-y-10">
        <p className="text-lg">
          <strong>{answer}</strong>
          {updated ? <span className="block text-sm text-fg-muted">Updated {dateLabel(updated.slice(0, 10))}. This page changes the moment a board puts the result online.</span> : null}
        </p>

        <section>
          <h2 className="font-display text-xl font-bold">Matric supplementary result {YEAR}: board by board</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th className="py-2 pr-4">Board</th>
                  <th className="py-2 pr-4">10th class</th>
                  <th className="py-2 pr-4">9th class</th>
                  <th className="py-2 pr-4">Official site</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ b, c9, c10, url }) => (
                  <tr key={b.slug} className="border-b border-border align-top">
                    <td className="py-2 pr-4 font-semibold">
                      <Link href={boardPath(b.slug)} className="hover:text-accent">
                        {b.name}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-sm">
                      <Link href={classPath(b.slug, 10)} className="hover:text-accent">
                        {statusLine(c10)}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-sm">
                      <Link href={classPath(b.slug, 9)} className="hover:text-accent">
                        {statusLine(c9)}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-sm break-all">
                      {url ? (
                        <a href={url} rel="noopener" className="underline">
                          {url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                        </a>
                      ) : (
                        <span className="text-fg-muted">not verified yet</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            Sources: {pressNote?.sourceUrl ? (
              <>
                <a href={pressNote.sourceUrl} rel="noopener nofollow" className="underline">BISE Sargodha press note</a> (1 December {YEAR}: result on 8 December at 10:00 AM);{' '}
              </>
            ) : null}
            the Punjab boards&apos; joint exam and result schedule for {YEAR} (reported by ProPakistani, 30 March {YEAR}; tentative, a board can change its own date).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold">What supplementary (2nd annual) means</h2>
          <p>
            Students who failed one or more papers in the annual matric exam, or who wanted to improve their marks, sat the 2nd annual exam from 6 October {YEAR}. The nine Punjab boards (Lahore, Gujranwala, Faisalabad, Multan, Rawalpindi, Sargodha, Sahiwal, Bahawalpur and DG Khan) mark these papers together and put the results online on the same day.
          </p>
          <p>
            If you pass, the board adds the result to your annual record and issues a new result card. If you still fail a paper, the next chance is the annual exam of {YEAR + 1}.
          </p>
          <p className="rounded-2xl bg-surface-2 p-4 text-sm">
            <strong>Fake result sites:</strong> {FAKE_SITE_WARNING}
          </p>
          <p lang="ur" dir="rtl" className="font-urdu text-lg leading-loose">
            پنجاب کے تمام بورڈز میٹرک (نہم اور دہم) سپلیمنٹری یعنی سیکنڈ اینول رزلٹ {YEAR} ایک ہی دن جاری کرتے ہیں۔ {common ? `متوقع تاریخ: ${common}۔` : ''} رزلٹ اپنے بورڈ کی سرکاری ویب سائٹ پر رول نمبر ڈال کر دیکھیں۔
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Questions</h2>
          <FAQAccordion faqs={faqs} locale="en" />
        </section>

        <p className="text-sm">
          <Link href={INTER_SUPPLEMENTARY_PATH} className="underline">12th class 2nd annual result {YEAR} date</Link>
          {' · '}All boards and classes: <Link href={resultsPath()} className="underline">Board results {YEAR} Pakistan</Link>
        </p>
      </div>
    </div>
  )
}
