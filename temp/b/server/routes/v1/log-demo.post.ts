import { defineEventHandler } from 'h3'

export default defineEventHandler(() => {
  const _LogService = new LogService()
  const { status, body } = _LogService.demo()
  return {
    rt_code: status === 200 ? 0 : status,
    rt_msg: body.reason || 'success',
    data: status === 200 ? body : null,
  }
})
