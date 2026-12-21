import { isNotAResult } from './watch-parse'

/** The "New on the official site" list of the result pages. Pure, so it is unit tested. */
export interface SignalRow {
  board_slug: string
  url: string
  text: string
  first_seen: string | Date
}
export interface NewOfficialLink {
  href: string
  label: string
  /** ISO time the results watch first saw it */
  foundAt: string
}

const MAX_PER_BOARD = 6

/** "SCIENCE GROUP" + SSISCI26.pdf -> "SCIENCE GROUP (SSISCI26.pdf)": on some boards only the file name says what it is */
function label(text: string, url: string): string {
  const last = url.split(/[?#]/)[0]!.split('/').pop() ?? ''
  let name = last
  try {
    name = decodeURIComponent(last)
  } catch {
    // keep the raw name
  }
  const clean = text.replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/^(view|download|new)\s+/i, '')
    .replace(/\s*\((image|pdf)\b.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
  return /\.(pdf|jpe?g|png)$/i.test(name) && clean.length < 30 && !/whatsapp/i.test(name) ? `${clean} (${name})` : clean
}

/** Newest first per board; one line per address; menu links ("Results") and scholarship or result card notices are left out. */
export function pickNewLinks(rows: SignalRow[]): Record<string, NewOfficialLink[]> {
  const out: Record<string, NewOfficialLink[]> = {}
  for (const r of rows) {
    const isFile = /\.(pdf|jpe?g|png)$/i.test(r.url.split(/[?#]/)[0]!)
    if (isNotAResult(r.text) || (!isFile && r.text.trim().length < 12)) continue
    const list = (out[r.board_slug] ??= [])
    if (list.length >= MAX_PER_BOARD || list.some((l) => l.href === r.url)) continue
    list.push({ href: r.url, label: label(r.text, r.url), foundAt: new Date(r.first_seen).toISOString() })
  }
  return out
}

/** "9 December 2026, 6:10 pm" in Pakistan time */
export const foundAtLabel = (iso: string): string => {
  const d = new Date(iso)
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'long', year: 'numeric' }).format(d)
  const time = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' }).format(d).toLowerCase()
  return `${day}, ${time}`
}
