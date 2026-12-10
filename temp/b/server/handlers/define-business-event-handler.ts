import type { EventHandlerRequest, H3Event } from 'h3'
import { defineEventHandler, setResponseStatus } from 'h3'
import { useNitroApp } from 'nitropack/runtime'
import { consola } from '#imports'
import BusinessErrorDriver from '#server/utils/business-error-driver'

/**
 * 为业务路由提供命名抛错、错误分发和统一兜底。
 * @template Request 路由的请求类型。
 * @template Result 业务回调的返回类型。
 * @param handler 接收当前请求与抛错入口的业务回调。
 * @returns 可直接作为 Nitro 路由导出的处理器。
 */
export default function defineBusinessEventHandler<Request extends EventHandlerRequest, Result>(
  handler: (
    event: H3Event<Request>,
    context: { readonly throwError: typeof BusinessErrorDriver.trigger }
  ) => Result
) {
  return defineEventHandler(async (event: H3Event<Request>) => {
    try {
      return await handler(event, { throwError: BusinessErrorDriver.trigger })
    } catch (error) {
      /**
       * 驱动为当前异常保存的事件名及本次触发信息。
       */
      const trigger = BusinessErrorDriver.readTrigger(error)
      /**
       * 查表、构造或执行声明时发生的失败。
       */
      let handlingError: unknown

      if (trigger) {
        try {
          /**
           * 当前 Nitro 应用中按名称命中的登记表项。
           */
          const entry = useNitroApp().businessErrorTable?.get(trigger.eventName)
          if (entry) {
            /**
             * 以当前请求的参数和原因创建的错误事件。
             */
            const instance = BusinessErrorDriver.createInstance(entry, trigger)
            /**
             * 由声明为当前请求选择的公开数据。
             */
            const data = await instance.handle(event)
            return { rt_code: entry.rtCode, rt_msg: entry.rtMsg, data: data ?? null }
          }
        } catch (failure) {
          handlingError = failure
        }
      }

      consola.error('请求处理失败', { error, cause: trigger?.cause, handlingError })
      setResponseStatus(event, 200, 'OK')
      return { rt_code: 60000, rt_msg: '请求处理失败', data: null }
    }
  })
}
