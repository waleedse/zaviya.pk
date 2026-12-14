/**
 * Police character certificate fee page (reset step 7, 14 Dec 2026). Edit this file only; the page and its test read it.
 * Every figure below was read on the Punjab Khidmat Markaz (PKM) service page on CHECKED. The page prints no date, no
 * online route and no urgent option, so none is shown. Do not add fees from news sites, agencies or Facebook.
 */
/** Day this page's content last changed (shown as "Updated ... PKT" and used as the sitemap lastmod) */
export const UPDATED = '2026-12-14'

export const PKM = {
  checked: '2026-12-14',
  /** The page we copied the fee, the documents, the time and the delivery mode from */
  officialUrl: 'https://pkm.punjab.gov.pk/public/home/services?id=a',
  hubUrl: 'https://pkm.punjab.gov.pk',
  /** PKM prints this fee for the Police Character Certificate */
  fee: 350,
  turnaround: '3 working days after application date',
  delivery: 'Courier',
  /** Verbatim line from the page */
  feeLine: 'Rs. 350. The fee can be deposited on one of the counters of PKM',
}

export const REQUIRED_DOCUMENTS: string[] = [
  'Original CNIC or B-Form and photocopy.',
  'Original and copy of Passport.',
  'Affidavit.',
  'Authority letter, if the applicant is abroad. A letter with the stamp of the relevant Embassy is accepted; otherwise it should be attested by two respectable persons who know the applicant, and it should state how long the applicant stayed.',
  'Photograph, if the certificate of a blood relative is required.',
]

export const STEPS: string[] = [
  'Go to any Punjab Khidmat Markaz (PKM) centre. PKM says you can apply from any centre in Punjab, not only the district the certificate is for (its example: living in Multan, certificate for Mianwali, apply at PKM Multan).',
  'Take the documents listed above.',
  'Deposit the fee, Rs 350, at one of the PKM counters.',
  'The certificate arrives by courier 3 working days after the application date.',
  'If you are out of the country, a blood relative (brother, father, mother, sister and so on) can submit the form with your authority letter.',
]

export const SOURCES = [
  { label: 'Punjab Khidmat Markaz: Character Certificate (fee, documents, turnaround, delivery), checked 14 Dec 2026', url: PKM.officialUrl },
]

export const rs = (n: number) => `Rs ${n.toLocaleString('en-US')}`
