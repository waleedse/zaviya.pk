/**
 * Stamp duty in Punjab for /stamp-paper-price-list-pakistan. Edit this file only.
 * Source: Schedule I of the Stamp Act 1899 on the Punjab Code (PDF made 1 January 2027, with Act XXIV of 6 May 2026 and
 * Act LXX of 7 December 2026 worked in). Budget laws change it, usually from 1 July: read the PDF again and set STAMP_READ_ON.
 */
export const STAMP_PATH = '/stamp-paper-price-list-pakistan'
export const STAMP_READ_ON = '2027-01-02'

export const STAMP_SOURCES = {
  act: 'https://punjabcode.punjab.gov.pk/en/show_article/AzVdaAI1Wm8-',
  amendment: 'https://punjabcode.punjab.gov.pk/uploads/articles/70-lxx-of-2026-stamp-2nd-amd-act-2026-_compressed-pdf.pdf',
  portal: 'https://es.punjab-zameen.gov.pk/',
  faq: 'https://es.punjab-zameen.gov.pk/eStampBORPortal/ChallanFormView/HelpFAQs',
  printing: 'https://www.dawn.com/news/1980696',
  january: 'https://dunyanews.tv/en/Pakistan/931515-punjab-govt-hikes-stamp-paper-fees-from-jan-2026',
  sindh: 'https://sja.gos.pk/assets/Updated_Laws/Stamp%20Act%2C%201899.pdf',
}

/** document, fixed duty in rupees, article of Schedule I */
export type StampRow = readonly [string, number, string]

export const STAMP_GROUPS: readonly { title: string; rows: readonly StampRow[] }[] = [
  {
    title: 'Everyday papers',
    rows: [
      ['Affidavit or declaration', 300, '4'],
      ['General agreement (work, business, settlement)', 500, '5(d)'],
      ['Cancelling an earlier document', 500, '17'],
      ['Divorce deed', 1000, '29'],
      ['Adoption deed', 100, '3'],
      ['Surety or indemnity bond above Rs1,000', 100, '57, 34'],
    ],
  },
  {
    title: 'Property and power of attorney',
    rows: [
      ['Agreement to sell a house, plot or land', 3000, '5(cc)'],
      ['Power of attorney without the right to sell property', 2000, '48(a)'],
      ['Power of attorney to sell property, given free to close family', 3000, '48(bb)'],
      ['Ending a lease early', 1000, '61'],
    ],
  },
  {
    title: 'Business and loans',
    rows: [
      ['Partnership deed, capital up to Rs10,000', 200, '46'],
      ['Partnership deed, larger capital', 1000, '46'],
      ['Promissory note on demand, up to Rs250,000', 200, '49'],
      ['Promissory note on demand, up to Rs500,000', 300, '49'],
      ['Promissory note on demand, above Rs500,000', 500, '49'],
    ],
  },
]

export const STAMPS: readonly StampRow[] = STAMP_GROUPS.flatMap((g) => g.rows)
export const stampFor = (label: string) => STAMPS.find((r) => r[0] === label)?.[1]

/** Home let for one year or less: [yearly rent up to, duty] */
export const HOME_RENT: readonly (readonly [number, number])[] = [
  [300_000, 3000],
  [500_000, 5000],
  [1_200_000, 7000],
  [2_000_000, 15000],
  [Infinity, 25000],
]

export const homeRentDuty = (monthly: number) => (monthly > 0 ? HOME_RENT.find(([max]) => monthly * 12 <= max)![1] : null)
