import type { CustomResponse } from '@ecommerce/bff-core'
import type { $Fetch, FetchOptions } from 'ofetch'
import { randomUUID } from 'node:crypto'
import {
  API_ENCRYPT_WHITELIST,
  handleRequestConfiguration,
  isCustomResponse,
  parseResponseToJson,
} from '@ecommerce/bff-core'
import { getHeader, getRequestIP } from 'h3'
import { useEvent, useRuntimeConfig } from 'nitropack/runtime'

/**
 * 站点服务端调用业务网关的统一入口。
 * 请求上下文按次读取，保留业务信封，传输异常也通过业务码表达。
 */
export async function serverRequest<T = unknown>(
  path: string,
  options: Pick<FetchOptions<'json'>, 'method' | 'query' | 'body'> = {}
): Promise<CustomResponse<T | null>> {
  const event = useEvent()
  const config = useRuntimeConfig(event)
  const siteConfig = useAppConfig()
  const baseURL = String(config.API_BASE_URL || '').trim()
  if (!/^https?:\/\//.test(baseURL)) return { rt_code: 503, rt_msg: '业务网关未配置', data: null }

  const headers = new Headers({
    'content-type': 'application/json',
    'accept-language': getHeader(event, 'accept-language') || 'en',
    region: siteConfig.identity.region,
    'x-correlation-id': getHeader(event, 'x-correlation-id') || randomUUID(),
  })
  const authorization = getHeader(event, 'authorization')
  if (authorization) headers.set('authorization', authorization)
  const ip = getRequestIP(event, { xForwardedFor: true })
  if (ip) headers.set('x-forwarded-for', ip)

  try {
    // 这里只访问外部网关，使用 ofetch 的方法类型，避免套用本站类型化路由限制。
    const fetchBackend = $fetch as $Fetch
    const response = await fetchBackend<unknown>(path, {
      ...options,
      baseURL,
      headers,
      timeout: 30_000,
      retry: 0,
      isNeedToken: false,
      isEncrypt: true,
      onRequest(context) {
        handleRequestConfiguration(
          context,
          undefined,
          {
            pr: config.public.ENCRYPTION_PR_KEY,
            pu: config.public.ENCRYPTION_PU_KEY,
            apiWhiteList: API_ENCRYPT_WHITELIST,
          },
          config.public.ENABLE_ENCRYPTION !== false
        )
      },
    })
    const result = parseResponseToJson<unknown>(response)
    if (isCustomResponse(result)) return result as CustomResponse<T | null>
    return { rt_code: 502, rt_msg: '业务接口响应格式异常', data: null }
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'data' in error &&
      isCustomResponse(error.data) &&
      error.data.rt_code !== 0
    )
      return error.data as CustomResponse<T | null>
    return { rt_code: 502, rt_msg: '业务服务暂不可用', data: null }
  }
}
