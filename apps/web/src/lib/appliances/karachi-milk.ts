/**
 * Official retail price of fresh milk in Karachi, as notified by the Commissioner, since March 2018.
 * Each row was read in the report linked beside it (28 Dec 2026). `null` = the report does not give that level.
 * On a new notification add a row at the top; the page's current price comes from the official list, not from here.
 */
export type MilkStep = { date: string; label: string; farm: number | null; wholesale: number | null; retail: number; source: string; publisher: 'Dawn' }

export const KARACHI_MILK_CHECKED = '2026-12-28'

export const KARACHI_MILK_STEPS: MilkStep[] = [
  { date: '2026-12-17', label: '17 December 2026', farm: 222, wholesale: 234, retail: 250, source: 'https://www.dawn.com/news/2052009', publisher: 'Dawn' },
  { date: '2026-04-01', label: 'April 2026', farm: 215, wholesale: null, retail: 240, source: 'https://www.dawn.com/news/1987627', publisher: 'Dawn' },
  { date: '2025-11-27', label: 'November 2025', farm: 200, wholesale: 208, retail: 220, source: 'https://www.dawn.com/news/1957751', publisher: 'Dawn' },
  { date: '2024-06-13', label: 'June 2024', farm: 195, wholesale: 205, retail: 220, source: 'https://www.dawn.com/news/1840024', publisher: 'Dawn' },
  { date: '2023-10-03', label: 'October 2023', farm: null, wholesale: 188, retail: 200, source: 'https://www.dawn.com/news/1779189', publisher: 'Dawn' },
  { date: '2022-12-16', label: 'December 2022', farm: 163, wholesale: 170, retail: 180, source: 'https://www.dawn.com/news/1726713', publisher: 'Dawn' },
  { date: '2022-10-25', label: 'October 2022', farm: 153, wholesale: 160, retail: 170, source: 'https://www.dawn.com/news/1716881', publisher: 'Dawn' },
  { date: '2021-12-09', label: 'December 2021', farm: 105, wholesale: 110, retail: 120, source: 'https://www.dawn.com/news/1662863', publisher: 'Dawn' },
  { date: '2018-03-01', label: 'March 2018', farm: 85, wholesale: 88, retail: 94, source: 'https://www.dawn.com/news/1662863', publisher: 'Dawn' },
]

export const isKarachiMilk = (slug: string, city: string) => slug === 'fresh-milk-price' && city.toLowerCase() === 'karachi'

/** What a household pays at the official price: common quantities, and a month at one litre a day. */
export const milkQuantities = (perLitre: number) =>
  [
    { label: 'Half litre', litres: 0.5 },
    { label: '1 litre', litres: 1 },
    { label: '2 litres', litres: 2 },
    { label: '5 litres', litres: 5 },
    { label: '1 litre a day for 30 days', litres: 30 },
  ].map((q) => ({ label: q.label, cost: Math.round(q.litres * perLitre) }))

export const milkRiseSince2018 = () => {
  const first = KARACHI_MILK_STEPS.at(-1)!
  const last = KARACHI_MILK_STEPS[0]!
  return { from: first.retail, to: last.retail, pct: Math.round(((last.retail - first.retail) / first.retail) * 100) }
}

/** The farmers' warning is about 1 January 2027; after that day the sentence would be stale. */
export const farmersWarningOpen = (now: Date) => now.getTime() < Date.parse('2027-01-01T00:00:00+05:00')
