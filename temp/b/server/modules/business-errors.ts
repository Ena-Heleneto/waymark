import type { NitroApp, NitroModule } from 'nitropack/types'
import { globSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import BusinessErrorDriver from '../utils/business-error-driver'

/**
 * 构建时收集错误声明，注册服务端启动时执行的虚拟插件。
 */
export default {
  setup(nitro) {
    /**
     * Nitro 打包并执行的业务错误登记入口。
     */
    const pluginId = '#business-error-registration'

    nitro.options.virtual[pluginId] = () => {
      /**
       * 按文件名排序的站点错误声明文件。
       */
      const files = globSync('*.error.ts', {
        cwd: fileURLToPath(new URL('../errors/', import.meta.url)),
      }).sort()

      return [
        'import { defineNitroPlugin } from "nitropack/runtime"',
        'import businessErrors from "#server/modules/business-errors"',
        ...files.map((file, index) => {
          return `import * as ErrorModule${index} from ${JSON.stringify(`#server/errors/${file}`)}`
        }),
        `const declarationModules = [${files.map((_, index) => `ErrorModule${index}`).join(', ')}]`,
        'const declarations = declarationModules.flatMap(declarations =>',
        '  "default" in declarations ? [declarations.default] : Object.values(declarations),',
        ')',
        'export default defineNitroPlugin(nitroApp => businessErrors.registerBusinessErrors(nitroApp, declarations))',
        '',
      ].join('\n')
    }
    nitro.options.plugins.push(pluginId)
  },

  /**
   * 在服务端启动时校验并挂载按事件名称查询的只读错误表。
   * @param nitroApp 当前运行的 Nitro 应用。
   * @param declarations 静态收集的错误声明类。
   * @throws 声明无效或不同声明类使用了相同名称。
   */
  registerBusinessErrors(nitroApp, declarations) {
    /**
     * 从 NitroApp 的查表接口取得已登记表项的类型。
     */
    type Entry = NonNullable<ReturnType<NonNullable<NitroApp['businessErrorTable']>['get']>>

    /**
     * 收集校验通过的表项，供启动时一次性挂到 NitroApp。
     */
    const entries = new Map<string, Entry>()

    /**
     * 同一声明类可能由多个文件引用，按类身份校验一次。
     */
    for (const candidate of new Set(declarations)) {
      /**
       * 继承检查只读取函数对象的原型。
       */
      const isFunction = typeof candidate === 'function'

      if (!isFunction || !(candidate.prototype instanceof BusinessErrorDriver))
        throw new TypeError('登记的错误事件类必须继承 BusinessErrorDriver')

      /**
       * 已确认继承驱动、静态声明字段待校验的具体类。
       */
      const declaration = candidate as Entry['declaration']

      /**
       * 用于表项查找及冲突检查的事件名称。
       */
      const { eventName } = declaration

      if (typeof eventName !== 'string' || eventName.trim().length === 0)
        throw new TypeError('错误事件的 eventName 必须是非空字符串')

      if (entries.has(eventName)) throw new Error(`重复登记错误事件「${eventName}」`)

      /**
       * 启动登记时保存的业务码和提示文案。
       */
      const { rtCode, rtMsg } = declaration
      if (!Number.isFinite(rtCode) || rtCode === 0)
        throw new TypeError(`错误事件「${eventName}」的 rtCode 必须是有限的非零数字`)

      if (typeof rtMsg !== 'string')
        throw new TypeError(`错误事件「${eventName}」的 rtMsg 必须是字符串`)

      entries.set(eventName, Object.freeze({ declaration, rtCode, rtMsg }))
    }

    nitroApp.businessErrorTable = Object.freeze({
      size: entries.size,
      get: entries.get.bind(entries),
    })
  },
} satisfies NitroModule & {
  registerBusinessErrors: (nitroApp: NitroApp, declarations: readonly unknown[]) => void
}
