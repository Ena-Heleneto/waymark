import type { H3Event } from 'h3'

/**
 * 为具体业务错误声明保存触发参数，并按事件名称生成供包装器使用的错误表。
 */
export default abstract class BusinessErrorDriver<
  Params = undefined,
  PublicData = null,
> extends Error {
  /**
   * 本次触发提供给具体声明的参数。
   */
  protected readonly params: Params

  /**
   * 由驱动在匹配到声明后创建本次处理实例，并保留原生错误原因。
   */
  constructor(params: Params, options?: ErrorOptions) {
    super(new.target.name, options)
    this.params = params
  }

  /**
   * 根据当前请求和触发参数生成公开数据，声明可按需设置响应状态。
   */
  abstract handle(event: H3Event): PublicData | void | Promise<PublicData | void>

  /**
   * 从声明清单生成只读表，同时提供与该表绑定的抛错和匹配入口。
   * @throws 声明名称重复，或公开元数据不符合约定时抛出配置错误。
   */
  static createRegistry(
    declarations: readonly {
      new (params: never, options?: ErrorOptions): BusinessErrorDriver<unknown, unknown>
      readonly eventName: string
      readonly rtCode: number
      readonly rtMsg: string
    }[],
  ) {
    /**
     * 以事件名称索引具体声明及其建表时的公开元数据。
     */
    const entries = new Map<
      string,
      Readonly<{ declaration: (typeof declarations)[number], rtCode: number, rtMsg: string }>
    >()

    /**
     * 逐个校验声明，再将它登记到当前表。
     */
    for (const declaration of declarations) {
      /**
       * 由具体声明提供的唯一名称及公开响应字段。
       */
      const { eventName, rtCode, rtMsg } = declaration
      if (typeof eventName !== 'string' || eventName.trim().length === 0) {
        throw new TypeError('错误事件的 eventName 必须是非空字符串')
      }
      if (entries.has(eventName)) {
        throw new Error(`重复登记错误事件「${eventName}」`)
      }
      if (!Number.isFinite(rtCode) || rtCode === 0) {
        throw new TypeError(`错误事件「${eventName}」的 rtCode 必须是有限的非零数字`)
      }
      if (typeof rtMsg !== 'string') {
        throw new TypeError(`错误事件「${eventName}」的 rtMsg 必须是字符串`)
      }
      entries.set(eventName, Object.freeze({ declaration, rtCode, rtMsg }))
    }

    /**
     * 将当前表发出的错误与本次触发关联，触发参数仅供驱动读取。
     */
    const triggers = new WeakMap<Error, { eventName: string, params: unknown }>()

    /**
     * 按名称抛出由当前错误表识别的业务错误。
     */
    function throwError(eventName: string, params?: unknown, options?: ErrorOptions): never {
      /**
       * 用于中断路由执行并在捕获时查找触发记录的错误。
       */
      const signal = new Error(eventName, options)
      triggers.set(signal, { eventName, params })
      throw signal
    }

    /**
     * 按当前表的触发记录查找已登记的事件，并创建处理本次请求的实例。
     */
    function match(error: unknown) {
      if (!(error instanceof Error))
        return

      /**
       * 只由当前表的抛错入口登记的名称和参数。
       */
      const trigger = triggers.get(error)
      if (!trigger)
        return

      /**
       * 本次触发名称在当前错误表中的声明。
       */
      const entry = entries.get(trigger.eventName)
      if (!entry)
        return

      /**
       * 使用表中快照的公开字段和具体声明构造本次处理结果。
       */
      const { declaration: EventDeclaration, rtCode, rtMsg } = entry
      return {
        rtCode,
        rtMsg,
        instance: new EventDeclaration(trigger.params as never, error),
      }
    }

    return Object.freeze({ size: entries.size, get: entries.get.bind(entries), throwError, match })
  }
}
