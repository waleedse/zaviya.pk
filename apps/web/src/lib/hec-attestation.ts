/**
 * HEC degree attestation fee page (reset step 7, 13 Dec 2026). Edit this file only; the page and its test read it.
 * Every figure below was read on HEC's own degree attestation page on CHECKED. A number HEC does not print is NOT
 * shown here: the page says "check on HEC portal" instead. HEC lists no urgent or same-day option and no timeline,
 * so none is shown. Do not add fees from news sites, agencies or Facebook.
 */
/** Day this page's content last changed (shown as "Updated ... PKT" and used as the sitemap lastmod) */
export const UPDATED = '2026-12-13'

export const HEC = {
  checked: '2026-12-13',
  /** The page we copied the fee, the document types, the requirements and the steps from */
  officialUrl: 'https://www.hec.gov.pk/english/services/students/DAS/Pages/Degree-Attestation.aspx',
  hubUrl: 'https://www.hec.gov.pk/english/services/students/DAS',
  documentsAttestedUrl: 'https://www.hec.gov.pk/english/services/students/DAS/Pages/Documents-Attested.aspx',
  courierUrl: 'https://www.hec.gov.pk/Urdu/services/students/Degree%20Attestation%20System/Pages/Attested-via-Courier.aspx',
  contactUrl: 'https://www.hec.gov.pk/english/services/students/DAS/Pages/Contact-Us.aspx',
  portalUrl: 'https://www.eservices.hec.gov.pk',
  helpUrl: 'https://onlinehelp.hec.gov.pk/',
  userManualUrl: 'https://www.hec.gov.pk/english/services/students/DAS/Documents/User-Manual.pdf',
  uan: '111-119-432',
  mobile: '0334-111 9432',
  /** HEC prints one fee for every document type */
  feePerDocument: 3000,
  paymentChannel: '1-Link (1-Bill)',
}

export const DOCUMENT_TYPES: { name: string; note: string }[] = [
  { name: 'Degree', note: '' },
  { name: 'Transcript', note: 'Result card, result intimation card or detailed marks certificate' },
  { name: 'Provisional certificate', note: "Only those issued by the university's examination office" },
  { name: 'HEC equivalence letter', note: 'For a foreign or other qualification; HEC attests the equivalence letter, not the foreign degree itself' },
]

export const REQUIREMENTS: string[] = [
  'Scanned CNIC, front and back.',
  'Scanned copies of the documents you want attested, as clear, legible PDF files.',
  'Personal details on the CNIC and on every educational document must be identical, or the process will not start.',
  'A passport-size picture with a plain blue or white background.',
  'Medical or nursing degree: upload your professional registration (for example PMDC or PNMC) under the "Other Documents" tab.',
  'MS, M.Phil. or equivalent programme launched after 7 November 2013: an HEC-issued NOC is required.',
  'PhD: your name must appear in the PhD Country Directory (PCD).',
  'An incomplete transcript can be attested, but the university must state the academic status.',
]

export const NOT_ATTESTED: string[] = [
  'Photocopies.',
  'Documents with overwriting, erasures or alterations.',
  'Foreign degrees. For a foreign qualification HEC attests only its HEC equivalence letter.',
]

export const APPLY_STEPS: string[] = [
  'Sign in or sign up on the HEC e-services portal (eservices.hec.gov.pk).',
  'Fill in Personal Details, Degree Details and Attestation Details.',
  'Upload the scanned CNIC and documents under Document Upload.',
  'Verify Details and tick the undertaking checkbox.',
  'Click "Proceed for Payment" to get a Consumer Number, pay it through your preferred online banking channel or platform (1-Link / 1-Bill), then click "Verify Payment". The application is submitted automatically once the payment is verified.',
]

export const HEC_STAGES: string[] = [
  'HEC scrutinises the application (NADRA verification, document and consistency checks). Anything missing comes back under "Revision Requested".',
  'The university or HEI verifies the credentials.',
  'HEC does a final review and issues the e-Attestation Certificate, which you download from your online account.',
]

export const SOURCES = [
  { label: 'HEC: Degree Attestation (fee, payment, documents, steps), checked 13 Dec 2026', url: HEC.officialUrl },
  { label: 'HEC: Degree Attestation System home', url: HEC.hubUrl },
  { label: 'HEC: Detail of documents attested by HEC', url: HEC.documentsAttestedUrl },
  { label: 'HEC: Degree Attestation contact page', url: HEC.contactUrl },
  { label: 'HEC (Urdu section, undated): attestation through courier', url: HEC.courierUrl },
]

export const rs = (n: number) => `Rs ${n.toLocaleString('en-US')}`
