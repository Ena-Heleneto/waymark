import type { H3Event } from 'h3'

/**
 * 业务错误事件的基类。派生类定义如何处理当前请求的业务错误。
 * @template Params 触发事件时携带的参数类型。
 * @template PublicData 处理后可公开的数据类型。
 */
export default abstract class BusinessErrorDriver<Params = undefined, PublicData = null> {
  /**
   * 按触发异常的对象身份保留本次抛错信息。
   */
  static readonly #triggers = new WeakMap<
    object,
    Readonly<{ eventName: string; params: unknown; cause: unknown }>
  >()

  /**
   * 保存当前请求在抛错时提供的参数和原始原因。
   * @param params 触发事件时携带的参数，供派生类处理时读取。
   * @param cause 原始异常或拒绝值。
   */
  constructor(
    protected readonly params: Params,
    protected readonly cause?: unknown
  ) {}

  /**
   * 在当前请求中执行派生类定义的处理逻辑。
   * @param event 当前 H3 请求事件。
   * @returns 本次处理可公开的数据，允许同步返回或异步产生。
   */
  abstract handle(event: H3Event): PublicData | void | Promise<PublicData | void>

  /**
   * 按事件名称抛出包装器可识别的异常。
   * @param eventName 供包装器查表的错误事件名称。
   * @param params 本次派生声明处理需要的参数。
   * @param options 可携带原始原因的标准异常选项。
   * @throws 包装器可以按对象身份识别的标准异常。
   */
  static trigger(eventName: string, params?: unknown, options?: ErrorOptions): never {
    /**
     * 在调用链传递并用于识别本次触发的异常。
     */
    const error = new Error(eventName, options)
    BusinessErrorDriver.#triggers.set(
      error,
      Object.freeze({ eventName, params, cause: error.cause })
    )
    throw error
  }

  /**
   * 读取驱动对捕获异常保存的触发记录。
   * @param error 包装器捕获到的值。
   * @returns 相同对象的触发记录，查不到时返回 undefined。
   */
  static readTrigger(error: unknown) {
    return typeof error === 'object' && error !== null
      ? BusinessErrorDriver.#triggers.get(error)
      : undefined
  }

  /**
   * 使用本次触发信息构造已命中的声明实例。
   * @param entry 错误表中命中的条目。
   * @param entry.declaration 用于构造处理实例的具体类。
   * @param trigger 交给声明构造函数的本次参数和原因。
   * @param trigger.params 当前抛错提供的参数。
   * @param trigger.cause 当前抛错的原始原因。
   * @returns 用来处理当前请求错误的声明实例。
   */
  static createInstance(
    entry: {
      readonly declaration: new (
        params: never,
        cause?: unknown
      ) => BusinessErrorDriver<unknown, unknown>
    },
    trigger: { readonly params: unknown; readonly cause: unknown }
  ) {
    return Reflect.construct(entry.declaration, [trigger.params, trigger.cause]) as InstanceType<
      typeof entry.declaration
    >
  }
}
