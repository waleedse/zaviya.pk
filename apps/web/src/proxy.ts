import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { goneCache, goneResponse } from './lib/gone'

const LOCALE_PREFIX = '/ur'

/** /<locale>/<category|latest>?page=n and /<locale>/tag/<slug>?page=n → …/page/n, so these pages can be cached (no searchParams). */
export function paginate(url: URL): void {
  const n = parseInt(url.searchParams.get('page') ?? '', 10)
  if (!(n > 1)) return
  if (/^\/(en|ur)\/([a-z0-9-]+|tag\/[^/]+)$/.test(url.pathname)) {
    url.pathname = `${url.pathname}/page/${n}`
    url.searchParams.delete('page')
  }
}

/** The old per-pair compare pages (~27K URLs in Google's queue) are gone for good: 410 so Google drops them (robots.txt must not block them). */
export const isGoneCompare = (pathname: string) => /^(\/ur)?\/compare-products(\/|$)/.test(pathname)

const GONE_HTML = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>410 Gone | Zaviya</title></head><body><h1>This page is gone</h1><p>Product comparisons moved. <a href="/products">Search products and compare prices</a>.</p></body></html>'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (isGoneCompare(pathname)) {
    return new NextResponse(GONE_HTML, { status: 410, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600' } })
  }

  // SEO reset 2: a story marked seo.gone answers 410 (en and /ur/); see src/lib/gone.ts
  const goneLocale = await goneCache.isGone(pathname)
  if (goneLocale) {
    const r = goneResponse(goneLocale)
    return new NextResponse(r.body, { status: r.status, headers: r.headers })
  }

  if (pathname.startsWith('/ur')) {
    const url = request.nextUrl.clone()
    paginate(url)
    return url.pathname === pathname ? NextResponse.next() : NextResponse.rewrite(url)
  }

  const url = request.nextUrl.clone()
  url.pathname = `/en${pathname === '/' ? '' : pathname}`
  paginate(url)
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: [
    '/((?!api|admin|embed|_next|sitemap\\.xml|robots\\.txt|rss\\.xml|ur/rss\\.xml|favicon|.*\\..*).*)',
  ],
}
