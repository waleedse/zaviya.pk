import { loadConfig, integrationStatus } from './config.js'
import { logger } from './logger.js'
import { BridgeServer } from './bridge/server.js'
import { createTelegramBot } from './telegram/bot.js'
import {
  createWorkerRuntime,
  scheduleIngestSources,
  shutdownRuntime,
  pauseAll,
  resumeAll,
  getQueueStats,
  type WorkerRuntime,
} from './queues.js'
import { crashGuard } from './lib/crash-guard.js'
import { startHeartbeat } from './heartbeat.js'
import { runEmbedBackfill } from './pipeline/embed-backfill.js'
import { startMailCommands } from './mail/scheduler.js'
import { createHealService } from './heal/service.js'
import { smtpMailer } from './mail/transport.js'
import { redisKv } from './mail/kv.js'
import { WALEED } from './mail/auth.js'
import { PayloadClient } from './payload-client.js'
import { loadYoutubeConfig } from './youtube/config.js'
import { createDebugHandler } from './youtube/debug.js'
import { YtStore, type YtRedis } from './youtube/queue.js'
import { startUploader } from './youtube/uploader.js'

const survivable = crashGuard()
process.on('uncaughtException', (err) => {
  if (survivable(err)) {
    logger.warn({ err }, 'fetch parser error from a closed connection: ignored')
    return
  }
  logger.error({ err }, 'uncaught error: the worker stops and is started again')
  process.exit(1)
})

async function main() {
  const env = loadConfig()
  const integrations = integrationStatus(env)
  logger.info({ integrations }, 'Zaviya worker starting')

  const bridge = new BridgeServer(env.BRIDGE_PORT, env.BRIDGE_TOKEN, env.BRIDGE_HOST)
  bridge.start()

  let runtime: WorkerRuntime | null = null

  const telegram = createTelegramBot(env, {
    payload: new (await import('./payload-client.js')).PayloadClient(env.PAYLOAD_URL, env.PAYLOAD_API_KEY),
    writeQueue: {
      add: async (...args: unknown[]) => {
        if (!runtime) return
        await runtime.queues.write.add(
          args[0] as string,
          args[1] as object,
          args[2] as Parameters<WorkerRuntime['queues']['write']['add']>[2],
        )
      },
    } as unknown as WorkerRuntime['queues']['write'],
    pauseAll: async () => {
      if (runtime) await pauseAll(runtime)
    },
    resumeAll: async () => {
      if (runtime) await resumeAll(runtime)
    },
    getStats: async () => (runtime ? getQueueStats(runtime) : 'starting…'),
    skipVideo: async (key) => {
      if (runtime) await runtime.redis.set(`video:skip:${key}`, '1', 'EX', 6 * 3600)
    },
  })

  runtime = await createWorkerRuntime(env, bridge, telegram)
  await scheduleIngestSources(runtime)
  // Re-embed recent items after an embedding model switch (background; the live embed jobs already use the new model)
  void runEmbedBackfill({ router: runtime.router, payload: runtime.payload, hours: env.EMBED_BACKFILL_HOURS })
  // The extension's "eyes": a stuck page is looked at by Gemini (vision), only allow-listed actions come back,
  // and Waleed gets an email (screenshot attached) only when a person is really needed.
  bridge.setHealHandler(
    createHealService({
      router: runtime.router,
      mailer: env.OPS_MAIL_USER && env.OPS_MAIL_PASSWORD ? smtpMailer({ host: env.MAIL_HOST, user: env.OPS_MAIL_USER, password: env.OPS_MAIL_PASSWORD }) : null,
      kv: redisKv(runtime.redis),
      to: WALEED,
      log: (obj, msg) => logger.info(obj, msg),
    }),
  )
  const heartbeatTimer = startHeartbeat(runtime)
  // YouTube: videos queued by the video service go up through the Chrome extension (YOUTUBE_SHORTS=0 switches it off)
  const ytCfg = loadYoutubeConfig()
  bridge.setDebugHandler(createDebugHandler({ dir: ytCfg.debugDir, telegramToken: env.TELEGRAM_BOT_TOKEN, chatId: env.TELEGRAM_ADMIN_CHAT_ID }))
  const ytPayload = new PayloadClient(env.PAYLOAD_URL, env.PAYLOAD_API_KEY)
  const stopYoutube = env.BRIDGE_TOKEN
    ? startUploader({
        cfg: ytCfg,
        store: new YtStore(runtime.redis as unknown as YtRedis),
        bridge,
        redis: runtime.redis as unknown as { set(key: string, value: string, mode: 'EX', seconds: number): Promise<unknown> },
        payload: ytPayload,
        anchorArticleId: async () => {
          const r = await ytPayload.request<{ docs: { id: number | string }[] }>('GET', '/api/articles?limit=1&sort=-publishedAt&depth=0')
          return String(r.docs[0]?.id ?? 1)
        },
        notify: (text) => telegram.notify(text),
        now: () => Date.now(),
      })
    : () => undefined
  // Off unless MAIL_COMMANDS_ENABLED=true (and the ops@ login is set)
  const stopMailCommands = await startMailCommands(runtime).catch((e) => {
    logger.warn({ err: e }, 'mail commands failed to start')
    return null
  })

  if (telegram.bot) {
    telegram.bot.start({ onStart: () => logger.info('Telegram bot started') }).catch((e) => {
      logger.warn({ err: e }, 'Telegram bot failed to start')
    })
  }

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'shutting down')
    clearInterval(heartbeatTimer)
    stopYoutube()
    telegram.bot?.stop()
    await stopMailCommands?.()
    bridge.stop()
    if (runtime) await shutdownRuntime(runtime)
    process.exit(0)
  }

  process.on('SIGINT', () => void shutdown('SIGINT'))
  process.on('SIGTERM', () => void shutdown('SIGTERM'))
}

main().catch((e) => {
  logger.error({ err: e }, 'worker fatal')
  process.exit(1)
})
