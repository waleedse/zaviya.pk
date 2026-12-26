/**
 * Basant 2027 in Lahore. Everything here was read on READ_ON from the Deputy Commissioner's notification, the Basant portal,
 * the eBiz Punjab forms and the public register. Re-read the portal when a form opens (1 and 10 February at the latest) and
 * change READ_ON, FORMS and REGISTER together.
 */
export const BASANT_PATH = '/basant-2027-lahore'
export const READ_ON = '2026-12-26'

export const FLYING = { start: '2027-03-12', end: '2027-03-14' }
export const TRADE_START = '2027-02-01'
export const SALE_START = '2027-02-10'

export const LINKS = {
  portal: 'https://basant.punjab.gov.pk/',
  notification: 'https://basant.punjab.gov.pk/assets/docs/DC-Lahore-Notification-Basant-2027.pdf',
  regulations: 'https://basant.punjab.gov.pk/assets/docs/Notification-Punjab-Regulation-of-Kite-Flying-Ordinance-2025.pdf',
  faqs: 'https://basant.punjab.gov.pk/faqs.html',
  conduct: 'https://basant.punjab.gov.pk/code-of-conduct.html',
  register: 'https://ebiz.punjab.gov.pk/kite-flying-registered-businesses',
  dawn: 'https://www.dawn.com/news/1961281',
  tribuneAct: 'https://tribune.com.pk/story/2583852/pa-passes-kite-flying-bill-2025-with-tough-penalties',
  tribuneOrdinance: 'https://tribune.com.pk/story/2580361/punjab-issues-strict-kite-flying-ordinance-to-curb-deaths',
  walls: 'https://www.pakistantoday.com.pk/2026/10/24/lahore-formalises-basant-for-march-12-14-with-strict-kite-flying-rules',
}

export interface BasantForm {
  who: string
  need: string
  fee: number | null
  open: boolean
  url: string
}

const form = (id: number) => `https://ebiz.punjab.gov.pk/business/${id}/external/land`

/** Fees from the portal's own FAQ; open or closed as each form answered on READ_ON */
export const FORMS: readonly BasantForm[] = [
  { who: 'Seller (shop)', need: 'To sell kites and string to the public', fee: 1000, open: true, url: form(694) },
  { who: 'Trader (wholesale)', need: 'To buy from makers, store, transport and supply shops', fee: 1000, open: true, url: form(693) },
  { who: 'Manufacturer', need: 'To make kites or string', fee: 1000, open: true, url: form(692) },
  { who: 'Kite flying association', need: 'A group of at least 10 members', fee: 5000, open: false, url: form(695) },
  { who: 'Commercial rooftop or premises', need: 'To use a commercial roof for kite flying', fee: null, open: false, url: form(807) },
  { who: 'Transport permit', need: 'For traders bringing material from another district or province', fee: null, open: false, url: form(810) },
]

/** Approved businesses in the public register on READ_ON, counted by us. All of them were manufacturers. */
export const REGISTER: { total: number; areas: readonly { area: string; makers: number }[] } = {
  total: 11_111,
  areas: [
    { area: 'Lahore City', makers: 2457 },
    { area: 'Shalimar Town', makers: 2415 },
    { area: 'Model Town', makers: 1902 },
    { area: 'Ravi Town', makers: 1755 },
    { area: 'Lahore Cantt', makers: 720 },
    { area: 'Nishter Town', makers: 644 },
    { area: 'Allama Iqbal Town', makers: 426 },
    { area: 'Wahgah Town', makers: 255 },
    { area: 'Raiwind', makers: 146 },
    { area: 'Lahore Saddar', makers: 132 },
    { area: 'Kasur district (Kasur, Chunian, Pattoki)', makers: 259 },
  ],
}

export const NO_FLY = {
  landing: ['Nadirabad', 'Gulshan Ali Colony', 'Nishat Colony', 'Bhatta Chowk', 'DHA Lahore blocks P, Q, R and S'],
  takeOff: ['Al-Faisal Town', 'Jorray Pul', 'Canal Bank Road next to Tajpura', 'Tajpura'],
}

export const karachiDay = (now = new Date()): string => now.toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' })

/** One plain sentence on what is allowed on a given day, straight from the notification's three windows */
export function basantToday(day: string): string {
  if (day < TRADE_START) return 'No shop may sell kites or string yet. Sale to the public starts on 10 February 2027.'
  if (day < SALE_START) return 'Registered traders may buy and store stock now. Sale to the public starts on 10 February 2027.'
  if (day < FLYING.start) return 'Registered sellers may sell kites and string now, but flying is not allowed until 12 March 2027.'
  if (day <= FLYING.end) return 'Kite flying is allowed in Lahore today, outside the no-fly areas near the airport.'
  return 'Basant 2027 is over. Making, selling and flying kites under this notification ended on 14 March 2027.'
}
