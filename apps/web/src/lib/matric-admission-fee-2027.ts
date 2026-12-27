import type { NoticeLink } from './date-sheet-2027'

/**
 * Facts for /results/matric-admission-fee-2027. Every amount was read from the scanned notice linked beside it on 27 Dec 2026
 * (science group, first annual exam 2027). Totals are sums of the lines printed in the notice, or the printed total.
 */

/** Day the facts below last changed */
export const MATRIC_FEE_UPDATED = '2026-12-27'

export const PBCC_REVISED: NoticeLink = {
  label: 'Punjab boards committee (PBCC) notification, 11 December 2026 (PDF)',
  url: 'https://data.biselahore.com/dt/cms/2026/12/RevAdmSch_SSCA27-1797006380268.pdf',
}

/** 9th class, 10th class, both classes together */
export type Triple = readonly [number, number, number]
export type Candidate = 'regular' | 'private'
export type FeeStageName = 'single' | 'double' | 'triple'

interface FeeSet {
  single: Triple
  /** Exam fee inside the single total for one class. Absent when the notice does not print it alone. */
  exam?: number
  /** Totals the notice itself prints for late forms */
  double?: Triple
  triple?: Triple
}

export interface BoardFee {
  slug: string
  regular: FeeSet
  private: FeeSet
  /** Extra charge for a private candidate who sits a board exam for the first time */
  registration?: number
  /** What the notice says about forms after 11 January 2027 */
  after: string
  note?: string
  source: NoticeLink
}

export const BOARD_FEES: BoardFee[] = [
  {
    slug: 'bise-lahore',
    regular: { single: [2200, 3480, 4380], exam: 900 },
    private: { single: [2480, 3480, 4380], exam: 900 },
    after: 'No form is taken after 11 January 2027.',
    note: 'The fee table lists no registration charge.',
    source: { label: 'BISE Lahore notifications 1603 and 1604-DSF, 14 November 2026', url: 'https://data.biselahore.com/dt/cms/2026/11/Admission_Schedule_SSC_First_Annual_Examination_2027-1794808977259.pdf' },
  },
  {
    slug: 'bise-gujranwala',
    regular: { single: [2200, 3500, 4400], exam: 900 },
    private: { single: [2550, 3850, 4800], exam: 950 },
    registration: 1500,
    after: 'No form is taken after the schedule ends on 11 January 2027.',
    source: { label: 'BISE Gujranwala notification 85/26, 14 November 2026', url: 'https://www.bisegrw.edu.pk/download/general/2026/Admission_matric.pdf' },
  },
  {
    slug: 'bise-faisalabad',
    regular: { single: [1700, 3650, 4280], double: [2350, 4280, 5580], triple: [3000, 4930, 6880] },
    private: { single: [2150, 3680, 4280], double: [2880, 4380, 5580], triple: [3580, 5080, 6880] },
    registration: 1200,
    after: 'The notice gives no late date after 11 January 2027.',
    source: { label: 'BISE Faisalabad press release 07 (revised), 14 November 2026', url: 'https://www.bisefsd.edu.pk/downloads/uploads/83108c7d384c4be59adf5157e64d67b1-REVISED--Fees-Schedule-SSC-1st-Annual-Exam-2027.pdf' },
  },
  {
    slug: 'bise-rawalpindi',
    regular: { single: [1880, 2980, 3780], exam: 800 },
    private: { single: [2880, 3980, 4830], exam: 850 },
    registration: 1150,
    after: 'Triple fee plus Rs 200 a day from 12 January to 28 February 2027.',
    source: { label: 'BISE Rawalpindi admission and fee schedule 2027', url: 'https://www.biserawalpindi.edu.pk/Content/Uploads/Documents/588f8610-0863-4c52-be87-05791c8f0c23_SCHEDULE.pdf' },
  },
  {
    slug: 'bise-multan',
    regular: { single: [2900, 4300, 5000], double: [3600, 5000, 6400], triple: [4300, 5700, 7800] },
    private: { single: [2950, 4350, 5100], double: [3700, 5100, 6600], triple: [4450, 5850, 8100] },
    registration: 1200,
    after: 'Triple fee plus Rs 500 a day from 12 January to 6 March 2027.',
    source: { label: 'BISE Multan notification DSF/435, 16 November 2026', url: 'https://drive.google.com/file/d/1zWtyRMNIfUWUdgBROBOj-IWCgxYzikEA/view' },
  },
  {
    slug: 'bise-sargodha',
    regular: { single: [2730, 3730, 4630] },
    private: { single: [2780, 3780, 4730] },
    registration: 3330,
    after: 'Triple fee plus Rs 500 a day from 12 January 2027.',
    note: 'The exam fee is printed together with the funds, so we do not work out the late totals.',
    source: { label: 'BISE Sargodha press note 24, 16 November 2026', url: 'https://www.bisesargodha.edu.pk/uploads/news/48b8e881-6c1b-4cde-80f3-1395866c5007_AdmissionSchedulePDFSSC2027.pdf' },
  },
  {
    slug: 'bise-bahawalpur',
    regular: { single: [4475, 3075, 4025], exam: 950 },
    private: { single: [4475, 3075, 5425], exam: 950 },
    registration: 2150,
    after: 'A daily fine of Rs 500 or Rs 100 under the board rules.',
    note: 'The Rs 1,400 certificate fee is taken once, with class 9; a 10th class candidate who has not paid it adds it. First-time private candidates pay Rs 2,150: registration, sports and scholarship.',
    source: { label: 'BISE Bahawalpur notification 411, 14 November 2026', url: 'https://drive.google.com/file/d/1dHosB8IMfQ37OAHU8x6OFWwzUxsWucXP/view' },
  },
  {
    slug: 'bise-dg-khan',
    regular: { single: [2130, 2830, 3580], double: [2880, 3580, 5080], triple: [3630, 4330, 6580] },
    private: { single: [2280, 2980, 3880], double: [3180, 3880, 5680], triple: [4080, 4780, 7480] },
    registration: 1500,
    after: 'The page we read gives no late date after 11 January 2027.',
    source: { label: 'BISE DG Khan notification 7193, 14 November 2026', url: 'https://bisedgkhan.edu.pk/Pdf/6afac771ad370_FEESCHEDULE.pdf' },
  },
  {
    slug: 'bise-sahiwal',
    regular: { single: [1850, 2850, 3550], exam: 700 },
    private: { single: [1900, 2900, 3650], exam: 750 },
    registration: 1000,
    after: 'Triple fee plus Rs 500 a day until 28 February 2027.',
    source: { label: 'BISE Sahiwal revised notification 2245, 12 December 2026', url: 'https://www.bisesahiwal.edu.pk/downloads/FEEADM10A27EXT.pdf' },
  },
]

export const FBISE_FEE = { single: [2700, 2700, 5400] as Triple, registration: 1700 }

export interface FeeAnswer {
  amount: number
  /** false = our own sum: single total plus the exam fee once (double) or twice (triple) more */
  printed: boolean
}

/** Total for one class choice (0 = 9th, 1 = 10th, 2 = both). Undefined when the notice does not let us work it out. */
export function matricFee(b: BoardFee, who: Candidate, cls: 0 | 1 | 2, stage: FeeStageName): FeeAnswer | undefined {
  const f = b[who]
  if (stage === 'single') return { amount: f.single[cls], printed: true }
  const own = f[stage]
  if (own) return { amount: own[cls], printed: true }
  if (!f.exam) return undefined
  return { amount: f.single[cls] + f.exam * (cls === 2 ? 2 : 1) * (stage === 'double' ? 1 : 2), printed: false }
}
