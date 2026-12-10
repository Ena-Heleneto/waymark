import type { H3Event } from 'h3'
import BusinessErrorDriver from '#server/utils/business-error-driver'

/**
 * 声明请求参数校验失败时的业务错误。
 */
export class InvalidParamsError extends BusinessErrorDriver {
  /**
   * 供 Nitro 插件登记及包装器分发的参数错误事件名称。
   */
  static readonly eventName = 'invalid-params'

  /**
   * 参数校验失败的公开业务码。
   */
  static readonly rtCode = 60001

  /**
   * 参数校验失败的公开提示。
   */
  static readonly rtMsg = '参数错误'

  /**
   * 用缺省参数和实际原因调用基类构造函数。
   * @param _params 参数错误事件的空触发参数。
   * @param cause 参数校验的原始错误原因。
   */
  constructor(_params: undefined, cause?: unknown) {
    super(undefined, cause)
  }

  /**
   * 为参数错误提供默认的空公开数据。
   * @param _event 当前 H3 请求事件。
   * @returns 参数错误的默认公开数据。
   */
  override handle(_event: H3Event): null {
    return null
  }
}
