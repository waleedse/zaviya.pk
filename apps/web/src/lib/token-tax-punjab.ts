/**
 * Punjab motor vehicle (token) tax 2026-27. Edit this file only; the page and the sitemap read it.
 * Copied by hand on 16 Nov 2026 from the Punjab Excise & Taxation page https://excise.punjab.gov.pk/motorvehicle_tax
 * (table "Rates of Token tax, Income Tax, Professional Tax for Motor Car"; the 0.3% cell spans 1001-2000cc and
 * the 0.4% cell spans 2001cc and above, checked from the table's rowspans). Official source only.
 * Search demand (Google autocomplete, PK): "token tax 2026-27", "token tax 2026 punjab", "vehicle token tax 2026",
 * "token tax punjab 2026 27".
 */
export interface TokenRow {
  en: string
  ur: string
  /** 2026-27 token tax: a rupee amount, or a share of the invoice price */
  token: { rs: number; lifetime?: boolean } | { pctOfInvoice: number }
  prevYear: string
  incomeFiler: number | null
  incomeNonFiler: number | null
  professional: number
}

export const CAR_ROWS: TokenRow[] = [
  { en: 'Motorcycle (at registration)', ur: 'موٹر سائیکل (رجسٹریشن پر)', token: { rs: 1500, lifetime: true }, prevYear: 'Rs1,500', incomeFiler: null, incomeNonFiler: null, professional: 200 },
  { en: 'Car up to 1000cc', ur: '1000 سی سی تک کار', token: { rs: 20000, lifetime: true }, prevYear: 'Rs20,000', incomeFiler: 10000, incomeNonFiler: 30000, professional: 200 },
  { en: '1001 to 1199cc', ur: '1001 سے 1199 سی سی', token: { pctOfInvoice: 0.3 }, prevYear: '0.2%', incomeFiler: 1500, incomeNonFiler: 4500, professional: 200 },
  { en: '1200 to 1299cc', ur: '1200 سے 1299 سی سی', token: { pctOfInvoice: 0.3 }, prevYear: '0.2%', incomeFiler: 1750, incomeNonFiler: 5250, professional: 200 },
  { en: '1300cc', ur: '1300 سی سی', token: { pctOfInvoice: 0.3 }, prevYear: '0.2%', incomeFiler: 2500, incomeNonFiler: 7500, professional: 200 },
  { en: '1301 to 1499cc', ur: '1301 سے 1499 سی سی', token: { pctOfInvoice: 0.3 }, prevYear: '0.2%', incomeFiler: 2500, incomeNonFiler: 7500, professional: 200 },
  { en: '1500cc', ur: '1500 سی سی', token: { pctOfInvoice: 0.3 }, prevYear: '0.2%', incomeFiler: 3750, incomeNonFiler: 11250, professional: 200 },
  { en: '1501 to 1599cc', ur: '1501 سے 1599 سی سی', token: { pctOfInvoice: 0.3 }, prevYear: '0.2%', incomeFiler: 3750, incomeNonFiler: 11250, professional: 200 },
  { en: '1600 to 1999cc', ur: '1600 سے 1999 سی سی', token: { pctOfInvoice: 0.3 }, prevYear: '0.2%', incomeFiler: 4500, incomeNonFiler: 13500, professional: 200 },
  { en: '2000cc', ur: '2000 سی سی', token: { pctOfInvoice: 0.3 }, prevYear: '0.2%', incomeFiler: 10000, incomeNonFiler: 30000, professional: 200 },
  { en: '2001 to 2500cc', ur: '2001 سے 2500 سی سی', token: { pctOfInvoice: 0.4 }, prevYear: '0.3%', incomeFiler: 10000, incomeNonFiler: 30000, professional: 200 },
  { en: 'Above 2500cc', ur: '2500 سی سی سے زیادہ', token: { pctOfInvoice: 0.4 }, prevYear: '0.3%', incomeFiler: 10000, incomeNonFiler: 30000, professional: 200 },
]

export const BIKE_REGISTRATION = [
  { en: 'Up to 70cc', ur: '70 سی سی تک', rs: 1000 },
  { en: '71 to 100cc', ur: '71 سے 100 سی سی', rs: 1500 },
  { en: '101 to 125cc', ur: '101 سے 125 سی سی', rs: 2000 },
  { en: '126 to 150cc', ur: '126 سے 150 سی سی', rs: 2500 },
]

export const TRANSFER_FEE = [
  { en: 'Motorcycle / scooter', ur: 'موٹر سائیکل / اسکوٹر', rs: 910 },
  { en: 'Car up to 1000cc', ur: '1000 سی سی تک کار', rs: 4540 },
  { en: 'Car 1001 to 1800cc', ur: '1001 سے 1800 سی سی کار', rs: 9075 },
  { en: 'Car above 1800cc', ur: '1800 سی سی سے زیادہ کار', rs: 18150 },
]

export const TOKEN = {
  year: '2026-27',
  readOn: '2026-12-15',
  url: 'https://excise.punjab.gov.pk/motorvehicle_tax',
  calculator: 'https://epay.punjab.gov.pk/',
  rebatePct: 10,
  rebateBy: '31 August',
}

export const rs = (n: number) => `Rs${Math.round(n).toLocaleString('en-US')}`

/** 2026-27 token tax for one car, from its invoice price where the rate is a percentage. */
export function tokenTax(row: TokenRow, invoicePrice: number): number {
  return 'rs' in row.token ? row.token.rs : (invoicePrice * row.token.pctOfInvoice) / 100
}

// ---------- Token tax by model (15 Dec 2026) ----------
// Prices ONLY from the maker's own official price list, read on MODEL_PRICES_ON. A model with no readable official
// price or no official engine size is left out; never add a number from a dealer, forum or news site.

export const MODEL_PRICES_ON = '2026-12-15'

export const PRICE_SOURCES = {
  atlas: { en: 'Atlas Honda', ur: 'اٹلس ہونڈا', url: 'https://www.atlashonda.com.pk/', kind: 'official online store price' },
  toyota: { en: 'Toyota Indus', ur: 'ٹویوٹا انڈس', url: 'https://toyota-indus.com/', kind: 'official ex-factory price list' },
} as const

export interface ModelRow {
  key: string
  en: string
  ur: string
  /** official engine size in cc */
  cc: number
  motorcycle: boolean
  source: keyof typeof PRICE_SOURCES
  /** official price in rupees, as printed by the maker on MODEL_PRICES_ON */
  price: number
}

export const MODEL_ROWS: ModelRow[] = [
  { key: 'cd70', en: 'Honda CD 70', ur: 'ہونڈا سی ڈی 70', cc: 70, motorcycle: true, source: 'atlas', price: 159_900 },
  { key: 'cg125', en: 'Honda CG 125', ur: 'ہونڈا سی جی 125', cc: 125, motorcycle: true, source: 'atlas', price: 238_500 },
  { key: 'yaris-gli-mt', en: 'Toyota Yaris GLI 1.3 MT', ur: 'ٹویوٹا یارس جی ایل آئی 1.3 مینول', cc: 1329, motorcycle: false, source: 'toyota', price: 4_649_000 },
  { key: 'yaris-ativ-cvt', en: 'Toyota Yaris ATIV 1.3 CVT', ur: 'ٹویوٹا یارس اے ٹی آئی وی 1.3 سی وی ٹی', cc: 1329, motorcycle: false, source: 'toyota', price: 5_719_000 },
]

/** Which CAR_ROWS line (by its `en` name) covers a car engine size. */
const CC_BANDS: [number, number, string][] = [
  [0, 1000, 'Car up to 1000cc'],
  [1001, 1199, '1001 to 1199cc'],
  [1200, 1299, '1200 to 1299cc'],
  [1300, 1300, '1300cc'],
  [1301, 1499, '1301 to 1499cc'],
  [1500, 1500, '1500cc'],
  [1501, 1599, '1501 to 1599cc'],
  [1600, 1999, '1600 to 1999cc'],
  [2000, 2000, '2000cc'],
  [2001, 2500, '2001 to 2500cc'],
  [2501, Infinity, 'Above 2500cc'],
]

/** The official rate-table row that applies to a model: the motorcycle row, or the car row for its engine size. */
export function ruleRowFor(m: Pick<ModelRow, 'cc' | 'motorcycle'>): TokenRow {
  const name = m.motorcycle ? CAR_ROWS[0]!.en : CC_BANDS.find(([lo, hi]) => m.cc >= lo && m.cc <= hi)?.[2]
  const row = CAR_ROWS.find((r) => r.en === name)
  if (!row) throw new Error(`no token rate row for ${m.cc}cc`)
  return row
}

/** 2026-27 token tax for a model row, from the page's own rate table (one source of truth). */
export function modelTokenTax(m: ModelRow): number {
  return tokenTax(ruleRowFor(m), m.price)
}
