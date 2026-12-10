import { defineEventHandler } from 'h3'

export default defineEventHandler(async () => {
  const _LogService = new LogService()
  const { status, body } = await _LogService.collect()
  return {
    rt_code: status === 200 ? 0 : status,
    rt_msg: body.reason || 'success',
    data: status === 200 ? body : null,
  }
})
