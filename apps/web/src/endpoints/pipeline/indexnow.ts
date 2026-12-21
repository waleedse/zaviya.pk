import type { Endpoint } from 'payload'
import { z } from 'zod'
import { MAX_URLS_PER_PING, submitIndexNow } from '../../lib/indexnow'
import { json, parseJson, requireBotOrAdmin } from './helpers'

const Body = z.object({ urls: z.array(z.string().url()).min(1).max(MAX_URLS_PER_PING) })

/**
 * Announces changed pages to the IndexNow engines (Bing feeds ChatGPT search). The worker calls it with the sitemap
 * pages whose lastmod changed, so results, vacation, rate and fee pages are announced too, not only articles.
 */
export const indexNowEndpoints: Endpoint[] = [
  {
    path: '/pipeline/indexnow',
    method: 'post',
    handler: async (req) => {
      const denied = requireBotOrAdmin(req)
      if (denied) return denied
      const parsed = await parseJson(req, Body)
      if ('error' in parsed) return parsed.error
      const result = await submitIndexNow(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000', parsed.data.urls)
      return json(result, result.ok ? 200 : 502)
    },
  },
]
