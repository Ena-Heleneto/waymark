import type { EventHandlerRequest, H3Event } from 'h3'
import { createError, defineEventHandler, isError } from 'h3'
import BusinessErrorDriver from './business-error-driver'

/**
 * 为一组错误事件创建路由包装器，并将命名抛错入口与其错误表绑定。
 */
export function createBusinessEventHandler(
  declarations: Parameters<typeof BusinessErrorDriver.createRegistry>[0],
) {
  /**
   * 当前包装器的只读声明表及关联的抛错入口。
   */
  const registry = BusinessErrorDriver.createRegistry(declarations)

  /**
   * 给路由提供按名称抛错的入口，并将捕获到的业务错误交给相应声明。
   */
  return function defineBusinessEventHandler<Request extends EventHandlerRequest, Result>(
    handler: (
      event: H3Event<Request>,
      context: { throwError: typeof registry.throwError },
    ) => Result,
  ) {
    return defineEventHandler(async (event: H3Event<Request>) => {
      try {
        return await handler(event, { throwError: registry.throwError })
      }
      catch (error) {
        if (isError(error))
          throw error

        try {
          /**
           * 当前表命中的声明及本次处理实例。
           */
          const match = registry.match(error)
          if (!match)
            throw error

          /**
           * 事件明确返回的公开数据，空返回值在信封中写作 null。
           */
          const data = await match.instance.handle(event)
          return { rt_code: match.rtCode, rt_msg: match.rtMsg, data: data ?? null }
        }
        catch (cause) {
          /**
           * 交给 H3 边界的通用故障，原值保存在 cause 供服务端诊断。
           */
          const failure = createError({ statusCode: 500, statusMessage: 'Internal Server Error' })
          failure.cause = cause
          throw failure
        }
      }
    })
  }
}
