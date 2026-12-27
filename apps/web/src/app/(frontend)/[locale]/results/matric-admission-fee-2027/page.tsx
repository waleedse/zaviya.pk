import Link from 'next/link'
import { Wallet } from 'lucide-react'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { MatricFeePicker } from '@/components/data/MatricFeePicker'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { FBISE_NOTICE, FEE_STAGES, feeStageOn, type NoticeLink } from '@/lib/date-sheet-2027'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { BOARD_FEES, FBISE_FEE, MATRIC_FEE_UPDATED, matricFee, PBCC_REVISED, type BoardFee, type Candidate, type FeeStageName } from '@/lib/matric-admission-fee-2027'
import { boardDefBySlug, boardPath, dateLabel, MATRIC_DATE_SHEET_PATH, MATRIC_FEE_PATH, resultsPath } from '@/lib/result-boards'
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

/**
 * "10th class admission fees 2027 lahore board", "9th class admission fee 2027", "matric admission last date 2027"
 * (autocomplete gl=pk, 27 Dec 2026). Facts and notices: lib/matric-admission-fee-2027.ts.
 */

export const revalidate = 300

const PATH = MATRIC_FEE_PATH
const TITLE = 'Matric Admission Fee 2027: 9th and 10th Class, Punjab Boards'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: TITLE,
    description:
      '10th class admission fees 2027 for Lahore, Gujranwala, Faisalabad, Rawalpindi, Multan, Sargodha, Bahawalpur, DG Khan and Sahiwal boards: single, double and triple fee, last dates and official notices.',
    enPath: PATH,
    absoluteTitle: true,
  })
}

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`
const pktToday = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10)
const STAGE_ID: Record<string, FeeStageName> = { 'Single fee': 'single', 'Double fee': 'double', 'Triple fee': 'triple' }
const cityOf = (slug: string) => boardDefBySlug(slug)?.city ?? slug

const Source = ({ n }: { n: NoticeLink }) => (
  <a href={n.url} rel="noopener nofollow" className="underline">
    {n.label}
  </a>
)

function Cell({ b, who, cls }: { b: BoardFee; who: Candidate; cls: 0 | 1 | 2 }) {
  const [one, two, three] = (['single', 'double', 'triple'] as const).map((s) => matricFee(b, who, cls, s))
  const late = (f: typeof two) => (f ? `${f.printed ? '' : 'about '}${f.amount.toLocaleString('en-PK')}` : null)
  return (
    <td className="whitespace-nowrap py-2 pr-4">
      <span className="font-semibold">{rs(one!.amount)}</span>
      {two && three ? (
        <span className="block text-xs text-fg-muted">
          double {late(two)}
          <br />
          triple {late(three)}
        </span>
      ) : null}
    </td>
  )
}

function FeeTable({ who }: { who: Candidate }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-[0.95rem]">
        <thead>
          <tr className="border-b border-border text-fg-muted">
            {['Board', '9th class', '10th class', 'Both classes', ...(who === 'private' ? ['First-time extra'] : [])].map((h) => (
              <th key={h} className="py-2 pr-4">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {BOARD_FEES.map((b) => (
            <tr key={b.slug} className="border-b border-border align-top">
              <td className="py-2 pr-4 font-semibold">
                <Link href={boardPath(b.slug)} className="hover:text-accent">
                  {cityOf(b.slug)}
                </Link>
              </td>
              <Cell b={b} who={who} cls={0} />
              <Cell b={b} who={who} cls={1} />
              <Cell b={b} who={who} cls={2} />
              {who === 'private' ? <td className="whitespace-nowrap py-2 pr-4">{b.registration ? rs(b.registration) : 'Not listed'}</td> : null}
            </tr>
          ))}
          <tr className="border-b border-border align-top">
            <td className="py-2 pr-4 font-semibold">
              <Link href={boardPath('fbise')} className="hover:text-accent">
                Federal Board
              </Link>
            </td>
            {FBISE_FEE.single.map((n, i) => (
              <td key={i} className="whitespace-nowrap py-2 pr-4 font-semibold">
                {rs(n)}
              </td>
            ))}
            {who === 'private' ? <td className="whitespace-nowrap py-2 pr-4">{rs(FBISE_FEE.registration)}</td> : null}
          </tr>
        </tbody>
      </table>
    </div>
  )
}

export default async function Page({ params }: Props) {
  englishOnly(parseLocale((await params).locale), PATH)
  const stage = feeStageOn(pktToday())
  const closed = pktToday() > FEE_STAGES[2]!.to

  const answer = `10th class admission fees 2027 for a regular science student add up to Rs 3,480 in the Lahore board, Rs 3,500 in Gujranwala and Rs 2,980 in Rawalpindi with a single fee. ${
    stage
      ? `Punjab boards now take the ${stage.name.toLowerCase()}, until ${dateLabel(stage.to)}.`
      : closed
        ? 'The triple fee window of the Punjab boards ended on 11 January 2027; some boards take a late form with a daily fine.'
        : ''
  }`

  const faqs = [
    { q: 'What is the last date of matric admission 2027 in Punjab?', a: 'The double fee ends on 28 December 2026 and the triple fee on 11 January 2027 in all nine Punjab boards. Lahore and Gujranwala take no form after that. Rawalpindi, Multan, Sargodha and Sahiwal accept late forms with the triple fee and a daily fine.' },
    { q: 'What is the 10th class admission fee 2027 in the Lahore board?', a: 'Rs 3,480 with a single fee, for regular and private candidates: exam fee Rs 900, processing Rs 870, certificate Rs 1,000, development fund Rs 350, sports Rs 280 and scholarship Rs 80.' },
    { q: 'What is the 9th class admission fee 2027 in the Lahore board?', a: 'Rs 2,200 for a regular candidate and Rs 2,480 for a private candidate with a single fee. The difference is the Rs 280 sports fee.' },
    { q: 'Is the whole amount doubled with the double fee?', a: 'Not in the boards that print their late totals. In the Multan and DG Khan notices a regular 10th class form rises by one exam fee, not by the whole amount: Rs 4,300 to Rs 5,000 in Multan and Rs 2,830 to Rs 3,580 in DG Khan. The other notices only say double fee, so follow the amount on your challan.' },
    { q: 'Do government school students pay the matric admission fee?', a: 'Regular students of Punjab government schools were free of the exam fee only while the single fee ran, until 21 December 2026. They still paid processing and certificate charges. A form sent in the double or triple fee window pays the normal rate.' },
    { q: 'Matric ka admission fee 2027 kitna hai?', a: 'Lahore board mein 10th class ka kul Rs 3,480 aur 9th class (regular) ka Rs 2,200 hai, single fee ke sath. Double fee 28 December 2026 tak aur triple fee 11 January 2027 tak hai.' },
  ]

  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Results', url: resultsPath() }, { name: 'Matric admission fee 2027', url: PATH }]),
          faqJsonLd(faqs),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: TITLE, url: absoluteUrl(PATH), dateModified: MATRIC_FEE_UPDATED, inLanguage: 'en' },
        ]}
      />
      <PageHero
        title={TITLE}
        description={answer}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Results', href: resultsPath() }, { label: 'Matric admission fee 2027' }]}
        icon={Wallet}
        color="#0f766e"
        eyebrow="Admission fee"
      >
        <WhatsAppShare fact={answer} path={PATH} />
      </PageHero>
      <div className="container-wide mt-8 max-w-[960px] space-y-10">
        <p className="text-sm text-fg-muted">Updated {dateLabel(MATRIC_FEE_UPDATED)}. Amounts read from each board&apos;s own notice, linked below.</p>

        <section>
          <h2 className="font-display text-xl font-bold">Your fee: board, class and candidate</h2>
          <MatricFeePicker names={Object.fromEntries(BOARD_FEES.map((b) => [b.slug, `BISE ${cityOf(b.slug)}`]))} current={stage ? STAGE_ID[stage.name] : undefined} />
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Matric admission last date 2027</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  {['Fee', 'Nine Punjab boards', 'Federal Board'].map((h) => (
                    <th key={h} className="py-2 pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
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
          <p className="mt-3 text-sm text-fg-muted">
            Sources: <Source n={PBCC_REVISED} /> and <Source n={FBISE_NOTICE} />. The same Punjab notification starts the 10th class exam on 16 March 2027 and sets its result for 20 July 2027.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Regular candidates: 9th and 10th class admission fee 2027</h2>
          <p className="mt-2">Science group, single fee in bold, late fee below it.</p>
          <FeeTable who="regular" />
          <p className="mt-3 text-sm text-fg-muted">
            &quot;About&quot; marks our own sum: the single total plus the exam fee once more (double) or twice more (triple), the way Multan and DG Khan print it. Pay the amount on your challan. Arts without a practical costs the same in Lahore and usually Rs 50 to 100 less elsewhere. In Bahawalpur the Rs 1,400 certificate fee sits with class 9.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">Private candidates</h2>
          <p className="mt-2">A private candidate who sits a board exam for the first time adds the amount in the last column, once.</p>
          <FeeTable who="private" />
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">After 11 January 2027</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.95rem]">
            {BOARD_FEES.map((b) => (
              <li key={b.slug}>
                <strong>{cityOf(b.slug)}:</strong> {b.after} <span className="text-sm text-fg-muted">(<Source n={b.source} />)</span>
              </li>
            ))}
          </ul>
        </section>

        <p lang="ur" dir="rtl" className="font-urdu text-lg leading-loose">
          لاہور بورڈ میں دہم جماعت کی داخلہ فیس 2027 سنگل فیس کے ساتھ کل 3,480 روپے اور نہم (ریگولر) کی 2,200 روپے ہے۔ پنجاب کے تمام بورڈز میں ڈبل فیس 28 دسمبر 2026 تک اور ٹرپل فیس 11 جنوری 2027 تک ہے۔
        </p>

        <section>
          <h2 className="font-display text-xl font-bold">Questions</h2>
          <FAQAccordion faqs={faqs} locale="en" />
        </section>

        <p className="text-sm">
          More:{' '}
          <Link href={MATRIC_DATE_SHEET_PATH} className="underline">Matric date sheet 2027 Punjab board</Link>
          {' · '}
          <Link href={resultsPath()} className="underline">Board results Pakistan</Link>
        </p>
      </div>
    </div>
  )
}
