import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Locale } from '@zaviya/shared'
import { FAQAccordion } from '@/components/article/FAQAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { BRICKS_PATH, CEMENT_PATH, CONSTRUCTION_PATH, FERTILIZER_PATH, MATERIALS_SOURCE_URL, SARIA_PATH } from '@/lib/materials'
import { absoluteUrl, breadcrumbJsonLd, faqJsonLd } from '@/lib/seo'

export const day = (iso: string, month: 'short' | 'long' = 'long') => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric', timeZone: 'Asia/Karachi' })
export const monthName = (ym: string, month: 'short' | 'long' = 'long') => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString('en-GB', { month, year: 'numeric', timeZone: 'Asia/Karachi' })
export const rs = (n: number | undefined) => (n ? `Rs ${n.toLocaleString('en-US')}` : '—')
export const shareText = (text: string, path: string) => `${text} ${absoluteUrl(path)}?utm_source=whatsapp&utm_medium=share&utm_campaign=price`

const RELATED = [
  [CONSTRUCTION_PATH, 'Construction material price list'],
  [CEMENT_PATH, 'Cement price'],
  [SARIA_PATH, 'Saria rate'],
  [BRICKS_PATH, 'Bricks price'],
  [FERTILIZER_PATH, 'Urea and DAP price'],
  ['/petrol-price-today-pakistan', 'Petrol and diesel price'],
  ['/prices/grocery-price-list', 'Grocery price list'],
  ['/prices/punjab-rate-list', 'Punjab rate list'],
] as const

export function MaterialTable({ head, rows, minWidth = 420 }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; minWidth?: number }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full border-collapse text-start text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-border text-fg-muted">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`p-3 text-start font-medium ${i === 0 ? 'sticky start-0 bg-surface' : ''}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-border last:border-0">
              {r.cells.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="sticky start-0 bg-surface p-3 text-start font-semibold">{c}</th>
                ) : (
                  <td key={i} className="p-3 tabular-nums">{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="scroll-mt-24 font-display text-2xl font-bold">{title}</h2>
      {children}
    </section>
  )
}

export function Source({ children }: { children: ReactNode }) {
  return (
    <p className="mt-2 text-sm text-fg-muted">
      Source: <a href={MATERIALS_SOURCE_URL} target="_blank" rel="noopener" className="underline">Pakistan Bureau of Statistics</a>, {children}
    </p>
  )
}

/** The frame the five material pages share: breadcrumb, answer first, tables, related pages, questions */
export function MaterialPage(p: { locale: Locale; path: string; name: string; h1: string; intro: ReactNode; ur: string; share: string; dateModified: string; faqs: { q: string; a: string }[]; children: ReactNode }) {
  return (
    <div className="pb-10">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', url: '/' },
            { name: 'Prices', url: '/prices' },
            { name: p.name, url: p.path },
          ]),
          { '@context': 'https://schema.org', '@type': 'WebPage', name: p.h1, url: absoluteUrl(p.path), dateModified: p.dateModified, isBasedOn: MATERIALS_SOURCE_URL },
          faqJsonLd(p.faqs),
        ]}
      />
      <section className="border-b border-border bg-surface py-6 md:py-9">
        <div className="container-wide flex max-w-[1100px] flex-col gap-3">
          <nav aria-label="Breadcrumb" className="text-sm text-fg-muted">
            <Link href="/" className="hover:underline">Home</Link> › <Link href="/prices" className="hover:underline">Prices</Link> › {p.name}
          </nav>
          <h1 className="font-display text-[clamp(1.7rem,1.3rem+1.8vw,2.6rem)] font-extrabold leading-tight">{p.h1}</h1>
          <p>{p.intro}</p>
          <p lang="ur" dir="rtl">{p.ur}</p>
          <div>
            <a href={`https://wa.me/?text=${encodeURIComponent(shareText(p.share, p.path))}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-xl bg-whatsapp px-4 font-semibold text-white">Share on WhatsApp</a>
          </div>
        </div>
      </section>
      <div className="container-wide mt-6 max-w-[1100px] space-y-9">
        {p.children}
        <Section id="more" title="More prices">
          <ul className="mt-3 flex flex-wrap gap-2">
            {RELATED.filter(([href]) => href !== p.path).map(([href, label]) => (
              <li key={href}><Link href={href} className="chip">{label}</Link></li>
            ))}
          </ul>
        </Section>
        <FAQAccordion faqs={p.faqs} locale={p.locale} />
      </div>
    </div>
  )
}
