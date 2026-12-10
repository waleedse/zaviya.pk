'use client'

import { usePathname } from 'next/navigation'

/** The home page of either edition: "/", "/en", "/ur" (with or without a trailing slash). */
const HOME = /^\/?(en|ur)?\/?$/

/**
 * Answer-first layout (10 Dec 2026): Google weighs filler and moving elements that come before the content (Mueller, 17 Jul).
 * The home page keeps its news chrome at the top; every other page (tools, results, articles) shows it after the main content.
 * The pathname is known on the server, so the server HTML already has the right order and nothing shifts after load.
 */
export function OnHome({ children }: { children: React.ReactNode }) {
  return HOME.test(usePathname() ?? '/') ? <>{children}</> : null
}

export function OffHome({ children }: { children: React.ReactNode }) {
  return HOME.test(usePathname() ?? '/') ? null : <>{children}</>
}
