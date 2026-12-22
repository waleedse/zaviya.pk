import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { LLMRouter } from './router.js'
import { CliProvider } from './cli.js'
import { QuotaExhaustedError, isQuotaExhausted } from './gemini.js'

describe('LLMRouter', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('falls back to gemini when ollama unhealthy', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'int_1',
            steps: [{ type: 'model_output', content: [{ type: 'text', text: '{"decision":"reject"}' }] }],
          }),
          { status: 200 },
        ),
      )

    const router = new LLMRouter({ geminiApiKey: 'test-key', ollamaUrl: 'http://127.0.0.1:11434' })
    const res = await router.chat('triage', {
      messages: [{ role: 'user', content: 'score' }],
      timeoutMs: 5000,
    })
    expect(res.provider).toBe('gemini')
  })

  describe('out of quota: the caller waits for whichever engine is back first', () => {
    const inHours = (h: number) => Date.now() + h * 3_600_000
    const run = async (freeAt: number, geminiReset: number, task: 'write_en' | 'vision' = 'write_en') => {
      vi.mocked(fetch).mockImplementation(async () => new Response('{}', { status: 200 }))
      const provider = { isResting: () => true, availableAt: () => freeAt, chat: vi.fn() } as unknown as CliProvider
      const router = new LLMRouter({
        geminiApiKey: 'test-key',
        localModel: 'off',
        subscriptionChain: [{ provider, model: 'haiku', tasks: ['write_en'] }],
      })
      const gemini = (router as unknown as { gemini: { chat: unknown } }).gemini
      gemini.chat = async () => {
        throw new QuotaExhaustedError(geminiReset, { a: 'cooling' })
      }
      const err = await router.chat(task, { messages: [{ role: 'user', content: 'x' }] }).catch((e: unknown) => e)
      if (!isQuotaExhausted(err)) throw err
      return err.resetAt
    }
    it('Claude plan back in an hour, Gemini tomorrow: an hour', async () => {
      const soon = inHours(1)
      expect(await run(soon, inHours(19))).toBe(soon)
    })
    it('Gemini back first: Gemini', async () => {
      const soon = inHours(1)
      expect(await run(inHours(4), soon)).toBe(soon)
    })
    it('a task the plan does not do keeps the Gemini time', async () => {
      const reset = inHours(19)
      expect(await run(inHours(1), reset, 'vision')).toBe(reset)
    })
  })
})
