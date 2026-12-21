import { describe, expect, it } from 'vitest'
import { foundAtLabel, pickNewLinks } from '@/lib/results/new-links'
import { canCreateExam, classify, extractAnnouncements, extractBundleFiles, extractLinks, isResultFile, linkInfo } from '@/lib/results/watch-parse'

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

describe('results watch: files a board names only by code', () => {
  it('sees Hyderabad\'s class 9 result (9 Dec 2026: the link text was only "SCIENCE GROUP")', () => {
    const [bare] = extractLinks('<a href="SSISCI26.pdf"><b>SCIENCE GROUP</b></a>', 'https://biseh.edu.pk/')
    expect(bare).toEqual({ href: 'https://biseh.edu.pk/SSISCI26.pdf', text: 'SCIENCE GROUP' })
    expect(linkInfo(bare!).kind).toBe('file')
    // As it stands on the site: the exam is in the heading above
    const [l] = extractLinks('<p align="left"><b>SSC-I ANNUAL EXAMINATION 2026</a></b>\r\n<br>\r\n<font size="3"><a href="SSISCI26.pdf">SCIENCE GROUP&nbsp; <img src="NewBlink.gif"/></a>', 'https://biseh.edu.pk/')
    expect(l!.text).toBe('SSC-I ANNUAL EXAMINATION 2026: SCIENCE GROUP')
    expect(linkInfo(l!)).toEqual({ kind: 'file', classes: [9], session: 'annual', year: 2026 })
  })
  it('reads the Sindh word HSC like HSSC', () => {
    expect(classify('HSC Part II Annual Examination 2026 - Result Proclamation')).toEqual({ kind: 'result', classes: [12], session: 'annual', year: 2026 })
    expect(classify('HSC-I Annual Result 2026').classes).toEqual([11])
    expect(classify('Result HSC-I & II 2nd Annual 2026').classes).toEqual([11, 12])
    expect(classify('Result HSC 2nd Annual 2026').classes).toEqual([11, 12])
  })
  it('knows a result file from a form, a fee notice or an exam centre list', () => {
    for (const f of ['hsc26medresult.pdf', 'SSC26gres.pdf', 'HSIPM26.pdf', 'POSITIONS%20HSC%20PM%20Annual%202026-UAXaE2TN.pdf', 'HSC26COMSTAT.jpg']) expect(isResultFile(`https://x.pk/${f}`), f).toBe(true)
    for (const f of ['SSC%20Admission%20Form.pdf', 'HSC%20Fee%20Schedule%202026.pdf', 'Centre%20List%20of%20SSC%20Annual%202026.pdf', 'logo.png', 'REVISED%20TT%20HSC%202024.pdf', 'Assistant%20Controller%20of%20Examinations%20(HSC-C).jpg', 'SSC-results', 'ssc%zz.html']) expect(isResultFile(`https://x.pk/${f}`), f).toBe(false)
  })
  it('a document called statistics is a result file, a scholarship notice is not', () => {
    const doc = 'https://bisesba.edu.pk/documents/ef45/WhatsApp%20Image%202026-12-03.jpeg'
    expect(linkInfo({ href: doc, text: 'View HSC Part I Annual Examination 2026 - Pre-Medical Statistics' }).kind).toBe('file')
    expect(linkInfo({ href: 'https://x.pk/SSC-scholarship-result.pdf', text: 'Scholarship: result of SSC' }).kind).toBe('other')
  })
  it('reads Sukkur\'s files from the script bundle, one per name', () => {
    const js = `a="/assets/_Gazette_HSC%20_%20I%20%201ST%20ANNUAL_PRE-MEDICAL_26%20%20SUKKUR-kjOm02Kh.pdf",b='/assets/_Gazette_HSC%20_%20I%20%201ST%20ANNUAL_PRE-MEDICAL_26%20%20SUKKUR-AAAA02Kh.pdf',c="/assets/logo-Dch_1E5B.png"`
    expect(extractBundleFiles(js, 'https://www.bisesuksindh.edu.pk/')).toEqual([
      { href: 'https://www.bisesuksindh.edu.pk/assets/_Gazette_HSC%20_%20I%20%201ST%20ANNUAL_PRE-MEDICAL_26%20%20SUKKUR-kjOm02Kh.pdf', text: 'Gazette HSC I 1ST ANNUAL PRE-MEDICAL 26 SUKKUR', sameByText: true },
    ])
  })
  it('reads Larkana\'s notices from JSON and survives a broken answer', () => {
    const json = JSON.stringify({ announcements: [{ id: 40, title: 'HSC Part-I Annual Result 2026 Announced' }, { id: 29, title: 'Tender Document' }, { id: 5 }] })
    expect(extractAnnouncements(json, 'https://biselrk.com/api/announcements/public')).toEqual([{ href: 'https://biselrk.com/notifications/40', text: 'HSC Part-I Annual Result 2026 Announced' }])
    expect(extractAnnouncements('<html>', 'https://biselrk.com/')).toEqual([])
    expect(extractAnnouncements('null', 'https://biselrk.com/')).toEqual([])
  })
})

describe('new links shown on the result pages', () => {
  const row = (board_slug: string, url: string, text: string, first_seen = '2026-12-09T13:10:00Z') => ({ board_slug, url, text, first_seen })
  it('names the file when the text says little, and drops menu links, scholarships and repeats', () => {
    const out = pickNewLinks([
      row('bise-hyderabad', 'https://biseh.edu.pk/SSISCI26.pdf', 'SCIENCE GROUP'),
      row('bise-hyderabad', 'https://biseh.edu.pk/SSISCI26.pdf', 'SCIENCE GROUP NEW'),
      row('bise-shaheed-benazirabad', 'https://bisesba.edu.pk/results', 'Results'),
      row('bise-shaheed-benazirabad', 'https://bisesba.edu.pk/documents/1/WhatsApp%20Image.jpeg', 'View HSC Part I Annual Examination 2026 &#x2014; Pre-Medical Statistics (Image (JPG), opens in a new tab)'),
      row('bise-malakand', 'https://x.pk/a', '14 DEC National Talent Scholarship: Eligible Candidates Declared on the Result of SSC Annual-I'),
      row('bise-quetta', 'https://bbise.edu.pk/n/1', 'GAZETTE HSSC-I 2nd Annual Examination 2026 &#x2014; Part-I'),
    ])
    expect(out).toEqual({
      'bise-hyderabad': [{ href: 'https://biseh.edu.pk/SSISCI26.pdf', label: 'SCIENCE GROUP (SSISCI26.pdf)', foundAt: '2026-12-09T13:10:00.000Z' }],
      'bise-shaheed-benazirabad': [{ href: 'https://bisesba.edu.pk/documents/1/WhatsApp%20Image.jpeg', label: 'HSC Part I Annual Examination 2026 \u2014 Pre-Medical Statistics', foundAt: '2026-12-09T13:10:00.000Z' }],
      'bise-quetta': [{ href: 'https://bbise.edu.pk/n/1', label: 'GAZETTE HSSC-I 2nd Annual Examination 2026 \u2014 Part-I', foundAt: '2026-12-09T13:10:00.000Z' }],
    })
  })
  it('shows at most six per board, in Pakistan time', () => {
    const many = Array.from({ length: 9 }, (_, i) => row('bise-sukkur', `https://s.pk/${i}.pdf`, `Gazette ${i}`))
    expect(pickNewLinks(many)['bise-sukkur']).toHaveLength(6)
    expect(foundAtLabel('2026-12-09T13:10:00Z')).toBe('9 December 2026, 6:10 pm')
  })
})
