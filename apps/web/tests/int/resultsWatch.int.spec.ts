import { describe, expect, it } from 'vitest'
import { canCreateExam, classify, extractLinks } from '@/lib/results/watch-parse'

describe('results watch: classify', () => {
  it('reads Punjab style SSC supplementary links', () => {
    expect(classify('Result SSC (Part-I & II) 2nd Annual 2026')).toEqual({ kind: 'result', classes: [9, 10], session: 'supplementary', year: 2026 })
    expect(classify('Matric Part-I Supplementary Result 2026')).toEqual({ kind: 'result', classes: [9], session: 'supplementary', year: 2026 })
    expect(classify('SSC Part-II Annual Result 2026')).toEqual({ kind: 'result', classes: [10], session: 'annual', year: 2026 })
  })
  it('reads intermediate and class names', () => {
    expect(classify('HSSC 1st Annual Examination 2026 Result')).toEqual({ kind: 'result', classes: [11, 12], session: 'annual', year: 2026 })
    expect(classify('Inter Part-I Result 2026')).toEqual({ kind: 'result', classes: [11], session: null, year: 2026 })
    expect(classify('9th Class Result 2026')).toEqual({ kind: 'result', classes: [9], session: null, year: 2026 })
    expect(classify('1st Year Supplementary Result 2026').classes).toEqual([11])
  })
  it('does not read "2nd annual" as 2nd year', () => {
    expect(classify('Result HSSC 2nd Annual 2026').classes).toEqual([11, 12])
  })
  it('tells date sheets and roll number slips from results', () => {
    expect(classify('Re-Revised Datesheet - SSC Annual-II Exam 2026').kind).toBe('datesheet')
    expect(classify('Roll No Slips Matric 2027').kind).toBe('rollslip')
    expect(classify('Know Your Results').kind).toBe('result')
    expect(classify('Know Your Results').classes).toEqual([])
  })
})

describe('results watch: extractLinks', () => {
  it('keeps result-like anchors, absolute and unique', () => {
    const html = `<a href="/results/">Results</a><a href="/results/">Results</a><a href="https://x.pk/a.pdf"><span>Result SSC 2nd Annual 2026</span></a><a href="/about">About us</a><a href="#top">Result</a>`
    expect(extractLinks(html, 'https://bisep.edu.pk/')).toEqual([
      { href: 'https://bisep.edu.pk/results/', text: 'Results' },
      { href: 'https://x.pk/a.pdf', text: 'Result SSC 2nd Annual 2026' },
    ])
  })
  it('a press note about the result date is a notice, not the result (Sargodha 4 Dec 2026)', () => {
    expect(classify('Press Note No.249-ACE(M) Dated 01-12-2026 Regarding Result Announcement of SSC 2nd Annual Examination 2026 NEW').kind).toBe('notice')
    expect(classify('Result SSC (Part-I & II) 2nd Annual 2026').kind).toBe('result')
  })
})

describe('results watch: links seen on board sites in Dec 2026', () => {
  it('reads "A-II" and "Bi-Annual" as the second annual session', () => {
    expect(classify('HSSC A-II 2026 Result')).toEqual({ kind: 'result', classes: [11, 12], session: 'supplementary', year: 2026 })
    expect(classify('SSC A-I 2026 Result')).toEqual({ kind: 'result', classes: [9, 10], session: 'annual', year: 2026 })
    expect(classify('GET HSSC BI-ANNUAL RESULT 2026').session).toBe('supplementary')
    expect(classify('F.A-II Result 2026').session).toBeNull()
  })
  it('does not take scholarships, result cards, old results or other courses for a new result', () => {
    for (const t of [
      '14 DEC National Talent Scholarship: Eligible Candidates Declared on the Result of SSC Annual-I Examination 2026',
      'Result Card - SSC (9th) First Annual Exam 2026 (Regular)',
      '23 Oct 2026 OLD RESULTS SSC ANNUAL 2025 AND 2026',
      'Gazette HSSC 1st Annual 2026 Medical Technology',
    ])
      expect(classify(t).kind, t).toBe('other')
  })
  it('adds a missing exam only for a second annual result of the running cycle', () => {
    const quetta = classify('15 Dec 2026 New GAZETTE HSSC-II 2nd Annual Examination 2026 Official Gazette of HSSC Part-II (12th Class) 2nd Annual')
    expect(quetta).toEqual({ kind: 'result', classes: [12], session: 'supplementary', year: 2026 })
    expect(canCreateExam(quetta, '2026-12-15')).toBe(true)
    expect(canCreateExam(quetta, '2027-01-12')).toBe(true)
    expect(canCreateExam(quetta, '2027-04-02')).toBe(false)
    expect(canCreateExam(classify('Result HSSC 2nd Annual 2025'), '2026-12-15')).toBe(false)
    expect(canCreateExam(classify('SSC Annual Result 2026'), '2026-12-15')).toBe(false)
    expect(canCreateExam(classify('Date Sheet HSSC 2nd Annual 2026'), '2026-12-15')).toBe(false)
  })
})
