import { BIKE_REGISTRATION, CAR_ROWS, TOKEN } from '../token-tax-punjab'
import type { ApplianceView, Faq } from './logic'

/**
 * Honda 125 and Honda 70 price pages (26 Dec 2026): what the store price does not say. The price itself always comes from
 * the daily reading of Atlas Honda's own store (`appliances`), never from this file.
 * Specs: read on SPECS_READ_ON from each model's page on atlashonda.com.pk. Fees: Punjab Excise, token-tax-punjab.ts.
 */
export const SPECS_READ_ON = '2026-12-26'

/** Smart card for a motorcycle, "Data embedded card" row of https://excise.punjab.gov.pk/motorvehicle_tax, read 26 Dec 2026 */
export const BIKE_SMART_CARD_RS = 1300
/** Extra fee on the same site when a motorcycle is registered more than 30 days after the sale */
export const BIKE_LATE_FEE_RS = 500
export const FEES_READ_ON = '2026-12-26'
export const REGISTRATION_URL = 'https://excise.punjab.gov.pk/vehicle_registration'

export interface BikeSpec {
  /** engine class Honda sells it in, which picks the registration row */
  classCc: number
  displacement: string
  start: string
  gears: number
  tank: string
  weightKg: number
  url: string
}

export const BIKE_SPECS: Record<string, BikeSpec> = {
  'honda-cd-70': { classCc: 70, displacement: '72 cc', start: 'Kick', gears: 4, tank: '8.5 litres', weightKg: 82, url: 'https://www.atlashonda.com.pk/cd70/' },
  'honda-cd-70-dream': { classCc: 70, displacement: '72 cc', start: 'Kick', gears: 4, tank: '8.6 litres', weightKg: 82, url: 'https://www.atlashonda.com.pk/cd70-dream/' },
  'honda-pridor': { classCc: 100, displacement: '97.1 cc', start: 'Kick', gears: 4, tank: '9.7 litres', weightKg: 96, url: 'https://www.atlashonda.com.pk/pridor/' },
  'honda-cg-125': { classCc: 125, displacement: '125 cc', start: 'Kick', gears: 4, tank: '9.2 litres', weightKg: 100, url: 'https://www.atlashonda.com.pk/cg125/' },
  'honda-cg-125s': { classCc: 125, displacement: '124.1 cc', start: 'Self and kick', gears: 5, tank: '9.2 litres', weightKg: 108, url: 'https://www.atlashonda.com.pk/product/cg-125s-black/' },
  'honda-cg-125s-gold': { classCc: 125, displacement: '124.1 cc', start: 'Self and kick', gears: 5, tank: '9.2 litres', weightKg: 108, url: 'https://www.atlashonda.com.pk/cg125s-gold/' },
}

/** The two pages Google may index, and the models each one compares. Widen only when these get into Google's index. */
export const INDEXABLE_BIKES: Readonly<Record<string, readonly string[]>> = {
  'honda-cg-125': ['honda-cg-125', 'honda-cg-125s', 'honda-cg-125s-gold'],
  'honda-cd-70': ['honda-cd-70', 'honda-cd-70-dream', 'honda-pridor'],
}
export const bikePageIndexable = (slug: string): boolean => slug in INDEXABLE_BIKES

/** Company price before our own daily record starts (6 Nov 2026). Source: PakWheels report of Atlas Honda's list of 1 July 2025. */
export const JULY_2025 = {
  url: 'https://www.pakwheels.com/blog/atlas-honda-prices-increased-up-to-rs-6000/',
  prices: { 'honda-cd-70': [157_900, 159_900], 'honda-cg-125': [234_900, 238_900] } as Record<string, readonly [number, number]>,
}

export interface OnRoad {
  price: number
  registration: number
  token: number
  card: number
  total: number
}

/** Store price plus the three fees Punjab Excise prints for a new motorcycle. Number plate: no amount is printed, so not counted. */
export function onRoadPunjab(slug: string, price: number | null): OnRoad | null {
  const spec = BIKE_SPECS[slug]
  if (!spec || !price) return null
  const row = BIKE_REGISTRATION.find((r) => spec.classCc <= Number(/(\d+)cc$/.exec(r.en)![1]))
  const token = CAR_ROWS[0]!.token
  if (!row || !('rs' in token)) return null
  return { price, registration: row.rs, token: token.rs, card: BIKE_SMART_CARD_RS, total: price + row.rs + token.rs + BIKE_SMART_CARD_RS }
}

const pkr = (n: number) => `Rs ${n.toLocaleString('en-US')}`

export function bikeFaqs(a: Pick<ApplianceView, 'slug' | 'pricePkr'>, models: ApplianceView[]): Faq[] {
  const road = onRoadPunjab(a.slug, a.pricePkr)
  if (!road || !bikePageIndexable(a.slug)) return []
  const name = a.slug === 'honda-cg-125' ? 'Honda 125' : 'Honda 70'
  const faqs: Faq[] = [
    {
      q: `How much does a ${name} cost with registration in Punjab?`,
      a: `About ${pkr(road.total)}: ${pkr(road.price)} for the bike, ${pkr(road.registration)} registration, ${pkr(road.token)} lifetime token and ${pkr(road.card)} smart card, by the Punjab Excise ${TOKEN.year} rates. The number plate and any dealer charges are not included.`,
    },
  ]
  const self = models.find((m) => m.slug === 'honda-cg-125s')
  if (a.slug === 'honda-cg-125' && self?.pricePkr && a.pricePkr)
    faqs.push({ q: 'What is the price of the self start Honda 125?', a: `The CG 125S has a self starter and five gears and costs ${pkr(self.pricePkr)}, which is ${pkr(self.pricePkr - a.pricePkr)} more than the kick start CG 125.` })
  const dream = models.find((m) => m.slug === 'honda-cd-70-dream')
  if (a.slug === 'honda-cd-70' && dream?.pricePkr && a.pricePkr)
    faqs.push({ q: 'What is the difference between the CD 70 and the CD 70 Dream?', a: `Honda lists the same 72 cc engine, four gears, kick start and 82 kg weight for both. The Dream has its own styling and costs ${pkr(dream.pricePkr)}, which is ${pkr(dream.pricePkr - a.pricePkr)} more.` })
  return faqs
}
