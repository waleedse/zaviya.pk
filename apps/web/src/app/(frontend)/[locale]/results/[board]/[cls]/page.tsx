import { notFound } from 'next/navigation'
import { ClassPage } from '@/components/results/ResultPages'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { boardDefBySlug, classPageTitle, classPath, headlineExam, parseClassSegment } from '@/lib/result-boards'
import { resultYear } from '@/lib/results-content'
import { getBoard, getBoardNews, getExams, getNewOfficialLinks } from '@/lib/results-data'
import { buildPageMetadata } from '@/lib/seo'

export const revalidate = 300

export async function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ locale: string; board: string; cls: string }> }

function resolve(p: { board: string; cls: string }) {
  const def = boardDefBySlug(p.board)
  const c = parseClassSegment(p.cls)
  return def && c && def.classes.includes(c) ? { def, c } : null
}

export async function generateMetadata({ params }: Props) {
  const r = resolve(await params)
  if (!r) return {}
  const year = resultYear()
  const head = headlineExam(await getExams().catch(() => []), r.def.slug, r.c, year)
  const title = classPageTitle(r.def.name, head)
  return buildPageMetadata({
    locale: 'en',
    title,
    description: `${title}. ${head.status === 'announced' ? 'Official result link, roll number and SMS check, gazette and pass percentage from the board.' : 'Date with its source, official link, roll number and SMS check; this page updates the moment the board announces.'}`.slice(0, 160),
    enPath: classPath(r.def.slug, r.c),
  })
}

export default async function Page({ params }: Props) {
  const p = await params
  const r = resolve(p)
  if (!r) notFound()
  englishOnly(parseLocale(p.locale), classPath(r.def.slug, r.c))
  const [board, exams, news, newLinks] = await Promise.all([getBoard(r.def.slug), getExams(), getBoardNews(r.def.slug), getNewOfficialLinks()])
  if (!board) notFound()
  return <ClassPage board={board} classLevel={r.c} exams={exams.filter((e) => e.boardSlug === r.def.slug)} year={resultYear()} news={news} newLinks={newLinks[r.def.slug]} />
}
