import moment from 'moment-timezone'
import { defineNitroPlugin } from 'nitropack/runtime'

const SERVER_TIMEZONE = 'Asia/Shanghai'

export default defineNitroPlugin((nitroApp) => {
  moment.tz.setDefault(SERVER_TIMEZONE)
  nitroApp.moment = moment
})
