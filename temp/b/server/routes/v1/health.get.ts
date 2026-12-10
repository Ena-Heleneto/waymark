import { defineEventHandler } from 'h3'

export default defineEventHandler(() => {
  const _InitializationService = new InitializationService()
  const data = _InitializationService.health()
  return { rt_code: 0, rt_msg: 'success', data }
})
