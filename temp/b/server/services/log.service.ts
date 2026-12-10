import process from 'node:process'
import { createLogHandler, reportServerLog } from '@ecommerce/bff-core'
import { readBody } from 'h3'
import { useEvent, useRuntimeConfig } from 'nitropack/runtime'

export class LogService {
  collect() {
    const event = useEvent()
    const processLogEntry = createLogHandler({
      enabled: () => useRuntimeConfig().public.ENABLE_FRONTEND_LOG === true,
      serverRateLimit: () => Number(useRuntimeConfig().FRONTEND_LOG_SERVER_RATE_LIMIT) || 20,
    })
    return processLogEntry({
      body: async () => await readBody(event),
      ip: getRequestIP(event, { xForwardedFor: true }) ?? 'unknown',
    })
  }

  demo() {
    if (process.env.NUXT_ENV_MODE === 'prod')
      return { status: 404, body: { ok: false, reason: 'demo not available' } }

    reportServerLog({
      message: 'Server-side proactive log from /v1/log-demo',
      level: 'info',
      extra: { action: 'server-proactive-report', module: 'frontend-log-demo' },
    })
    return { status: 200, body: { ok: true, source: 'server' } }
  }
}
