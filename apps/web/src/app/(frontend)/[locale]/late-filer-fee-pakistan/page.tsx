import Link from 'next/link'
import type { ReactNode } from 'react'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { LatePenaltyCalculator } from '@/components/data/LatePenaltyCalculator'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { karachiDay } from '@/lib/basant-2027'
import { englishOnly } from '@/lib/english-only'
import { DUE, LATE_FILER_PATH, LATE_READ_ON, LINKS, nextReduction, REDUCTIONS, SURCHARGE } from '@/lib/late-filer'
import { parseLocale } from '@/lib/locale'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 1800

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`
const long = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: 'Late Filer Fee 2026: ATL Surcharge Rs 25,000 or Form ATL-U',
    description:
      'Filed your tax return after 31 October 2026? The ATL surcharge is now Rs 25,000 for an individual, or nothing with Form ATL-U. Penalty calculator, the dates it goes up, and the IRIS steps, from the law and the FBR notification.',
    enPath: LATE_FILER_PATH,
    absoluteTitle: true,
  })
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} rel="noopener" className="underline">
      {children}
    </a>
  )
}

function H({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-xl font-bold">{children}</h2>
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-[0.95rem]">
        <thead>
          <tr className="border-b border-border text-fg-muted">
            {head.map((h) => (
              <th key={h} className="py-2 pe-4 text-start">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border align-top">
              {r.map((c, j) => (
                <td key={j} className={`py-2 pe-4 ${j === 0 ? 'font-semibold' : ''}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  englishOnly(parseLocale((await params).locale), LATE_FILER_PATH)
  const today = karachiDay()
  const next = nextReduction(today)
  const companyLate = today > DUE.company
  const faqs = [
    { q: 'Late filer fee kitni hai 2026 mein?', a: 'Shakhs ke liye Rs 25,000, AOP ke liye Rs 50,000 aur company ke liye Rs 100,000. Yeh ATL surcharge hai, jo Finance Act 2026 ne Rs 1,000, Rs 10,000 aur Rs 20,000 se barhaya. Shakhs Form ATL-U de kar is se bach sakta hai.' },
    { q: 'What is Form ATL-U?', a: 'An online undertaking in IRIS for individuals who filed late. You declare that you will not buy or acquire any property for six months, and your name goes on the Active Taxpayers List without the Rs 25,000 surcharge.' },
    { q: 'Does Form ATL-U remove the late filing penalty too?', a: 'No. It covers only the surcharge under section 182A. The penalty for filing late is in section 182 and is separate.' },
    { q: 'When do the six months start?', a: 'On the date printed on the acknowledgement that IRIS issues after you submit Form ATL-U, not on the day you filed the return.' },
    { q: 'What happens if I buy property within the six months?', a: 'FBR can check registries and banks. You get an online hearing, and if the breach is proved the benefit ends from the date of the breach. Staying on the list then needs the surcharge.' },
    { q: 'Can a company or AOP use Form ATL-U?', a: 'No, the law gives this option to individuals only. A company pays Rs 100,000 and an AOP Rs 50,000.' },
    { q: 'What is the last date for a company tax return?', a: `For a company whose tax year ended between 1 January and 30 June 2026, it ${companyLate ? 'was' : 'is'} 31 December 2026. A company with any other year end had to file by 30 September.${companyLate ? ' A return filed now counts as late.' : ''}` },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Late filer fee', url: LATE_FILER_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Late filer fee 2026: ATL surcharge and Form ATL-U</h1>
          <p className="max-w-[720px] text-lg">
            An individual who files the tax return after the last date now pays <strong>Rs 25,000</strong> to get on the Active Taxpayers List (ATL). It was Rs 1,000 before July 2026. You pay <strong>nothing</strong> if you submit Form ATL-U and buy no property for six months.
          </p>
          {next ? (
            <p className="max-w-[720px] rounded-xl bg-accent-soft p-3">
              The separate late filing penalty is cut by <strong>{next.off}%</strong> if you file by <strong>{long(next.until)}</strong>. After that date it goes up.
            </p>
          ) : null}
          <DeskLine date={LATE_READ_ON} source="the Income Tax Ordinance and SRO 2097 on fbr.gov.pk" />
          <WhatsAppShare fact="Tax return late? ATL surcharge ab Rs 25,000 hai, magar Form ATL-U se bach sakte hain" path={LATE_FILER_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <H>ATL surcharge 2026</H>
          <Table head={['Who', 'Now', 'Before', 'Free with Form ATL-U']} rows={SURCHARGE.map((s) => [s.who, rs(s.now), rs(s.before), s.who === 'Individual' ? 'Yes' : 'No'])} />
          <p className="mt-3 text-sm text-fg-muted">
            Source: section 182A of the <Out href={LINKS.ordinance}>Income Tax Ordinance, amended to 30 June 2026</Out>. FBR&apos;s own <Out href={LINKS.atlPage}>ATL help page</Out> still showed the old amounts on 27 December 2026.
          </p>
        </section>
        <section>
          <H>How to use Form ATL-U in IRIS</H>
          <ol className="mt-3 list-decimal space-y-2 ps-5">
            <li>File the return for the latest tax year first. The form does not replace it.</li>
            <li>Log in to <Out href={LINKS.iris}>IRIS</Out> and open the <strong>Declaration</strong> menu, then <strong>Return Statements (Original for TY 2026 and onwards)</strong>.</li>
            <li>Choose <strong>Undertaking by late filers for inclusion in ATL</strong>.</li>
            <li>Check your name, CNIC or NTN, tax year, and the date and acknowledgement number of your return. Then submit.</li>
            <li>Save the IRIS acknowledgement. Your six months start on its date.</li>
            <li>Check your status by SMS to 9966: see <Link href="/atl-filer-status-check-pakistan" className="underline">how to check if you are a filer</Link>.</li>
          </ol>
          <p className="mt-3 text-sm text-fg-muted">
            The rule is <Out href={LINKS.sro}>SRO 2097(I)/2026 of 10 November</Out>. The menu names were <Out href={LINKS.irisMenu}>reported by Qanoon Markaz on 5 December</Out>; on 1 December <Out href={LINKS.formMissing}>ProPakistani</Out> wrote that the form was still missing. We have not opened an IRIS account to test it.
          </p>
        </section>
        <section>
          <H>Surcharge or Form ATL-U: which one?</H>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            <li><strong>Buying a house, plot or any other property by mid 2027?</strong> Pay the surcharge. The undertaking covers ownership and beneficial interest, not only a purchase in your own name.</li>
            <li><strong>Not buying anything?</strong> Form ATL-U saves Rs 25,000.</li>
            <li><strong>Not sure about a car?</strong> The rule says &quot;any property&quot; and does not define it. Ask FBR before you buy one in those six months.</li>
          </ul>
        </section>
        <section>
          <H>Late filing penalty: calculator</H>
          <p className="mt-2">
            This is a second charge, under section 182. It is Rs 1,000 or 0.1% of your tax for each day, whichever is higher. The minimum is Rs 10,000 if 75% or more of your income is salary and Rs 50,000 for everyone else. It cannot go over 200% of your tax.
          </p>
          <LatePenaltyCalculator today={today} />
          <Table head={['Return filed by', 'Penalty reduced by']} rows={[...REDUCTIONS.map((r) => [long(r.until), `${r.off}%`]), ['Later', 'No reduction']]} />
          <p className="mt-3 text-sm text-fg-muted">
            The months count from 31 October 2026, the extended last date for individuals and AOPs. The law does not say if the minimum applies before or after the reduction, so treat the result as an estimate. FBR must pass a written order and hear you before it can collect the penalty; you may also pay it yourself.
          </p>
        </section>
        <section>
          <H>What else a late return costs</H>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            <li>No income tax refund is issued until you are on the list.</li>
            <li>A loss of that tax year cannot be carried forward.</li>
            <li>That period does not count towards extra payment for a delayed refund.</li>
          </ul>
        </section>
        <section>
          <H>Companies: 31 December 2026</H>
          <p className="mt-2">
            A company with a tax year that ended between 1 January and 30 June 2026 {companyLate ? 'had to file by' : 'must file by'} <strong>31 December 2026</strong> (<Out href={LINKS.dueDates}>FBR due dates</Out>). Any other company had until 30 September. See the <Link href="/income-tax-return-deadline-pakistan" className="underline">tax return last date and filing steps</Link>.
          </p>
        </section>
        <FAQAccordion faqs={faqs} locale="en" />
        <p className="text-sm text-fg-muted">This page explains the law in simple words. It is not tax advice.</p>
      </div>
    </div>
  )
}
