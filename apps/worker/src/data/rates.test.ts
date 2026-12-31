import { describe, it, expect } from 'vitest'
import { parseForexPk, goldTable, extractFuelPrices, agreedValue, latestAgreedValue, effectiveDate, datedFuel, nextLabel, agreedWithDay, pickFuel, isFuelRoundup, dieselChange, jointChange, applyChanges, dropFarFromRecent, petrolChange, pairChange, dropRestated, petrolInForce, newerLevel, isFuelTitle } from './rates.js'

describe('rates', () => {
  it('parses forex.pk rows', () => {
    const html = `<table><tr><td>US Dollar</td><td>USD</td><td>277.5</td><td>278.1</td></tr><tr><td>Saudi Riyal</td><td>SAR</td><td>73.9</td><td>74.3</td></tr><tr><td>US Dollar DD</td><td>USD-DD</td><td>1</td><td>2</td></tr></table>`
    expect(parseForexPk(html)).toEqual({ USD: { buy: 277.5, sell: 278.1 }, SAR: { buy: 73.9, sell: 74.3 } })
  })
  it('builds a karat table from spot price', () => {
    const t = goldTable(3000, 280)
    expect(t.map((r) => r.label)).toEqual(['24K', '22K', '21K', '18K'])
    // 3000 USD/oz -> 27,006 PKR/g at 280 -> ~315,000 per tola
    expect(t[0]!.values.tola).toBeGreaterThan(310_000)
    expect(t[0]!.values.tola).toBeLessThan(320_000)
    expect(t[1]!.values.gram).toBeLessThan(t[0]!.values.gram)
  })
  it('extracts fuel prices near fuel names only', () => {
    expect(extractFuelPrices('Petrol price cut by Rs5 to Rs254.63 per litre; diesel at Rs258.64')).toEqual({ petrol: 254.63, hsd: 258.64 })
    expect(extractFuelPrices('PSX gains 900 points, Rs280 dollar')).toEqual({})
  })
  it('requires two outlets to agree', () => {
    expect(agreedValue([{ value: 254.63, outlet: 'Dawn' }])).toBeNull()
    expect(agreedValue([{ value: 254.63, outlet: 'Dawn' }, { value: 254.63, outlet: 'Geo' }, { value: 250, outlet: 'X' }])).toBe(254.63)
  })
})

describe('fuel prices that change daily (4 Dec 2026)', () => {
  it('reads the new price, not the "from" price', () => {
    expect(extractFuelPrices('Petrol price cut by Rs1 per litre from Rs312 to Rs311; diesel up by Rs2 to Rs342')).toEqual({ petrol: 311, hsd: 342 })
    expect(extractFuelPrices('Petrol at Rs311, diesel at Rs342 from 4 December 2026')).toEqual({ petrol: 311, hsd: 342 })
  })
  it('takes the newest price two outlets agree on', () => {
    const h = 3_600_000
    const t = 1_800_000_000_000
    const v = [
      { value: 310, outlet: 'A', at: t - 72 * h },
      { value: 310, outlet: 'B', at: t - 70 * h },
      { value: 310, outlet: 'C', at: t - 60 * h },
      { value: 312, outlet: 'D', at: t - 30 * h },
      { value: 312, outlet: 'E', at: t - 29 * h },
      { value: 311, outlet: 'F', at: t - 3 * h },
      { value: 311, outlet: 'G', at: t - 2 * h },
      { value: 309, outlet: 'H', at: t - 1 * h },
    ]
    expect(latestAgreedValue(v)).toBe(311)
    expect(latestAgreedValue([{ value: 309, outlet: 'H', at: t }])).toBeNull()
  })
})

describe('fuel effective dates (4 Dec 2026: cut announced, in force from 5 Dec)', () => {
  const pub = Date.parse('2026-12-03T19:00:00Z')
  it('reads the effective day from a headline', () => {
    expect(effectiveDate('Petrol price in Pakistan from 4 December: Rs312 per litre - Investify', pub)).toBe('2026-12-04')
    expect(effectiveDate('Petrol at Rs311 from 5th December 2026', pub)).toBe('2026-12-05')
    expect(effectiveDate('Petrol price in Pakistan from 1 January: Rs300', Date.parse('2026-12-31T19:00:00Z'))).toBe('2027-01-01')
    expect(effectiveDate('Govt reduces petrol price by Re1 per litre', pub)).toBeNull()
  })
  it('keeps today\'s price until the announced one takes effect', () => {
    const v = [
      { value: 310, from: '2026-12-03' },
      { value: 312, from: '2026-12-04' },
      { value: 311, from: '2026-12-05' },
    ]
    expect(datedFuel(v, Date.parse('2026-12-04T03:00:00Z'))).toEqual({ current: { value: 312, from: '2026-12-04' }, next: { value: 311, from: '2026-12-05' } })
    // 00:30 PKT on 5 Dec
    expect(datedFuel(v, Date.parse('2026-12-04T19:30:00Z')).current).toEqual({ value: 311, from: '2026-12-05' })
  })
})

it('labels the announced day', () => {
  expect(nextLabel('2026-12-05')).toBe('5 December')
})

describe('fuel on 4 Dec 2026 (cut announced 3 Dec night, in force from 4 Dec)', () => {
  const pub = Date.parse('2026-12-03T18:10:00Z')
  it('reads other date forms', () => {
    expect(effectiveDate('Petrol falls to Rs311 per litre, diesel rises to Rs342 from Dec 4 - UrduPoint', pub)).toBe('2026-12-04')
    expect(effectiveDate('Petrol gets Rs1 cheaper, diesel price rises by Rs2 for December 4', pub)).toBe('2026-12-04')
    expect(effectiveDate('Petrol Price Drops to Rs 311 per Liter, Diesel Rises to Rs 342 from December 4', pub)).toBe('2026-12-04')
  })
  it('takes the value most outlets give for the day', () => {
    const v = [
      { value: 312, from: '2026-12-04', outlet: 'Investify' },
      { value: 311, from: '2026-12-04', outlet: 'Investify' },
      { value: 311, from: '2026-12-04', outlet: 'UrduPoint' },
      { value: 311, from: '2026-12-04', outlet: 'Hamariweb.com' },
      { value: 310, from: '2026-12-03', outlet: 'Investify' },
    ]
    expect(datedFuel(v, Date.parse('2026-12-04T12:00:00Z')).current).toEqual({ value: 311, from: '2026-12-04' })
  })
})

it('a midnight restatement loses a tie to the announcement made the night before (4 Dec 2026)', () => {
  const v = [
    { value: 312, from: '2026-12-04', outlet: 'Investify', at: Date.parse('2026-12-03T19:00:00Z') },
    { value: 311, from: '2026-12-04', outlet: 'UrduPoint', at: Date.parse('2026-12-03T18:10:00Z') },
  ]
  expect(datedFuel(v, Date.parse('2026-12-04T12:00:00Z')).current).toEqual({ value: 311, from: '2026-12-04' })
  const undated = [{ value: 311, outlet: 'Pakistan Today', at: Date.parse('2026-12-03T17:49:00Z') }]
  // an undated announcement made the evening before is a candidate of its own and wins the tie (311 was right on 4 Dec)
  expect(datedFuel([v[0]!], Date.parse('2026-12-04T12:00:00Z'), undated).current).toEqual({ value: 311, from: '2026-12-04' })
})

it('a lone dated midnight post loses to an undated evening announcement many outlets carry (5 Dec 2026)', () => {
  const dated = [{ value: 311, from: '2026-12-05', outlet: 'Investify', at: Date.parse('2026-12-04T19:00:00Z') }]
  const undated = ['Dawn', 'Geo News', 'The News Pakistan', 'Bol News'].map((outlet, i) => ({
    value: 313,
    outlet,
    at: Date.parse('2026-12-04T17:10:00Z') + i * 600_000,
  }))
  expect(datedFuel(dated, Date.parse('2026-12-05T03:00:00Z'), undated).current).toEqual({ value: 313, from: '2026-12-05' })
})

describe('evening announcement without a date (4 Dec 2026 22:06 PKT: petrol Rs313 from 5 Dec)', () => {
  const undated = [
    { value: 313, outlet: 'Bol News', at: Date.parse('2026-12-04T17:40:00Z') },
    { value: 313, outlet: 'Bloom Pakistan', at: Date.parse('2026-12-04T17:48:00Z') },
    { value: 311, outlet: 'Pakistan Today', at: Date.parse('2026-12-03T17:49:00Z') },
  ]
  const dated = { current: { value: 311, from: '2026-12-04' } }
  it('applies from the next day', () => {
    expect(agreedWithDay(undated)).toEqual({ value: 313, from: '2026-12-05' })
  })
  it('is the next price before midnight and today\'s price after', () => {
    expect(pickFuel(dated, agreedWithDay(undated), Date.parse('2026-12-04T18:45:00Z'))).toEqual({ current: 311, next: { value: 313, from: '2026-12-05' } })
    expect(pickFuel(dated, agreedWithDay(undated), Date.parse('2026-12-04T19:10:00Z'))).toEqual({ current: 313, next: undefined })
  })
  it('an older undated agreement does not beat a newer dated report', () => {
    expect(pickFuel({ current: { value: 311, from: '2026-12-04' } }, { value: 312, from: '2026-12-03' }, Date.parse('2026-12-04T12:00:00Z')).current).toBe(311)
  })

  it('5 Dec: a weekly-trend restatement 12 h after an old report is not an announcement', () => {
    const h = (iso: string) => Date.parse(iso)
    const undated = [
      { value: 313, outlet: 'Bloom Pakistan', at: h('2026-12-04T17:56:00Z') },
      { value: 313, outlet: 'UrduPoint', at: h('2026-12-04T18:00:00Z') },
      { value: 311, outlet: 'Auto Power', at: h('2026-12-04T19:12:00Z') },
      { value: 313, outlet: 'Bol News', at: h('2026-12-05T05:29:00Z') },
      { value: 311, outlet: 'Pakwheels', at: h('2026-12-05T07:54:00Z') },
    ]
    expect(latestAgreedValue(undated)).not.toBe(311)
    const dated = datedFuel([{ value: 311, from: '2026-12-05', outlet: 'Investify', at: h('2026-12-04T19:00:00Z') }], h('2026-12-05T10:05:00Z'), undated)
    expect(pickFuel(dated, agreedWithDay(undated), h('2026-12-05T10:05:00Z'))).toEqual({ current: 313, next: undefined })
  })

  it('6 Dec: weekly-trend roundups are not fuel announcements', () => {
    expect(isFuelRoundup('Weekly Fuel Price Trend: Petrol at Rs 311, Diesel at Rs 342- PakWheels Blog - Pakwheels')).toBe(true)
    expect(isFuelRoundup('Petrol price in Pakistan from 6 December: Rs313 per litre - Investify')).toBe(false)
    expect(isFuelRoundup('Petrol rises Rs2 to Rs313 per litre, diesel cut by Rs1 to Rs341 for three days - Profit')).toBe(false)
  })
})

describe('fuel agreement window (18 Dec 2026: next-morning restatement must not break the agreement)', () => {
  it('diesel Rs314 announced 17 Dec evening wins over the older Rs315 on 18 Dec', () => {
    const z = (s: string) => Date.parse(s)
    const undated = [
      { value: 315, outlet: 'Daily Pakistan', at: z('2026-12-16T17:14:00Z') },
      { value: 315, outlet: 'Hamariweb.com', at: z('2026-12-17T04:37:00Z') },
      { value: 315, outlet: 'Auto Power', at: z('2026-12-17T06:49:00Z') },
      { value: 314, outlet: 'UrduPoint', at: z('2026-12-17T17:10:00Z') },
      { value: 314, outlet: 'Pakistan Observer', at: z('2026-12-17T17:45:00Z') },
      { value: 314, outlet: 'NewzTodays', at: z('2026-12-17T18:38:00Z') },
      { value: 314, outlet: 'Pkrevenue.com', at: z('2026-12-17T22:14:00Z') },
      { value: 314, outlet: 'Hamariweb.com', at: z('2026-12-18T04:32:00Z') },
    ]
    const dated = [{ value: 315, from: '2026-12-17', outlet: 'Pakistan Today', at: z('2026-12-16T17:24:00Z') }]
    const now = z('2026-12-18T06:33:00Z')
    expect(agreedWithDay(undated)).toEqual({ value: 314, from: '2026-12-18' })
    expect(pickFuel(datedFuel(dated, now, undated), agreedWithDay(undated), now).current).toBe(314)
    // before midnight it is still tomorrow's price
    const eve = z('2026-12-17T18:00:00Z')
    expect(pickFuel(datedFuel(dated, eve, undated.filter((u) => u.at <= eve)), agreedWithDay(undated.filter((u) => u.at <= eve)), eve)).toEqual({ current: 315, next: { value: 314, from: '2026-12-18' } })
  })
})

describe('diesel changes without a level (22 Dec 2026: Re1 cut, page stayed on Rs314)', () => {
  const z = (s: string) => Date.parse(s)
  it('reads the amount and direction only when it is about diesel', () => {
    expect(dieselChange('Govt cuts diesel price by Re1, keeps petrol rate unchanged - Dawn')).toBe(-1)
    expect(dieselChange('Petrol price maintained, HSD’s cut by Re1 - Business Recorder')).toBe(-1)
    expect(dieselChange('Petrol Price Unchanged, Diesel Down by Rs1/Litre - Pakwheels')).toBe(-1)
    expect(dieselChange('Petrol price cut by Rs 5, diesel by Rs 4 per litre in latest revision - The Nation')).toBe(-4)
    expect(dieselChange('Petrol cut by Rs2, diesel hiked by Rs3 per litre')).toBe(3)
    expect(dieselChange('Petrol, diesel prices cut by Rs5 per litre')).toBeNull()
    expect(dieselChange('Petrol price reduced by Rs 5 per litre')).toBeNull()
    expect(dieselChange('Diesel rises to Rs342 from Dec 4')).toBeNull()
  })
  const level = { value: 314, from: '2026-12-18' }
  const cut = [
    { value: -1, outlet: 'Dawn', at: z('2026-12-21T16:56:00Z') },
    { value: -1, outlet: 'Business Recorder', at: z('2026-12-21T17:06:00Z') },
    { value: -1, outlet: 'Investify', at: z('2026-12-22T02:27:00Z') },
  ]
  it('applies from midnight, once, and not before', () => {
    expect(applyChanges(level, cut, z('2026-12-21T18:00:00Z'))?.value).toBe(314)
    expect(applyChanges(level, cut, z('2026-12-22T05:00:00Z'))).toEqual({ value: 313, from: '2026-12-22' })
    const afternoon = [...cut, { value: -1, outlet: 'A', at: z('2026-12-22T09:00:00Z') }, { value: -1, outlet: 'B', at: z('2026-12-22T10:00:00Z') }]
    expect(applyChanges(level, afternoon, z('2026-12-23T05:00:00Z'))?.value).toBe(313)
  })
  it('one outlet is not enough, and a newer reported level wins', () => {
    expect(applyChanges(level, cut.slice(0, 1), z('2026-12-22T05:00:00Z'))?.value).toBe(314)
    expect(applyChanges({ value: 313, from: '2026-12-22' }, cut, z('2026-12-22T05:00:00Z'))?.value).toBe(313)
  })
})

describe('one amount for both fuels (24 Dec 2026: diesel Rs314, page stayed on Rs313)', () => {
  const z = (s: string) => Date.parse(s)
  it('reads the amount and direction of real headlines', () => {
    for (const t of [
      'Govt raises petrol, diesel prices by Re1 per litre - Dawn',
      'Govt raises petrol, high-speed diesel prices by Re1 per litre - Geo News',
      'Petrol, diesel prices raised by Re1 per litre each - Business Recorder',
      'Petrol, HSD prices up by Re1 each - Business Recorder',
      'Pakistan hikes petrol and diesel prices by Rs1 per litre for Dec. 24 - ARYnews.tv',
    ]) expect(jointChange(t), t).toBe(1)
    expect(jointChange('Petrol, diesel prices cut by Rs5 per litre')).toBe(-5)
  })
  it('stays out when the amount is not for both fuels', () => {
    for (const t of [
      'Petrol price cut by Rs 5, diesel by Rs 4 per litre',
      'Govt cuts diesel price by Re1, keeps petrol rate unchanged',
      'Petrol and diesel prices cut by up to Rs5',
      'Petrol, diesel prices raised to Rs303, Rs314',
      'Petrol and diesel prices rise after last cut by Rs5',
    ]) expect(jointChange(t), t).toBeNull()
  })
  const level = { value: 313, from: '2026-12-22' }
  const joint = ['Dawn', 'Geo News', 'Business Recorder'].map((outlet) => ({ value: 1, outlet, at: z('2026-12-23T17:00:00Z'), joint: true }))
  it('moves diesel from midnight, once', () => {
    expect(applyChanges(level, joint, z('2026-12-23T18:00:00Z'))?.value).toBe(313)
    expect(applyChanges(level, joint, z('2026-12-24T05:00:00Z'))).toEqual({ value: 314, from: '2026-12-24' })
    expect(applyChanges({ value: 314, from: '2026-12-24' }, joint, z('2026-12-24T05:00:00Z'))?.value).toBe(314)
    expect(applyChanges(level, joint.slice(0, 1), z('2026-12-24T05:00:00Z'))?.value).toBe(313)
  })
  it('a diesel-only headline for the same day wins', () => {
    const own = ['A', 'B'].map((outlet) => ({ value: 2, outlet, at: z('2026-12-23T17:00:00Z') }))
    expect(applyChanges(level, [...joint, ...own], z('2026-12-24T05:00:00Z'))?.value).toBe(315)
  })
})

describe('year reviews name an old peak (27-28 Dec 2026: page showed Rs458 instead of Rs305)', () => {
  const at = (s: string) => Date.parse(s)
  const normal = [
    { value: 305, outlet: 'Dawn', at: at('2026-12-24T17:00:00Z') },
    { value: 305, outlet: 'Geo', at: at('2026-12-24T17:20:00Z') },
    { value: 303, outlet: 'Dawn', at: at('2026-12-23T17:00:00Z') },
    { value: 303, outlet: 'Profit', at: at('2026-12-23T17:05:00Z') },
    { value: 305, outlet: 'Investify', at: at('2026-12-27T02:00:00Z') },
  ]
  it('skips the two real headlines', () => {
    expect(isFuelRoundup("Pakistan's 2026 energy crisis: petrol hits Rs458, diesel Rs520 per litre - Dunya News")).toBe(true)
    expect(isFuelRoundup('Pakistan’s 2026 energy crisis: Oil shock sends petrol to Rs458 per litre - samaa tv')).toBe(true)
    expect(isFuelRoundup('Petrol price increased by Rs2 to Rs307 per litre from December 29, 2026 - Dawn')).toBe(false)
    expect(isFuelRoundup('OGRA increases petrol price by Re1 per litre, diesel rate unchanged until Dec 28 - The Express Tribune')).toBe(false)
  })
  it('two outlets are not enough for a price far from recent reports', () => {
    const peak = [
      { value: 458, outlet: 'Dunya News', at: at('2026-12-27T06:39:57Z') },
      { value: 458, outlet: 'samaa tv', at: at('2026-12-27T06:52:09Z') },
    ]
    expect(agreedWithDay([...normal, ...peak])?.value).toBe(458) // the bug
    expect(agreedWithDay(dropFarFromRecent([...normal, ...peak]))?.value).toBe(305)
  })
  it('a real jump carried by five outlets still gets through', () => {
    const jump = ['Dawn', 'Geo', 'ARY', 'The News', 'Samaa'].map((outlet, i) => ({ value: 360, outlet, at: at('2026-12-28T17:00:00Z') + i * 60_000 }))
    expect(agreedWithDay(dropFarFromRecent([...normal, ...jump]))?.value).toBe(360)
  })
})

describe('petrol change without the level (1 Jan 2027: Rs306 to Rs308, page stayed on Rs306)', () => {
  const at = (iso: string) => Date.parse(iso)
  it('reads the headlines of that night', () => {
    expect(petrolChange('Petrol price raised by Rs2 per litre, diesel cut by Rs2 - Dawn')).toBe(2)
    expect(petrolChange('Petrol up, diesel down Rs2 pe litre - Business Recorder')).toBe(2)
    expect(pairChange('Petrol up, diesel down Rs2 pe litre - Business Recorder')).toEqual({ petrol: 2, hsd: -2 })
    expect(petrolChange('Petrol Price in Pakistan Increased by Rs2 for January 1 - Pkrevenue.com')).toBe(2)
    expect(petrolChange('Petrol price up by Rs1, diesel down by Rs1 per litre for December 30 - Investify')).toBe(1)
    expect(dieselChange('Petrol price raised by Rs2 per litre, diesel cut by Rs2 - Dawn')).toBe(-2)
  })
  it('leaves diesel news, forecasts and tax news alone', () => {
    for (const t of [
      'Govt decreases diesel price by Rs2 per litre, keeps petrol rate unchanged - Business Recorder',
      'Diesel rate reduced by Rs2 per litre; petrol price unchanged - Investify',
      'Petrol Levy to Cost Refineries Rs19bn, Petrol May Fall by Rs3',
      'Petrol levy raised by Rs5 per litre',
      'Government raises petrol price, cuts HSD rate by Re1 per litre for Dec 30 - Investify',
      'Govt raises petrol, diesel prices by Re1 per litre',
    ]) expect(petrolChange(t), t).toBeNull()
  })
  const dated = [
    { value: 306, from: '2026-12-30', outlet: 'Investify', at: at('2026-12-30T02:30:00Z') },
    { value: 306, from: '2026-12-31', outlet: 'Investify', at: at('2026-12-30T19:00:00Z') },
    { value: 306, from: '2026-12-31', outlet: 'Daily Pakistan', at: at('2026-12-30T16:45:00Z') },
    { value: 306, from: '2027-01-01', outlet: 'Investify', at: at('2026-12-31T19:00:00Z') },
  ]
  const undated = [
    { value: 306, outlet: 'Hamariweb.com', at: at('2026-12-31T04:33:00Z') },
    { value: 306, outlet: 'Bol News', at: at('2026-12-31T05:22:00Z') },
  ]
  const change = (outlet: string, iso: string, from: string | null = null) => ({ value: 2, outlet, at: at(iso), from })
  const night = [change('Dawn', '2026-12-31T21:26:00Z'), change('Business Recorder', '2026-12-31T21:26:00Z'), change('Pkrevenue.com', '2026-12-31T22:15:00Z', '2027-01-01')]
  const now = at('2026-12-31T23:00:00Z')
  it('drops only the lone automatic repeat', () => {
    expect(dropRestated(dated).map((d) => d.from)).toEqual(['2026-12-30', '2026-12-31', '2026-12-31'])
  })
  it('moves 306 to 308', () => {
    expect(petrolInForce(dated, undated, night, now)).toEqual({ current: 308, next: undefined })
  })
  it('one outlet is not enough, and no change leaves the level', () => {
    expect(petrolInForce(dated, undated, night.slice(0, 1), now).current).toBe(306)
    expect(petrolInForce(dated, undated, [], now).current).toBe(306)
  })
  it('does not add the change again once the new level is reported', () => {
    const later = [...undated, { value: 308, outlet: 'Geo', at: at('2027-01-01T04:00:00Z') }, { value: 308, outlet: 'ARY', at: at('2027-01-01T04:30:00Z') }]
    expect(petrolInForce(dated, later, night, at('2027-01-01T06:00:00Z')).current).toBe(308)
  })
})

describe('diesel level kept between runs (1 Jan 2027)', () => {
  const held = { value: 311, from: '2026-12-31' }
  it('uses the held level only when the news has none or an older one', () => {
    expect(newerLevel(undefined, held)).toEqual(held)
    expect(newerLevel({ value: 313, from: '2026-12-30' }, held)).toEqual(held)
    expect(newerLevel({ value: 315, from: '2026-12-31' }, held)?.value).toBe(315)
    expect(newerLevel(undefined, null)).toBeUndefined()
  })
  it('moves the held level by the change two outlets announced', () => {
    const at = Date.parse('2026-12-31T21:26:00Z')
    const changes = ['Petrol price raised by Rs2 per litre, diesel cut by Rs2 - Dawn', 'Petrol up, diesel down Rs2 pe litre - Business Recorder'].map((t) => ({
      value: pairChange(t)?.hsd ?? dieselChange(t)!, outlet: t.split(' - ')[1]!, at, from: null,
    }))
    expect(applyChanges(newerLevel(undefined, held), changes, Date.parse('2026-12-31T23:00:00Z'))).toEqual({ value: 309, from: '2027-01-01' })
  })
  it('keeps only fuel headlines', () => {
    expect(isFuelTitle('HSD price up by Rs2, petrol’s kept unchanged - Investify')).toBe(true)
    expect(isFuelTitle('Gold rate in Pakistan today, Thursday 31 December: Rs378,536 per tola - Investify')).toBe(false)
  })
})
