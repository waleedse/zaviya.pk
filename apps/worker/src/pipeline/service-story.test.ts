import { describe, expect, it } from 'vitest'
import { countWords, isServiceStory, MIN_SERVICE_WORDS } from './service-story.js'

const N = MIN_SERVICE_WORDS
describe('isServiceStory (real headlines of December 2026)', () => {
  it.each([
    ['PTA SIM verification deadline is December 31, 2026', 'tech-telecom'],
    ['HEC scholarships 2026: 160 undergraduate semester exchanges abroad', 'education-jobs'],
    ['Pakistani students face losing Finland places over Qatar visa', 'education-jobs'],
    ['120 Romania truck driver vacancies open for HTV licence holders', 'education-jobs'],
    ['Rs40,000 Prize Bond Result 2026: Bond 835661 Wins Rs8 Crore', 'business'],
    ['Punjab board matric admission 2027: three fee windows until January', 'education-jobs'],
    ["Karachi traffic plan for Quaid-e-Azam's 150th birth anniversary: roads closed at 4pm", 'pakistan'],
    ['Free visas in Saudi Arabia lack legal standing, Pakistan says', 'pakistan'],
  ])('takes %s', (t, c) => expect(isServiceStory(t, N, c)).toBe(true))
  it.each([
    ['FIA arrests most wanted suspect in Mirpur visa fraud', 'pakistan'],
    ['Lahore High Court voids order asking Afghan medical students to leave Pakistan', 'education-jobs'],
    ['Gulf Giants win ILT20 2026: results and standings', 'cricket'],
    ['CM Bugti urges Western circles to review terror policy', 'pakistan'],
    ['NUML and CUSIT sign MoU on language education', 'education-jobs'],
  ])('leaves %s', (t, c) => expect(isServiceStory(t, N, c)).toBe(false))
  it('needs enough text', () => {
    expect(isServiceStory('PTA SIM verification deadline is December 31, 2026', N - 1, 'tech-telecom')).toBe(false)
    expect(isServiceStory(undefined, 900)).toBe(false)
    expect(countWords(' one  two\nthree ')).toBe(3)
  })
})
