import BusinessErrorDriver from '#server/utils/business-error-driver'

/**
 * 声明地址模板接口接入时使用的配置不可用响应。
 */
export class AddressTemplateUnavailableError extends BusinessErrorDriver {
  /**
   * 供路由和 Service 触发的地址模板错误事件名称。
   */
  static readonly eventName = 'address-template-unavailable'

  /**
   * 地址模板接口沿用的公开业务码。
   */
  static readonly rtCode = 70001

  /**
   * 地址模板不可用时的公开提示。
   */
  static readonly rtMsg = '地址模板配置不可用'

  /**
   * 提供模板错误信封中的缺省数据。
   */
  override handle(): null {
    return null
  }
}
