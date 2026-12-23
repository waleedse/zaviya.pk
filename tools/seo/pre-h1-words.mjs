#!/usr/bin/env node
// Counts the visible words that come before the first <h1> in a page's HTML.
// Google (Mueller, 17 Jul 2026): filler and moving elements before the answer count against page experience.
// Target: under 60 words. Usage:
//   node tools/seo/pre-h1-words.mjs https://zaviya.pk/token-tax-punjab http://localhost:3000/passport-fee-pakistan
//   node tools/seo/pre-h1-words.mjs --file built-page.html
//   node tools/seo/pre-h1-words.mjs --base http://localhost:3000 --default   (the standard page list)
//   add --show to print the text before the h1.
import { readFileSync } from 'node:fs'

const DEFAULT_PATHS = [
  '/petrol-price-today-pakistan',
  '/gold-rate-today-pakistan',
  '/passport-fee-pakistan',
  '/token-tax-punjab',
  '/results/matric-supplementary-result-2026',
  '/results/inter-supplementary-result-2026',
  '/results/matric-date-sheet-2027',
  '/results/inter-date-sheet-2027',
  '/winter-vacations-2026-27/punjab',
]
const LIMIT = 60

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(n) ? String.fromCodePoint(n) : ' '
    }
    return ENTITIES[e.toLowerCase()] ?? ' '
  })

/** Visible text before the first <h1>, or null when the page has no h1. */
export function textBeforeH1(html) {
  const m = /<h1[\s>]/i.exec(html)
  if (!m) return null
  let head = html.slice(0, m.index)
  head = head.replace(/<!--[\s\S]*?-->/g, ' ')
  head = head.replace(/<(script|style|noscript|template|svg|head)\b[\s\S]*?<\/\1>/gi, ' ')
  head = head.replace(/<[^>]+>/g, ' ')
  return decode(head).replace(/\s+/g, ' ').trim()
}

export function wordsBeforeH1(html) {
  const text = textBeforeH1(html)
  if (text === null) return { words: null, text: '' }
  const words = text.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w))
  return { words: words.length, text }
}

async function main() {
  const args = process.argv.slice(2)
  const show = args.includes('--show')
  const baseIdx = args.indexOf('--base')
  const base = baseIdx >= 0 ? args[baseIdx + 1] : 'https://zaviya.pk'
  const fileIdx = args.indexOf('--file')
  const targets = []
  if (fileIdx >= 0) targets.push({ label: args[fileIdx + 1], html: readFileSync(args[fileIdx + 1], 'utf8') })
  const skip = new Set([baseIdx + 1, fileIdx + 1])
  const urls = args.filter((a, i) => !a.startsWith('--') && !skip.has(i))
  if (args.includes('--default')) urls.push(...DEFAULT_PATHS.map((p) => base + p))
  for (const arg of urls) {
    const u = arg.startsWith('/') ? base + arg : arg
    const res = await fetch(u, { headers: { 'user-agent': 'zaviya-pre-h1-words/1.0' } })
    targets.push({ label: u, html: await res.text(), status: res.status })
  }
  if (!targets.length) {
    console.error('usage: pre-h1-words.mjs <url...> | --file page.html | --base URL --default [--show]')
    process.exit(2)
  }
  let failed = false
  for (const t of targets) {
    const { words, text } = wordsBeforeH1(t.html)
    const verdict = words === null ? 'NO-H1' : words < LIMIT ? 'OK' : 'OVER'
    if (verdict !== 'OK') failed = true
    console.log(`${String(words ?? '-').padStart(4)}  ${verdict.padEnd(5)}  ${t.label}${t.status && t.status !== 200 ? ` (HTTP ${t.status})` : ''}`)
    if (show) console.log(`      ${text}\n`)
  }
  process.exit(failed ? 1 : 0)
}

if (import.meta.url === `file://${process.argv[1]}`) main()
