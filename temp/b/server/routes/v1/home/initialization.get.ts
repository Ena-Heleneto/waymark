import { defineEventHandler } from 'h3'

/** 首页业务入口，处理结果由业务信封表达。 */
export default defineEventHandler(() => {
  const _HomeService = new HomeService()
  return _HomeService.initialization()
})
