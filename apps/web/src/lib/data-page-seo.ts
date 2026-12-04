import type { DataPageFull } from '@zaviya/shared'

/** Pure title/description builders for the daily rate pages (petrol, gold, dollar). No server imports: unit tested. */

const pktDate = (now: Date) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'long', year: 'numeric' }).format(now)
const rs = (v: number) => `Rs ${v.toLocaleString('en-US', { maximumFractionDigits: 2 })}`

/** The diesel row of the petrol table, when there is one */
export function dieselPrice(page: Pick<DataPageFull, 'table'>): number | null {
  const row = page.table.find((r) => /diesel|hsd/i.test(r.label))
  const v = row ? Number(Object.values(row.values)[0]) : NaN
  return Number.isFinite(v) && v > 0 ? v : null
}

/** The announced next petrol price, from the table row "Petrol (Super) from 5 December (announced)" */
export function nextPetrol(page: Pick<DataPageFull, 'table'>): { value: number; day: string } | null {
  for (const r of page.table) {
    const m = r.label.match(/^Petrol.*\bfrom (\d{1,2} [A-Za-z]+) \(announced\)/)
    const v = Number(Object.values(r.values)[0])
    if (m && Number.isFinite(v) && v > 0) return { value: v, day: m[1]! }
  }
  return null
}

/** "Petrol Price Today in Pakistan, 4 December 2026: Rs 311 (diesel Rs 342)" */
export function dataPageTitle(page: Pick<DataPageFull, 'key' | 'title' | 'headline' | 'table'>, now: Date = new Date()): string {
  if (!page.headline) return page.title
  const diesel = page.key === 'petrol' ? dieselPrice(page) : null
  const next = page.key === 'petrol' ? nextPetrol(page) : null
  if (next) return `${page.title}, ${pktDate(now)}: ${rs(page.headline.value)}, from ${next.day.replace(/ (\w{3})\w*$/, ' $1')} ${rs(next.value)}`
  return `${page.title}, ${pktDate(now)}: ${rs(page.headline.value)}${diesel ? ` (diesel ${rs(diesel)})` : ''}`
}

/** "Petrol Rs 311 per litre, down Rs 1; diesel Rs 342 per litre. ..." (max 160 characters) */
export function dataPageDescription(page: Pick<DataPageFull, 'key' | 'title' | 'headline' | 'table' | 'intro' | 'source'>, now: Date = new Date()): string {
  const h = page.headline
  if (!h) return (page.intro ?? page.source).slice(0, 160)
  const move = h.change === 0 ? 'no change' : `${h.change > 0 ? 'up' : 'down'} ${rs(Math.abs(h.change))}`
  const diesel = page.key === 'petrol' ? dieselPrice(page) : null
  const unit = page.key === 'petrol' ? ' per litre' : ''
  const next = page.key === 'petrol' ? nextPetrol(page) : null
  const tail = next ? ` From ${next.day}: ${rs(next.value)} (announced).` : ' Every change with dates, history and source.'
  const s = `${h.label.replace(/ \/.*$/, '')} ${rs(h.value)}${unit} today (${pktDate(now)}), ${move}${diesel ? `; diesel ${rs(diesel)}${unit}` : ''}.${tail}`
  return s.length > 160 ? `${s.slice(0, 157).replace(/\s+\S*$/, '')}…` : s
}

export interface PriceChange { date: string; value: number; change: number }

/** Days on which the headline figure changed, newest first: [{date, value, change vs the previous recorded day}] */
export function priceChanges(days: { date: string; headline: number | null }[], max = 20): PriceChange[] {
  const asc = days.filter((d): d is { date: string; headline: number } => d.headline !== null).sort((a, b) => a.date.localeCompare(b.date))
  const out: PriceChange[] = []
  for (let i = 1; i < asc.length; i++) {
    const diff = Math.round((asc[i]!.headline - asc[i - 1]!.headline) * 100) / 100
    if (diff !== 0) out.push({ date: asc[i]!.date, value: asc[i]!.headline, change: diff })
  }
  return out.reverse().slice(0, max)
}
