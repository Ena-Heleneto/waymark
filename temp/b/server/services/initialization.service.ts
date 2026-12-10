import process from 'node:process'
import { useNitroApp } from 'nitropack/runtime'

export class InitializationService {
  health() {
    const nitroApp = useNitroApp()

    return {
      status: 'ok',
      site: 'europe',
      uptime: process.uptime(),
      timestamp: nitroApp.moment().valueOf(),
    }
  }
}
