import { describe, expect, it } from 'vitest'
import { classify, extractLinks } from '@/lib/results/watch-parse'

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
