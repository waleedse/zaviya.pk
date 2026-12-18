import { describe, it, expect } from 'vitest'
import { findSourcePhoto, imageSize, looksLikeGenericImage, orderSourceItems } from './source-photo.js'

function png(w: number, h: number, pad = 20_000): Buffer {
  const b = Buffer.alloc(pad)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0)
  b.writeUInt32BE(13, 8)
  b.write('IHDR', 12, 'ascii')
  b.writeUInt32BE(w, 16)
  b.writeUInt32BE(h, 20)
  return b
}

const page = (og: string) => `<html><head><meta property="og:image" content="${og}"></head></html>`
const resp = (body: string | Buffer, type: string) =>
  new Response(body as BodyInit, { status: 200, headers: { 'content-type': type } })

function fakeFetch(map: Record<string, Response | (() => Response)>) {
  return (async (url: string) => {
    const r = map[String(url)]
    if (!r) return new Response('', { status: 404 })
    return typeof r === 'function' ? r() : r.clone()
  }) as unknown as typeof fetch
}

const item = (url: string, name = 'Dawn', trustTier: 1 | 2 | 3 = 2) => ({ url, source: { name, trustTier } })

describe('source photo hero', () => {
  it('picks the og:image and credits the outlet', async () => {
    const f = fakeFetch({
      'https://dawn.com/news/1': resp(page('https://dawn.com/img/flood.png'), 'text/html'),
      'https://dawn.com/': resp(page('https://dawn.com/img/home-share.png'), 'text/html'),
      'https://dawn.com/img/flood.png': resp(png(1200, 800), 'image/png'),
    })
    const r = await findSourcePhoto([item('https://dawn.com/news/1')], { fetchImpl: f })
    expect(r?.credit).toBe('Photo: Dawn')
    expect(r?.width).toBe(1200)
    expect(r?.imageUrl).toBe('https://dawn.com/img/flood.png')
  })

  it('rejects small images, logos and the home page default image, then falls back to null', async () => {
    const f = fakeFetch({
      'https://a.com/n': resp(page('https://a.com/small.png'), 'text/html'),
      'https://a.com/': resp(page('https://a.com/home.png'), 'text/html'),
      'https://a.com/small.png': resp(png(300, 200), 'image/png'),
      'https://b.com/n': resp(page('https://b.com/assets/logo.png'), 'text/html'),
      'https://b.com/assets/logo.png': resp(png(1200, 800), 'image/png'),
      'https://c.com/n': resp(page('https://c.com/home.png'), 'text/html'),
      'https://c.com/': resp(page('https://c.com/home.png'), 'text/html'),
      'https://c.com/home.png': resp(png(1200, 800), 'image/png'),
    })
    const r = await findSourcePhoto([item('https://a.com/n'), item('https://b.com/n'), item('https://c.com/n')], { fetchImpl: f })
    expect(r).toBeNull()
  })

  it('falls through to the next source and survives fetch errors', async () => {
    const f = fakeFetch({
      'https://bad.com/n': () => { throw new Error('boom') },
      'https://ok.com/n': resp(page('/p/photo.png'), 'text/html'),
      'https://ok.com/p/photo.png': resp(png(900, 600), 'image/png'),
    })
    const r = await findSourcePhoto([item('https://bad.com/n', 'Bad'), item('https://ok.com/n', 'Ok')], { fetchImpl: f })
    expect(r?.outlet).toBe('Ok')
  })

  it('prefers official sources', () => {
    const o = orderSourceItems([item('https://dawn.com/a', 'Dawn', 1), item('https://pid.gov.pk/b', 'PID', 3)])
    expect(o[0]!.source.name).toBe('PID')
  })

  it('reads sizes and flags generic names', () => {
    expect(imageSize(png(640, 480))).toEqual({ width: 640, height: 480 })
    expect(looksLikeGenericImage('https://x.com/static/default-share.jpg')).toBe(true)
    expect(looksLikeGenericImage('https://x.com/uploads/2026/12/flood-lahore.jpg')).toBe(false)
  })
})
