import type { Method } from '@yhdfe-plugins/yhd-data-encrypt'
import type { $Fetch, CustomResponse, FetchContext, FetchOptions } from 'ofetch'
import { randomUUID } from 'node:crypto'
import { ReqBodyEncrypt } from '@yhdfe-plugins/yhd-data-encrypt'
import { getHeader, getRequestIP } from 'h3'
import { useEvent, useRuntimeConfig } from 'nitropack/runtime'
import { useAppConfig } from '#imports'

/**
 * 当前首页调用业务网关的本地临时入口，归欧洲/越南业务 spec 维护。
 * 最终工具独立演进；正式接入验收且运行、测试均无消费者后才清理。
 * 请求上下文按次读取，保留业务信封，传输异常也通过业务码表达。
 */
export class RequestUtil {
  /**
   * 向既有网关发送一次请求，保留完整业务响应。
   * 每次调用独立读取上下文，不在实例字段保存用户或请求状态。
   */
  async request<T = unknown>(
    path: string,
    options: Pick<FetchOptions<'json'>, 'method' | 'query' | 'body'> = {}
  ): Promise<CustomResponse<T | null>> {
    const event = useEvent()
    const config = useRuntimeConfig(event)
    const siteConfig = useAppConfig()
    const baseURL = String(config.API_BASE_URL || '').trim()
    if (!/^https?:\/\//.test(baseURL)) return { rt_code: 503, rt_msg: '业务网关未配置', data: null }

    /**
     * 当前请求转发到首页业务网关的请求头。
     */
    const headers = new Headers({
      'content-type': 'application/json',
      'accept-language': getHeader(event, 'accept-language') || 'en',
      region: siteConfig.identity.region,
      'x-correlation-id': getHeader(event, 'x-correlation-id') || randomUUID(),
    })
    /**
     * 当前站点请求携带的浏览币种，缺少有效值时使用 EUR。
     */
    const currency = getHeader(event, 'currency')
    headers.set('currency', currency === 'GBP' || currency === 'USD' ? currency : 'EUR')
    const authorization = getHeader(event, 'authorization')
    if (authorization) headers.set('authorization', authorization)
    const ip = getRequestIP(event, { xForwardedFor: true })
    if (ip) headers.set('x-forwarded-for', ip)

    try {
      // 外部网关路径不受本站类型化路由限制。
      const fetchBackend = $fetch as $Fetch
      const response = await fetchBackend<unknown>(path, {
        ...options,
        baseURL,
        headers,
        timeout: 30_000,
        retry: 0,
        isNeedToken: false,
        isEncrypt: true,
        onRequest: (context) =>
          this.encryptRequest(
            context,
            {
              pr: config.public.ENCRYPTION_PR_KEY,
              pu: config.public.ENCRYPTION_PU_KEY,
              apiWhiteList: [],
            },
            config.public.ENABLE_ENCRYPTION !== false
          ),
      })
      const result = this.parseResponse(response)
      if (this.isResponse(result)) return result as CustomResponse<T | null>
      return { rt_code: 502, rt_msg: '业务接口响应格式异常', data: null }
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'data' in error &&
        this.isResponse(error.data) &&
        error.data.rt_code !== 0
      ) {
        return error.data as CustomResponse<T | null>
      }
      return { rt_code: 502, rt_msg: '业务服务暂不可用', data: null }
    }
  }

  /**
   * 按既有插件协议整理本次请求，不改变插件内部捕获异常的行为。
   * 加密器与输入只属于本次调用，所有配套签名头一并保留。
   */
  private encryptRequest(
    context: FetchContext,
    config: ConstructorParameters<typeof ReqBodyEncrypt>[0],
    enabled: boolean
  ) {
    const options = context.options
    if (!enabled || this.isUnsupportedBody(options.body)) return

    const encrypted = new ReqBodyEncrypt(config).paramEncrypt({
      url: context.request as string,
      method: (options.method || 'GET').toUpperCase() as Method,
      params: options.params,
      data: options.body,
      headers: Object.fromEntries(options.headers.entries()),
    })
    options.body = encrypted.data
    for (const [name, value] of Object.entries(encrypted.headers))
      options.headers.set(name, String(value))
  }

  /**
   * 保留原封装对文件、二进制和流的加密跳过范围。
   */
  private isUnsupportedBody(body: unknown): boolean {
    return (
      (typeof FormData !== 'undefined' && body instanceof FormData) ||
      (typeof Blob !== 'undefined' && body instanceof Blob) ||
      (typeof ArrayBuffer !== 'undefined' &&
        (body instanceof ArrayBuffer || ArrayBuffer.isView(body))) ||
      (typeof ReadableStream !== 'undefined' && body instanceof ReadableStream)
    )
  }

  /**
   * 将原有 JSON 文本、二进制 JSON 和对象归一为待判断的业务结果。
   */
  private parseResponse(value: unknown): unknown {
    if (typeof value === 'string') return JSON.parse(value)
    if (value instanceof ArrayBuffer)
      return JSON.parse(new TextDecoder('utf-8').decode(new Uint8Array(value)))
    return value
  }

  /**
   * 沿用原字段存在性判断，避免在改写中收紧业务响应契约。
   */
  private isResponse(value: unknown): value is CustomResponse {
    return Boolean(value && typeof value === 'object' && 'rt_code' in value && 'rt_msg' in value)
  }
}
