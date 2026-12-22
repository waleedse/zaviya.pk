import { describe, expect, it } from 'vitest'
import { copiedRuns, checkOriginality } from './qa-checks.js'
import { bestPitch } from './pitch.js'
import { isServiceCluster, isServiceTitle, writePriority } from './service-story.js'
import { loneLowDeskReject, publishRank, triagePriority } from './triage-order.js'
import { applyTriageRules } from './triage-rules.js'
import { writeRestMs } from '../queues.js'

const now = Date.parse('2026-12-22T12:00:00Z')
const item = (title: string, h = 1) => ({ title, publishedAt: new Date(now - h * 3_600_000).toISOString() })
const lone = (title: string, h = 1) => ({ headline: title, distinctSources: 1, items: [item(title, h)] })

describe('isServiceTitle: real headlines of 15-22 Dec 2026', () => {
  it.each([
    'Pakistani Students Can Apply for Hungary Fully Funded Scholarships 2027–2028 - Bloom Pakistan',
    'NTS Holds Recruitment Test for 294 Punjab Police Communication posts',
    'How to get a passport reprint through Pak-ID mobile app - ARY News',
    'Bank Holiday Confirmed',
    'Winter vacation in colleges from 24th - Dawn',
    'NADRA launches dedicated helpline to support overseas Pakistanis - Daily Times',
    'Hajj Registration Restarts Today',
    'German Consulate closes: visa applications to resume in January',
  ])('yes: %s', (t) => expect(isServiceTitle(t)).toBe(true))

  it.each([
    'Unauthorised peace bodies in KP cost 36 more cops their jobs, two arrested - Dawn',
    'NEET results 2026: Delhi students top',
    'Walmart laptop deals before the holiday - CNET',
    'Real Madrid manager jobs merry-go-round',
    'Lahore gets a new park - Rozee Jobs',
    'JOB NOT YET DONE as Pakistan lose five wickets',
  ])('no: %s', (t) => expect(isServiceTitle(t)).toBe(false))

  it('keeps cricket and world desks out', () => {
    expect(isServiceTitle('Results: Pakistan squad registration', 'cricket')).toBe(false)
    expect(isServiceTitle('US visas suspended', 'world')).toBe(false)
  })

  it('one service item in a big mixed cluster does not turn it into a service cluster', () => {
    expect(isServiceCluster({ headline: 'PM meets Omani minister', items: [item('PM in Muscat'), item('Oman jobs for Pakistanis'), item('PM, sultan meet')] })).toBe(false)
    expect(isServiceCluster({ headline: 'PM meets Omani minister', items: [item('Oman jobs for Pakistanis'), item('Oman to hire: jobs open'), item('PM visit')] })).toBe(true)
  })
})

describe('order of work', () => {
  const service = lone('HEC announces 61 fully funded Chinese scholarships')
  const other = lone('Lahore mayor opens a flower show')
  it('triage takes a lone service story before a two-outlet ordinary one, and never closes it by the 6 h rule', () => {
    expect(triagePriority(service, { now })).toBeLessThan(triagePriority({ ...other, distinctSources: 3 }, { now }))
    const old = lone('Germany opens skilled worker visas', 8)
    expect(loneLowDeskReject(old, { weights: { world: 0.6 }, now })).toBeNull()
    expect(loneLowDeskReject(lone('A minister in Peru resigns', 8), { weights: { world: 0.6 }, now })).toMatch(/closed by rule/)
  })
  it('writer: breaking and service first, then high, then normal', () => {
    expect(writePriority({ title: 'x', suggested: 'breaking' })).toBe(1)
    expect(writePriority({ title: service.headline, suggested: 'normal' })).toBe(1)
    expect(writePriority({ title: other.headline, suggested: 'high' })).toBe(2)
    expect(writePriority({ title: other.headline })).toBe(3)
  })
  it('a service pitch beats an ordinary one of a slightly higher score, not a much stronger one', () => {
    const s = { clusterId: 's', headline: service.headline, weightedScore: 0.6 }
    expect(bestPitch([s, { clusterId: 'o', headline: other.headline, weightedScore: 0.7 }])?.clusterId).toBe('s')
    expect(bestPitch([s, { clusterId: 'o', headline: other.headline, weightedScore: 0.9 }])?.clusterId).toBe('o')
  })
  it('publish slot: a service story wakes with the trending ones', () => {
    const base = { category: 'pakistan', trend: false, items: [item('a')] }
    expect(publishRank({ ...base, service: true }, { now })).toBeLessThan(publishRank(base, { now }))
  })
})

describe('applyTriageRules: one tier-3 source', () => {
  const verdict = { decision: 'publish', category: 'pakistan', pakistanRelevance: 0.9, newsworthiness: 0.6, sourceCredibility: 0.6, suggestedPriority: 'normal', sensitivityFlags: [] as string[], reason: 'useful' }
  const ctx = { maxTier: 3 as const, distinctSources: 1, settings: { categoryWeights: { pakistan: 0.77 } }, now: new Date(now) }
  const run = (v: object, c: object) => applyTriageRules({ ...verdict, ...v } as never, { ...ctx, ...c } as never).outcome
  it('a service story goes on to review', () => expect(run({}, { service: true })).toBe('review'))
  it('an ordinary one is still rejected', () => expect(run({}, { service: false })).toBe('reject'))
  it('unverified, off-topic or model-rejected service stories are still rejected', () => {
    expect(run({ sensitivityFlags: ['unverified'] }, { service: true })).toBe('reject')
    expect(run({ pakistanRelevance: 0.4 }, { service: true })).toBe('reject')
    expect(run({ decision: 'reject' }, { service: true })).toBe('reject')
  })
})

describe('copy check tells the writer what to reword', () => {
  const src = 'The Punjab government has announced winter vacations for all public and private colleges from December 24. Classes resume on January 5.'
  it('lists the copied runs, longest first', () => {
    const body = 'In Lahore the Punjab government has announced winter vacations for all public and private colleges, a notice says. Students return later: classes resume on january 5 as before.'
    const runs = copiedRuns(body, src)
    expect(runs[0]).toBe('the punjab government has announced winter vacations for all public and private colleges')
    expect(runs[1]).toBe('classes resume on january 5')
    expect(checkOriginality(body, [src])[0]).toContain('"the punjab government has announced')
  })
  it('says nothing about an original text', () => expect(copiedRuns('Colleges close early this winter, officials told students.', src)).toEqual([]))
})

describe('writeRestMs', () => {
  it('rests until a model is free, between 1 and 15 minutes', () => {
    expect(writeRestMs(now + 5 * 60_000, now)).toBe(5 * 60_000)
    expect(writeRestMs(now - 1, now)).toBe(60_000)
    expect(writeRestMs(now + 19 * 3_600_000, now)).toBe(15 * 60_000)
  })
})
