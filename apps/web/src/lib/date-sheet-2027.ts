/**
 * Facts for /results/matric-date-sheet-2027. Every date was read from the notice linked beside it (22 Dec 2026) or is
 * labelled as a news report. When a board issues its paper-wise sheet: add it here, move UPDATED, and say so in the answer.
 */

/** Day the facts below last changed (visible date and JSON-LD dateModified) */
export const DATE_SHEET_UPDATED = '2026-12-22'

export interface NoticeLink {
  label: string
  url: string
}

export const LAHORE_NOTICE: NoticeLink = {
  label: 'BISE Lahore notification 1604-DSF, 14 November 2026 (PDF)',
  url: 'https://data.biselahore.com/dt/cms/2026/11/Admission_Schedule_SSC_First_Annual_Examination_2027-1794808977259.pdf',
}
export const MULTAN_NOTICE: NoticeLink = {
  label: 'BISE Multan notification DSF/484, 11 December 2026',
  url: 'https://web.bisemultan.edu.pk/notification-regarding-revised-schedule-for-online-submission-of-admission-forms-and-fee-for-ssc-9th-10th-first-annual-examination-2027/',
}
export const SAHIWAL_NOTICE: NoticeLink = {
  label: 'BISE Sahiwal revised notification, 12 December 2026 (PDF)',
  url: 'https://bisesahiwal.edu.pk/downloads/FEEADM10A27EXT.pdf',
}
export const RAWALPINDI_NOTICE: NoticeLink = {
  label: 'BISE Rawalpindi notification M.S./121/2026, 12 December 2026 (PDF)',
  url: 'https://biserawalpindi.edu.pk/Content/Uploads/Documents/4f8a4b1a-6865-4086-b147-8c85b7288e3d_Revised%20Admission%20And%20Fee%20Schedule%20For%20SSC%20Ist%20Annual%202027.pdf',
}
export const FBISE_NOTICE: NoticeLink = {
  label: 'FBISE notification, 30 November 2026 (PDF)',
  url: 'https://www.fbise.edu.pk/notifications/Fee_Notification_SSC_Pakistan_2027.pdf',
}
export const QUETTA_SHEET: NoticeLink = {
  label: 'BBISE Quetta date sheet, 16 October 2026 (PDF)',
  url: 'https://bbise.edu.pk/uploads/notifications/202610/c00ab59f978848ae9b09319b838b6eac.pdf',
}
export const MOCK_REPORT: NoticeLink = {
  label: 'ProPakistani, 21 December 2026',
  url: 'https://propakistani.pk/2026/12/21/punjab-announces-mock-exam-date-sheet-for-classes-9-and-10/',
}
export const RESULT_REPORT: NoticeLink = {
  label: 'Bloom Pakistan',
  url: 'https://bloompakistan.com/punjab-announces-matric-exam-schedule-for-2027/',
}
export const INTER_ORDER_REPORT: NoticeLink = {
  label: 'TechJuice, 22 December 2026',
  url: 'https://www.techjuice.pk/punjab-clarifies-class-12-examination-schedule/',
}
export const INTER_ORDER_REPORT_2: NoticeLink = {
  label: 'ProPakistani, 22 December 2026',
  url: 'https://propakistani.pk/2026/12/22/punjab-issues-clarification-about-class-12-exam-schedule/',
}
/** Last year's official sheet: shows the order of the papers and that class 9 sat after class 10 */
export const SHEET_2026: NoticeLink = {
  label: 'BISE Gujranwala SSC first annual 2026 date sheet (PDF)',
  url: 'https://www.bisegrw.edu.pk/download/datesheet/2026/DATESHEET%20SSC%202026.pdf',
}

export const PUNJAB_START = '2027-03-16'
export const FBISE_START = '2027-03-18'

/** Punjab admission form windows (PBCC letter of 11 Dec 2026, printed in the Multan, Rawalpindi and Sahiwal notices) */
export const FEE_STAGES: { name: string; from: string; to: string }[] = [
  { name: 'Single fee', from: '2026-11-10', to: '2026-12-21' },
  { name: 'Double fee', from: '2026-12-22', to: '2026-12-28' },
  { name: 'Triple fee', from: '2026-12-29', to: '2027-01-11' },
]

/** Fee stage on a Pakistan day (YYYY-MM-DD), or undefined after the last common window */
export const feeStageOn = (day: string) => FEE_STAGES.find((s) => day >= s.from && day <= s.to)

export interface MockPaper {
  date: string
  class9: string
  class10: string
  time: string
}

const both = (date: string, subject: string, time = '10:00 am to 12:00 pm'): MockPaper => ({ date, class9: subject, class10: subject, time })

/** Phase II of the Punjab Mock Examination Plan 2026-27, as reported by ProPakistani on 21 Dec 2026 */
export const MOCK_PHASE_2: MockPaper[] = [
  both('2027-01-20', 'Physics; Communication Skills and Personal Grooming (technical)'),
  { date: '2027-01-21', class9: 'Islamiat', class10: 'Pakistan Studies', time: '10:00 am to 1:00 pm' },
  both('2027-01-22', 'Chemistry; General Science'),
  both('2027-01-25', 'Biology; Computer Science and Entrepreneurship'),
  both('2027-01-26', 'Mathematics', '10:00 am to 12:30 pm'),
  both('2027-01-27', 'English', '10:00 am to 12:30 pm'),
  both('2027-01-28', 'Tarjuma-tul-Quran-ul-Majeed'),
  both('2027-01-29', 'Urdu', '10:00 am to 12:30 pm'),
  both('2027-02-01', 'Health Sciences, Agriculture Sciences, Fashion Designing, ICT'),
]

/** Main papers of the official 2026 sheet of BISE Gujranwala (first group / second group on the same day) */
export const LAST_YEAR: { subject: string; class10: string; class9: string }[] = [
  { subject: 'English', class10: '2026-03-30', class9: '2026-04-20' },
  { subject: 'Physics', class10: '2026-04-01', class9: '2026-04-22' },
  { subject: 'Tarjuma-tul-Quran', class10: '2026-04-03', class9: '2026-04-24' },
  { subject: 'Biology / Computer Science', class10: '2026-04-06', class9: '2026-05-06' },
  { subject: 'Chemistry / General Science', class10: '2026-04-08', class9: '2026-04-27' },
  { subject: 'Urdu', class10: '2026-04-10', class9: '2026-04-29' },
  { subject: 'Mathematics', class10: '2026-04-13', class9: '2026-05-04' },
  { subject: 'Pakistan Studies (10th) / Islamiat (9th)', class10: '2026-04-15', class9: '2026-05-08' },
]
