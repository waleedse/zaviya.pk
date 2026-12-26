import Link from 'next/link'
import type { ReactNode } from 'react'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { PassportOfficeFinder } from '@/components/data/PassportOfficeFinder'
import { DeskLine } from '@/components/seo/DeskLine'
import { JsonLd } from '@/components/seo/JsonLd'
import { WhatsAppShare } from '@/components/share/WhatsAppShare'
import { karachiDay } from '@/lib/basant-2027'
import { englishOnly } from '@/lib/english-only'
import { parseLocale } from '@/lib/locale'
import { DELIVERY, findFee, rs } from '@/lib/passport-fees'
import { LINKS, LONG_HOURS, NADRA_COUNTERS, OFFICES, pakIdLine, PASSPORT_OFFICE_PATH, READ_ON } from '@/lib/passport-offices'
import { shortDay } from '@/lib/pk-dates-2027'
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd } from '@/lib/seo'

export const revalidate = 3600

const checked = `${shortDay(READ_ON)} 2026`
const count = NADRA_COUNTERS.length

export async function generateMetadata() {
  return buildPageMetadata({
    locale: 'en',
    title: `Passport at NADRA Office: ${count} Counters, Timings, Phones`,
    description: `Passport counters inside NADRA offices in Lahore, Karachi and ${count - 6} other towns: address, phone and timings, which ones are open 24 hours, documents and fee. Official list, checked ${checked}.`,
    enPath: PASSPORT_OFFICE_PATH,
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
  englishOnly(parseLocale((await params).locale), PASSPORT_OFFICE_PATH)
  const fee = findFee(5, 36)!
  const faqs = [
    { q: 'Kya NADRA office se passport ban sakta hai?', a: `Haan. Passport department ki list mein ${count} NADRA daftar hain jahan passport counter hai. 17 December 2026 ko department ne elaan kiya ke yeh sahulat mulk bhar ke NADRA registration centres par hai, magar nayi centres ki list abhi nahi chhapi. Jane se pehle apne centre se pooch lein.` },
    { q: 'Which NADRA offices make passports in Karachi?', a: 'Three are on the official list: NADRA Mega Center Nazimabad (24 hours, 021-90393174), NADRA Mega Center Siemens Chowrangi (24 hours, 021-8503479) and Rafi Mall, Malir.' },
    { q: 'Which NADRA offices make passports in Lahore?', a: 'Three mega centres: Egerton Road near Shimla Pahari (24 hours, 042-99205150), Peco Road in Township and Sanda Road near M.A.O College. Peco Road and Sanda Road work in the morning and evening.' },
    { q: 'Is there a passport counter at NADRA in Rawalpindi or Islamabad?', a: 'The official list names none inside a NADRA office in either city. The nearest is the NADRA centre in Taxila. The G-10/4 passport office in Islamabad is open 24 hours, and the Rawalpindi passport office also has an evening shift.' },
    { q: 'What are the NADRA passport office timings?', a: 'Counters in ordinary NADRA offices: Monday to Friday, 8 am to 4 pm, with a break from 1:00 to 1:30 pm. The mega centres in Lahore and Karachi run longer shifts, Monday to Sunday.' },
    { q: 'Can I apply in a city that is not on my CNIC?', a: 'Yes. Under Passport Rule 6 of 2021 a citizen may apply at any passport office, whatever address is on the CNIC.' },
  ]
  return (
    <div className="pb-10">
      <JsonLd data={[breadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: 'Passport at NADRA office', url: PASSPORT_OFFICE_PATH }]), faqJsonLd(faqs)]} />
      <section className="border-b border-border bg-surface py-8 md:py-12">
        <div className="container-wide flex flex-col items-start gap-4">
          <h1 className="font-display text-[clamp(1.9rem,1.4rem+2vw,3rem)] font-extrabold leading-tight">Passport at a NADRA office: counters, timings and phones</h1>
          <p className="max-w-[720px] text-lg">
            You can apply for a passport at <strong>{count} NADRA offices</strong> named on the passport department&apos;s list, besides {OFFICES.length - count} ordinary passport offices and counters. Three counters stay open 24 hours: Egerton Road in Lahore, and Nazimabad and Siemens Chowrangi in Karachi.
          </p>
          <DeskLine date={READ_ON} source="the office list and timings on dgip.gov.pk" />
          <WhatsAppShare fact={`Passport ab NADRA daftar se bhi: ${count} counters ka pata, phone aur timing`} path={PASSPORT_OFFICE_PATH} />
        </div>
      </section>
      <div className="container-wide mt-8 max-w-[860px] space-y-8">
        <section>
          <H>What changed in December 2026</H>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            <li>On 17 December the <Out href={LINKS.home}>passport department</Out> announced passport services at NADRA registration centres across the country.</li>
            <li>The number is not settled: the Prime Minister spoke of about 988 centres (<Out href={LINKS.arabNews}>Arab News</Out>), the Interior Minister of 968 (<Out href={LINKS.independent}>Daily Independent</Out>).</li>
            <li>We found no published list of the new centres on {checked}. The {count} below are the ones the department names with an address. For any other centre, call NADRA on <a href="tel:1777" className="underline">1777</a> before you travel.</li>
            <li>{pakIdLine(karachiDay())}</li>
          </ul>
        </section>
        <section>
          <H>NADRA offices with a passport counter</H>
          {['Punjab', 'Sindh', 'Khyber Pakhtunkhwa'].map((p) => (
            <div key={p} className="mt-4">
              <h3 className="font-semibold">{p}</h3>
              <Table head={['Office', 'Address', 'Phone']} rows={NADRA_COUNTERS.filter((o) => o.province === p).map((o) => [o.name, o.address, o.phone || 'Not listed'])} />
            </div>
          ))}
          <p className="mt-3 text-sm text-fg-muted">
            Source: <Out href={LINKS.offices}>DGIP office list</Out>, read on {checked}. The list has no such counter for Islamabad, Balochistan, Gilgit-Baltistan or Azad Kashmir.
          </p>
        </section>
        <section>
          <H>Passport office timings</H>
          <p className="mt-2">Most offices and counters: <strong>Monday to Friday, 8 am to 4 pm</strong>, with a prayer and lunch break from 1:00 to 1:30 pm. They close on public holidays. These offices work longer, Monday to Sunday:</p>
          <Table head={['Office', 'Open']} rows={LONG_HOURS.map((o) => [o.name, o.allNight ? '24 hours' : 'Morning and evening, 8 am to midnight'])} />
          <p className="mt-3">
            The two official pages differ on Peco Road and Sanda Road: the <Out href={LINKS.rules}>timings table</Out> gives an evening shift to midnight, the office list says until 10:30 pm. Go before 10 pm.
          </p>
        </section>
        <section>
          <H>Find any passport office</H>
          <PassportOfficeFinder />
        </section>
        <section>
          <H>What to bring</H>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            <li><strong>Adults:</strong> original CNIC or NICOP with a photocopy, and the old passport with a photocopy if you had one.</li>
            <li><strong>Government employees:</strong> a no objection certificate from the department.</li>
            <li><strong>Children under 10:</strong> original B-form (CRC) or family registration certificate with a photocopy.</li>
            <li><strong>Children of 10 and above:</strong> an updated CRC with fingerprints and photograph, or a juvenile card.</li>
            <li><strong>Every child:</strong> one parent or the legal guardian in person, with the original CNICs or passports of both parents.</li>
            <li><strong>Lost passport:</strong> a police report with the old passport number.</li>
          </ul>
          <p className="mt-3 text-sm text-fg-muted">Source: <Out href={LINKS.rules}>DGIP requirements</Out>. Divorced parents, guardians and dual nationals need more papers, listed there.</p>
        </section>
        <section>
          <H>Fee and delivery</H>
          <p className="mt-2">
            A 5-year passport with 36 pages costs {rs(fee.normal)} normal ({DELIVERY.normalDays} working days) or {rs(fee.urgent)} urgent ({DELIVERY.urgentDays} working days). You pay by QR code from a banking app or wallet at the end of the process. We found no separate charge announced for NADRA counters. See the <Link href="/passport-fee-pakistan" className="underline">full passport fee chart</Link> for 72 pages and 10 years, and the <Link href="/cnic-fee-pakistan" className="underline">NADRA CNIC fee</Link>.
          </p>
        </section>
        <FAQAccordion faqs={faqs} locale="en" />
      </div>
    </div>
  )
}
