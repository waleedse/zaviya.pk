import { deflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { FERTILIZERS, MATERIAL_PATHS, barKg, changeText, constructionCsv, materialFiles, materialSitemapPages, monthlyCities, parseMonthly, parseWeekly, priceRange, type Materials } from '@/lib/materials'
import snapshot from '@/lib/materials.snapshot.json'
import { readXlsx, type SheetRow } from '@/lib/xlsx'

const saved = snapshot as Materials
const COLS = 'CDEFGHIJKLMN'.split('')
const CITIES = ['Islam-abad', 'Rawal-pindi', 'Lahore', 'Karachi', 'Multan', 'Quetta', 'Sukkur', 'Bannu', 'Larkana', 'Sialkot', 'Khuz-dar', 'Pesha-war']
const line = (a: string, b: string, value: string | ((i: number) => string)): SheetRow => ({ A: a, B: b, ...Object.fromEntries(COLS.map((c, i) => [c, typeof value === 'string' ? value : value(i)])), U: '1557.3', V: '1561.7', W: '1409.6' })
const head = (d: string): SheetRow => ({ A: 'No.', B: 'Description', ...Object.fromEntries(COLS.map((c, i) => [c, CITIES[i]!])), U: `Average Price for ${d} 17-12-26 24-12-25` })
const annex = (d = '24-12-26'): SheetRow[] => [
  { A: 'APPENDIX-B' },
  { A: 'A: Retail Prices of Fertilizers (50 kg/bag) for the Week Ended on' },
  head(d),
  { ...line('1', 'Sona Urea', '4800'), U: '4951.6' },
  { ...line('2', 'DIA Amun. Phosphate', '16500'), U: '16620.4' },
  { A: 'B: Retail Prices of Cement (50 kg/bag) for the Week Ended on' },
  head(d),
  line('1', 'Cement', (i) => (i === 0 ? 'N.A.' : String(1500 + i))),
  { A: 'D: Wage Rates for the Week Ended on 24-12-2026' },
  head(d),
  { ...line('2', 'Mason (Raj)', '2200'), U: '2182.9' },
  { C: '9999' },
]

describe('building material prices', () => {
  it('reads the weekly annexure: cities, averages, last week and last year', () => {
    const w = parseWeekly(annex())!
    expect(w.date).toBe('2026-12-24')
    expect(w.cement).toMatchObject({ avg: 1557, weekAgo: 1562, yearAgo: 1410 })
    expect(w.cement.cities).toMatchObject({ Rawalpindi: 1501, Khuzdar: 1510 })
    expect(w.cement.cities.Islamabad).toBeUndefined()
    expect([w.fertilizer.sona!.avg, w.fertilizer.dap!.avg, w.wages.mason!.avg]).toEqual([4952, 16620, 2183])
  })
  it('refuses a weekly file with a missing block, few cities or no date', () => {
    expect(parseWeekly(annex().slice(0, 5))).toBeNull()
    expect(parseWeekly(annex('this week'))).toBeNull()
    expect(parseWeekly(annex().map((r) => (r.B === 'Cement' ? { ...line('1', 'Cement', '15'), U: '1557' } : r)))).toBeNull()
    expect(parseWeekly([])).toBeNull()
  })
  it('refuses a monthly table with a renamed column or few cities', () => {
    const heads: SheetRow = { A: 'Names of Urban Centers', B: 'Bricks (New first class) (1000)', C: 'Cement Blocks (6"x8"x12") (100)', D: 'Bajri (rata) (per truck) (100 CFT)', E: 'Sand (Black Pit) (per truck) (100 CFT)', F: 'Cement (local) (50kg bag)', G: 'Iron bars (1/2" 40 grade) (M.S. bars) (per tonne)' }
    const rows = Array.from({ length: 30 }, (_, i): SheetRow => ({ A: `City ${String.fromCharCode(65 + i)}x`.replace(/[^A-Za-z ]/g, 'a'), B: '20000', C: '-', D: '9000', E: '5', F: '1500', G: '235000.4' }))
    const m = parseMonthly([{ A: 'Urban' }, { A: 'December, 2026' }, heads, ...rows])!
    expect([m.month, m.rows.length, m.rows[0]!.prices]).toEqual(['2026-12', 30, { cement: 1500, steel: 235000, bricks: 20000, bajri: 9000 }])
    expect(parseMonthly([{ A: 'December, 2026' }, { ...heads, G: 'Iron bars (per kg)' }, ...rows])).toBeNull()
    expect(parseMonthly([{ A: 'December, 2026' }, heads, ...rows.slice(0, 9)])).toBeNull()
    expect(parseMonthly([heads, ...rows])).toBeNull()
  })
  it('finds the two files and not the monthly SPI annexure', () => {
    const u = 'https://www.pbs.gov.pk/wp-content/uploads/2020/07/'
    const html = ['13.-SPI-Monthly-Prices-Annex-2.xlsx', 'Rural-Construction-14.xlsx', 'Urbn-Construction-13.xlsx', 'Annex_24.12.2026.xlsx'].map((f) => `<a href="${u}${f}">x</a>`).join('')
    expect(materialFiles(html)).toEqual({ weekly: `${u}Annex_24.12.2026.xlsx`, monthly: `${u}Urbn-Construction-13.xlsx` })
    expect(materialFiles('<a href="https://evil.example/Annex_1.xlsx">')).toEqual({ weekly: undefined, monthly: undefined })
  })
  it('keeps whole tables in the saved copy', () => {
    expect([saved.weekly.date, saved.monthly.month, saved.monthly.rows.length]).toEqual(['2026-12-24', '2026-11', 35])
    expect(saved.weekly.cement.cities).toMatchObject({ Lahore: 1622, Karachi: 1519, Bannu: 1300, Sukkur: 1700 })
    expect(Object.keys(saved.weekly.fertilizer).sort()).toEqual(FERTILIZERS.map((f) => f.key).sort())
    expect(saved.monthly.rows.find((r) => r.city === 'Lahore')!.prices).toEqual({ cement: 1660, steel: 236380, bricks: 26831, bajri: 17772, sand: 8692 })
  })
  it('sums up: range, change, bar weight, csv and sitemap', () => {
    const r = priceRange(monthlyCities(saved.monthly, 'bricks'))!
    expect([r.count, r.low.price, r.high.city]).toEqual([32, 13000, 'Gujranwala'])
    expect(priceRange({ a: 1, b: 2 })).toBeNull()
    expect([changeText(1557, 1562), changeText(110, 100), changeText(5, 5), changeText(5, undefined)]).toEqual(['down Rs 5 (0.3%)', 'up Rs 10 (10.0%)', 'unchanged', null])
    expect(barKg(12.7)).toBeCloseTo(12.12, 1)
    expect(constructionCsv(saved).split('\n')[0]).toBe('city,month,cement_pkr_per_50_kg_bag,steel_pkr_per_tonne,bricks_pkr_per_1000,blocks_pkr_per_100,bajri_pkr_per_100_cft,sand_pkr_per_100_cft')
    const map = materialSitemapPages({ ...saved, monthly: { ...saved.monthly, month: '2026-12' } })
    expect(map.map((p) => p.path)).toEqual([...MATERIAL_PATHS])
    expect(map.find((p) => p.path.includes('saria'))!.lastmod).toBe('2026-12-31T00:00:00.000Z')
    expect(map.find((p) => p.path.includes('cement'))!.lastmod).toBe('2026-12-28T00:00:00.000Z')
  })
  it('reads shared strings, numbers and inline text from an xlsx', () => {
    const files: [string, string][] = [
      ['xl/sharedStrings.xml', '<sst><si><t>A &amp; B</t></si></sst>'],
      ['xl/worksheets/sheet1.xml', '<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><v>12.5</v></c><c r="C1"/><c r="D1" t="inlineStr"><is><t>x</t></is></c></row></sheetData>'],
    ]
    const locals: Buffer[] = []
    const central: Buffer[] = []
    let at = 0
    for (const [name, body] of files) {
      const data = deflateRawSync(Buffer.from(body))
      const l = Buffer.alloc(30)
      l.writeUInt32LE(0x04034b50, 0)
      l.writeUInt16LE(name.length, 26)
      const c = Buffer.alloc(46)
      c.writeUInt32LE(0x02014b50, 0)
      c.writeUInt16LE(8, 10)
      c.writeUInt32LE(data.length, 20)
      c.writeUInt16LE(name.length, 28)
      c.writeUInt32LE(at, 42)
      locals.push(l, Buffer.from(name), data)
      central.push(c, Buffer.from(name))
      at += 30 + name.length + data.length
    }
    const end = Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50, 0)
    end.writeUInt16LE(files.length, 10)
    end.writeUInt32LE(at, 16)
    expect(readXlsx(Buffer.concat([...locals, ...central, end]))).toEqual([[{ A: 'A & B', B: '12.5', D: 'x' }]])
    expect(() => readXlsx(Buffer.from('<html>'))).toThrow()
  })
})
