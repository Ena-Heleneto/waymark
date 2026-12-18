import type { EventHandler, H3Event } from 'h3'
import { createApp, createError, setResponseStatus, toWebHandler } from 'h3'
import { describe, expect, it } from 'vitest'
import BusinessErrorDriver from '#server/utils/business-error-driver'
import { createBusinessEventHandler } from '#server/utils/define-business-event-handler'

/**
 * 回显触发参数，验证包装器按事件名称分发。
 */
class TestInputError extends BusinessErrorDriver<{ field: string }, { field: string }> {
  /**
   * 供路由触发及错误表索引的名称。
   */
  static readonly eventName = 'test.input-missing'

  /**
   * 两种有效声明共用的公开业务码。
   */
  static readonly rtCode = 61001

  /**
   * 用于区分第一条表项的公开消息。
   */
  static readonly rtMsg = '测试输入缺失'

  /**
   * 将本次请求的字段名交给包装器作为公开数据。
   */
  override handle() {
    return this.params
  }
}

/**
 * 以不同名称复用公开业务码，验证错误表按名称索引。
 */
class TestConfigError extends BusinessErrorDriver<undefined, null> {
  /**
   * 区分配置与输入错误的事件名称。
   */
  static readonly eventName = 'test.config-missing'

  /**
   * 复用输入错误的公开业务码。
   */
  static readonly rtCode = TestInputError.rtCode

  /**
   * 用于区分第二条表项的公开消息。
   */
  static readonly rtMsg = '测试配置缺失'

  /**
   * 为仅验证登记的声明提供空数据结果。
   */
  override handle(): null {
    return null
  }
}

/**
 * 在独立包装器中用同名声明验证错误表绑定及自定义状态。
 */
class ConflictingInputError extends BusinessErrorDriver<undefined, null> {
  /**
   * 复用输入错误的名称，验证同表重名和不同表分发。
   */
  static readonly eventName = TestInputError.eventName

  /**
   * 用于识别第二个包装器实际命中的公开业务码。
   */
  static readonly rtCode = 61002

  /**
   * 区分同名事件的另一条响应。
   */
  static readonly rtMsg = '测试标识冲突'

  /**
   * 设置当前请求的状态，采用默认数据。
   */
  override handle(event: H3Event) {
    setResponseStatus(event, 422)
  }
}

/**
 * 通过 H3 的请求和响应接口运行包装后的路由。
 */
function request(handler: EventHandler) {
  return toWebHandler(createApp().use(handler))(new Request('http://test.local/probe'))
}

describe('业务错误表', () => {
  it('不同名称的声明可以共用业务码并分别查表', () => {
    /**
     * 包含两种同业务码声明的错误表。
     */
    const registry = BusinessErrorDriver.createRegistry([TestInputError, TestConfigError])

    /**
     * 按输入错误名称取得的表项。
     */
    const inputEntry = registry.get(TestInputError.eventName)

    /**
     * 按配置错误名称取得的表项。
     */
    const configEntry = registry.get(TestConfigError.eventName)

    expect(registry.size).toBe(2)
    expect(inputEntry).toMatchObject({ rtCode: TestInputError.rtCode, rtMsg: TestInputError.rtMsg })
    expect(configEntry).toMatchObject({
      rtCode: TestInputError.rtCode,
      rtMsg: TestConfigError.rtMsg,
    })
    expect(Object.isFrozen(registry)).toBe(true)
    expect(Object.isFrozen(inputEntry)).toBe(true)
  })

  it('重复登记同一个类时在建表阶段指出冲突名称', () => {
    expect(() => {
      BusinessErrorDriver.createRegistry([TestInputError, TestInputError])
    }).toThrow(TestInputError.eventName)
  })

  it('不同类使用同一名称时在建表阶段指出冲突名称', () => {
    expect(() => {
      BusinessErrorDriver.createRegistry([TestInputError, ConflictingInputError])
    }).toThrow(TestInputError.eventName)
  })

  it.each([
    { field: 'eventName', value: ' ' },
    { field: 'rtCode', value: 0 },
    { field: 'rtCode', value: Number.NaN },
    { field: 'rtCode', value: Number.POSITIVE_INFINITY },
  ])('建表时拒绝非法声明字段 $field', ({ field, value }) => {
    /**
     * 分别改写一个字段，核对运行时建表的校验提示。
     */
    const declaration = Object.assign(class extends TestInputError {}, { [field]: value })

    expect(() => BusinessErrorDriver.createRegistry([declaration])).toThrow(field)
  })
})

describe('按名称触发业务错误', () => {
  it('按各自绑定的表处理同名事件并返回当前请求的响应', async () => {
    /**
     * 绑定回显参数的错误声明。
     */
    const withInputError = createBusinessEventHandler([TestInputError])

    /**
     * 绑定同名且会设置状态的错误声明。
     */
    const withConflictError = createBusinessEventHandler([ConflictingInputError])

    /**
     * 对两个包装器发送请求，分别观察当前状态与公开数据。
     */
    const [input, conflict] = await Promise.all([
      request(
        withInputError(async (event, { throwError }) => {
          setResponseStatus(event, 409)
          await Promise.resolve()
          throwError(TestInputError.eventName, { field: 'countryCode' })
        }),
      ),
      request(withConflictError((_event, { throwError }) => throwError(TestInputError.eventName))),
    ])

    expect(input.status).toBe(409)
    expect(await input.json()).toEqual({
      rt_code: TestInputError.rtCode,
      rt_msg: TestInputError.rtMsg,
      data: { field: 'countryCode' },
    })
    expect(conflict.status).toBe(422)
    expect(await conflict.json()).toEqual({
      rt_code: ConflictingInputError.rtCode,
      rt_msg: ConflictingInputError.rtMsg,
      data: null,
    })
  })

  it('普通同名异常和未登记名称交给错误边界', async () => {
    /**
     * 只识别登记的输入错误。
     */
    const wrap = createBusinessEventHandler([TestInputError])

    /**
     * 分别观察无业务标记和查表未命中的 HTTP 响应。
     */
    const [plain, unknown] = await Promise.all([
      request(
        wrap(() => {
          throw Object.assign(new Error(TestInputError.eventName), {
            eventName: TestInputError.eventName,
          })
        }),
      ),
      request(wrap((_event, { throwError }) => throwError('test.unknown'))),
    ])

    expect(plain.status).toBe(500)
    expect(unknown.status).toBe(500)
    expect(await plain.json()).toMatchObject({ statusMessage: 'Internal Server Error' })
    expect(await unknown.json()).toMatchObject({ statusMessage: 'Internal Server Error' })
  })

  it('原生 H3 HTTP 错误交给框架处理', async () => {
    /**
     * 验证包装器保留明确的原生 HTTP 状态。
     */
    const wrap = createBusinessEventHandler([TestInputError])

    /**
     * 主动抛出原生 H3 错误后收到的响应。
     */
    const response = await request(
      wrap(() => {
        throw createError({ statusCode: 418, statusMessage: 'Fixture status', data: 'fixture' })
      }),
    )

    expect(response.status).toBe(418)
    expect(await response.json()).toMatchObject({
      statusMessage: 'Fixture status',
      data: 'fixture',
    })
  })
})
