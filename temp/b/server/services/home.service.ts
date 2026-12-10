import type { HomeContactPersonRaw, HomeInitData, NavCategory } from '@ecommerce/shared-types'
import { getQuery, readBody } from 'h3'
import { useEvent } from 'nitropack/runtime'
import { RequestUtil } from '#server/utils/request.temporary'

/**
 * 欧洲首页业务服务，四项数据经本站临时请求入口取得现有网关结果。
 */
export class HomeService {
  /**
   * 工具实例不保存用户请求状态，可由当前 service 重复使用。
   */
  private readonly requestUtil = new RequestUtil()

  /**
   * 获取首页内容，保留网关的完整业务响应。
   */
  initialization() {
    const event = useEvent()
    return this.requestUtil.request<HomeInitData>(
      '/overseasBase/overseas/base/v1/0/initialization',
      {
        method: 'GET',
        query: getQuery(event),
      }
    )
  }

  /**
   * 获取分类导航。
   */
  navigation() {
    return this.post<NavCategory[]>(
      '/overseasProduct/product/center/v3/0/classification/navigation'
    )
  }

  /**
   * 获取专属联系人。
   */
  contactPerson() {
    const event = useEvent()
    return this.requestUtil.request<HomeContactPersonRaw>(
      '/overseasBase/overseas/base/v1/0/contact/person',
      {
        method: 'GET',
        query: getQuery(event),
      }
    )
  }

  /**
   * 获取推荐搜索热词。
   */
  hotWords() {
    return this.post('/overseasSearch/overseas/search/front/v1/0/recommend/search')
  }

  /**
   * 仅接收 JSON 对象，请求体解析失败通过业务码返回。
   */
  private async post<T = unknown>(path: string) {
    const event = useEvent()
    let body: unknown
    try {
      body = await readBody<unknown>(event)
    } catch {
      return { rt_code: 400, rt_msg: '请求体必须是 JSON 对象', data: null }
    }
    if (body === undefined) body = {}
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return { rt_code: 400, rt_msg: '请求体必须是 JSON 对象', data: null }
    return this.requestUtil.request<T>(path, {
      method: 'POST',
      body: body as Record<string, unknown>,
    })
  }
}
