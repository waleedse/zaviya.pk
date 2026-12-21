import { describe, expect, it, vi } from 'vitest'
import { LISTING_GAP_MS, SENT_KEY, changedPages, parseSitemap, runIndexNowSweep } from './indexnow-sweep'

const O = 'https://zaviya.pk'
const xml = (rows: [string, string?][]) => `<urlset>${rows.map(([p, m]) => `<url>\n<loc>${O}${p}</loc>\n${m ? `<lastmod>${m}</lastmod>` : ''}</url>`).join('')}</urlset>`

function setup(body: string, state?: object) {
  const store = new Map<string, string>(state ? [[SENT_KEY, JSON.stringify(state)]] : [])
  const request = vi.fn().mockResolvedValue({ ok: true })
  const kv = { get: async (k: string) => store.get(k) ?? null, set: async (k: string, v: string) => store.set(k, v) }
  const run = (now = 1_000) => runIndexNowSweep({ request: request as never, kv, sitemapUrl: `${O}/sitemap.xml`, now: () => now, fetchFn: (async () => new Response(body)) as never })
  return { store, request, run }
}

describe('IndexNow sitemap sweep', () => {
  it('reads urls with and without lastmod', () => {
    expect(parseSitemap(xml([['/results', 't1'], ['/about']]))).toEqual([{ url: `${O}/results`, lastmod: 't1' }, { url: `${O}/about`, lastmod: '' }])
  })

  it('announces a page once per change', async () => {
    const a = setup(xml([['', 's1'], ['/results/bise-hyderabad/class-9', 't1']]))
    expect((await a.run()).announced).toBe(2)
    expect((await a.run()).announced).toBe(0)
    expect(a.request).toHaveBeenCalledTimes(1)
    const b = setup(xml([['', 's1'], ['/results/bise-hyderabad/class-9', 't2']]), JSON.parse(a.store.get(SENT_KEY)!))
    expect((await b.run()).urls).toEqual([`${O}/results/bise-hyderabad/class-9`])
  })

  it('holds home and news sections to one announcement per 6 hours', () => {
    const pages = parseSitemap(xml([['', 's2'], ['/pakistan', 's2'], ['/petrol-price-today-pakistan', 'p2']]))
    const sent = Object.fromEntries(pages.map((p) => [p.url, ['old', 0] as [string, number]]))
    expect(changedPages(pages, sent, LISTING_GAP_MS - 1).map((p) => p.url)).toEqual([`${O}/petrol-price-today-pakistan`])
    expect(changedPages(pages, sent, LISTING_GAP_MS)).toHaveLength(3)
  })

  it('keeps pages unsent when the ping fails, and keeps batches that went out', async () => {
    const s = setup(xml(Array.from({ length: 150 }, (_, i) => [`/p${i}`, 't'] as [string, string])))
    s.request.mockResolvedValueOnce({ ok: true }).mockRejectedValueOnce(new Error('502'))
    await expect(s.run()).rejects.toThrow('502')
    expect(Object.keys(JSON.parse(s.store.get(SENT_KEY)!))).toHaveLength(100)
    expect((await s.run()).announced).toBe(50)
  })

  it('fails on an empty sitemap without touching the state', async () => {
    const s = setup('<urlset></urlset>', { [`${O}/x`]: ['t', 1] })
    await expect(s.run()).rejects.toThrow('no urls')
    expect(JSON.parse(s.store.get(SENT_KEY)!)).toEqual({ [`${O}/x`]: ['t', 1] })
  })
})
