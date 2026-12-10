import { defineEventHandler, getRequestIP } from 'h3'
import { useEvent, useNitroApp } from 'nitropack/runtime'

export default defineEventHandler(() => {
  const event = useEvent()
  const nitroApp = useNitroApp()

  const data = {
    ip: getRequestIP(event, { xForwardedFor: true }) ?? 'unknown',
    source: 'server',
    timestamp: nitroApp.moment().valueOf(),
  }
  return { rt_code: 0, rt_msg: 'success', data }
})
