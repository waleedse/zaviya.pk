import { expect, it } from 'vitest'
import { crashGuard, GUARD_MAX, GUARD_WINDOW_MS, isFetchParserAssertion } from './crash-guard.js'

const err = (stack: string, code = 'ERR_ASSERTION') => Object.assign(new Error('false == true'), { code, stack })
const real = err('AssertionError [ERR_ASSERTION]: false == true\n    at Parser.finish (node:internal/deps/undici/undici:6229:9)\n    at TLSSocket.<anonymous> (node:internal/deps/undici/undici:6563:36)')

it('knows only the fetch parser assertion', () => {
  expect(isFetchParserAssertion(real)).toBe(true)
  expect(isFetchParserAssertion(err('AssertionError\n    at check (/app/apps/worker/src/x.ts:1:1)'))).toBe(false)
  expect(isFetchParserAssertion(err(real.stack!, 'ECONNRESET'))).toBe(false)
  expect(isFetchParserAssertion('false == true')).toBe(false)
})
it('gives up when they keep coming, and forgets old ones', () => {
  let t = 0
  const ok = crashGuard(() => t)
  for (let i = 0; i < GUARD_MAX; i++) expect(ok(real)).toBe(true)
  expect(ok(real)).toBe(false)
  t += GUARD_WINDOW_MS + 1
  expect(ok(real)).toBe(true)
  expect(ok(new Error('other'))).toBe(false)
})
