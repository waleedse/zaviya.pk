/**
 * Facts for /results/inter-date-sheet-2027. Every date was read from the notice linked beside it (23 Dec 2026) or is
 * labelled as a report. When a board gives a 2027 date or its paper-wise sheet: add it here, move INTER_DATE_SHEET_UPDATED,
 * and change the answer on the page.
 */
import type { NoticeLink } from './date-sheet-2027'

/** Day the facts below last changed (visible date, JSON-LD dateModified and sitemap lastmod) */
export const INTER_DATE_SHEET_UPDATED = '2026-12-23'

export const ABBOTTABAD_NOTICE: NoticeLink = {
  label: 'BISE Abbottabad notification 1484, 8 December 2026',
  url: 'https://biseatd.edu.pk/uploads/images/news_notifications/Notification%20Admission%20HSSC%20A-I%202027.jpeg',
}
/** The poster carries the FBISE name, but it was found only on this site, not on fbise.edu.pk */
export const FBISE_POSTER_REPORT: NoticeLink = {
  label: 'FBISE announcement as carried by Pakadmissions, 21 November 2026',
  url: 'https://www.pakadmissions.com/fbise-ssc-hssc-1st-annual-examinations-2027-date',
}
export const FBISE_PATTERN: NoticeLink = {
  label: 'FBISE notification, 7 August 2026 (PDF)',
  url: 'https://www.fbise.edu.pk/notifications/Notification_of_50_percent_Pattern_2026.pdf',
}
export const FBISE_SHEET_2026: NoticeLink = {
  label: 'FBISE HSSC date sheet, 16 April 2026 (PDF)',
  url: 'https://www.fbise.edu.pk/datesheet/datesheets26/hssc_1A26_updated.pdf',
}
export const PBCC_2026: NoticeLink = {
  label: 'Punjab Boards Committee of Chairmen notification, 19 February 2026 (PDF, BISE Sahiwal)',
  url: 'https://www.bisesahiwal.edu.pk/downloads/ADM12A26FEEEXT2.pdf',
}
export const SAHIWAL_FORMS_2026: NoticeLink = {
  label: 'BISE Sahiwal notification, 17 January 2026 (PDF)',
  url: 'https://www.bisesahiwal.edu.pk/downloads/FEEADM12A26.pdf',
}
export const GUJRANWALA_SHEET_2026: NoticeLink = {
  label: 'BISE Gujranwala intermediate first annual 2026 date sheet (PDF)',
  url: 'https://www.bisegrw.edu.pk/download/datesheet/2026/Date_Sheet_Inter_1st_Annual_2026.pdf',
}
export const MULTAN_SHEET_2026: NoticeLink = {
  label: 'BISE Multan date sheet 2026',
  url: 'https://web.bisemultan.edu.pk/notification-regarding-date-sheet-of-hssc-11th-12th-examination-1st-annual-2026/',
}

/** First paper of each class in the 2026 sheets of Gujranwala and Multan */
export const START_2026 = { class12: '2026-05-20', class11: '2026-06-15' }

/** Main papers of the official 2026 sheet of BISE Gujranwala (first and second group sit on the same day) */
export const INTER_PAPERS_2026: { subject: string; class12: string; class11: string }[] = [
  { subject: 'English', class12: '2026-05-21', class11: '2026-06-16' },
  { subject: 'Tarjuma-tul-Quran', class12: '2026-05-22', class11: '2026-07-03' },
  { subject: 'Chemistry', class12: '2026-05-25', class11: '2026-06-18' },
  { subject: 'Economics', class12: '2026-06-01', class11: '2026-06-29' },
  { subject: 'Mathematics / Biology', class12: '2026-06-03', class11: '2026-06-22' },
  { subject: 'Computer Science', class12: '2026-06-05', class11: '2026-07-08' },
  { subject: 'Urdu', class12: '2026-06-08', class11: '2026-06-30' },
  { subject: 'Physics', class12: '2026-06-10', class11: '2026-07-02' },
  { subject: 'Pakistan Studies (12th) / Islamic Education (11th)', class12: '2026-06-12', class11: '2026-06-19' },
]

/** Punjab first annual 2026 form windows, as revised on 19 Feb 2026 */
export const FORMS_2026: { name: string; from: string; to: string }[] = [
  { name: 'Single fee', from: '2026-01-19', to: '2026-02-20' },
  { name: 'Double fee', from: '2026-02-21', to: '2026-03-03' },
  { name: 'Triple fee', from: '2026-03-04', to: '2026-03-13' },
]

/** BISE Abbottabad first annual 2027: last dates and fees in rupees */
export const ABBOTTABAD_FORMS: { name: string; last: string; class11: number; class12: number }[] = [
  { name: 'Normal fee (colleges and schools)', last: '2027-02-11', class11: 3300, class12: 3600 },
  { name: 'Normal fee (private candidates)', last: '2027-02-18', class11: 3300, class12: 3600 },
  { name: 'Double fee', last: '2027-03-04', class11: 4800, class12: 5100 },
  { name: 'Triple fee', last: '2027-03-18', class11: 6300, class12: 6600 },
]
