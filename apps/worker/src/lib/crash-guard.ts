/**
 * Node's built-in fetch can throw an AssertionError ("false == true" in Parser.finish) from a socket event when a server ends the
 * connection at a bad moment. No caller can catch it: it killed the worker 4 times between 02:32 and 03:02 PKT on 23 Dec 2026.
 * Only this one error is survivable: the socket is closed by Node and the fetch ends with its own error or timeout.
 * Everything else still stops the process, and Docker starts a clean one.
 */
export function isFetchParserAssertion(e: unknown): boolean {
  if (!(e instanceof Error) || (e as { code?: unknown }).code !== 'ERR_ASSERTION') return false
  return /at Parser\.\w+ \(node:internal\/deps\/undici\/undici/.test(e.stack ?? '')
}

/** More than this many in the window means something is really wrong: restart */
export const GUARD_MAX = 20
export const GUARD_WINDOW_MS = 10 * 60_000

/** Decides per uncaught error: true = log and go on, false = stop the process. */
export function crashGuard(now: () => number = Date.now): (e: unknown) => boolean {
  let seen: number[] = []
  return (e) => {
    if (!isFetchParserAssertion(e)) return false
    const t = now()
    seen = [...seen.filter((x) => t - x < GUARD_WINDOW_MS), t]
    return seen.length <= GUARD_MAX
  }
}
