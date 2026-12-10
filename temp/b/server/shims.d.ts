import type moment from 'moment-timezone'
import type BusinessErrorDriver from './utils/business-error-driver'

/**
 * NitroApp 提供的按事件名称查询的只读错误表。
 * @template Entry 匹配到的错误表项类型。
 */
interface BusinessErrorTable<Entry> {
  readonly size: number
  readonly get: (name: string) => Entry | undefined
}

/**
 * 欧洲站 Nitro 插件提供的应用级扩展。
 * @property businessErrorTable 启动时挂载的只读错误表，包含构造类及公开响应字段。
 */
interface NitroAppExtensions {
  moment: typeof moment
  businessErrorTable?: BusinessErrorTable<{
    readonly declaration: {
      new (params: never, cause?: unknown): BusinessErrorDriver<unknown, unknown>
      readonly eventName: string
      readonly rtCode: number
      readonly rtMsg: string
    }
    readonly rtCode: number
    readonly rtMsg: string
  }>
}

declare module 'nitropack' {
  interface NitroApp extends NitroAppExtensions {}
}
declare module 'nitropack/types' {
  interface NitroApp extends NitroAppExtensions {}
}
