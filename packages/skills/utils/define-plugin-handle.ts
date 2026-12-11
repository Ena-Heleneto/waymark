import type { PluginOption } from 'vite'
import type { CollectionMode, CollectionOption, CollectionSkillOption } from '#utils/define-collection-handle'

/**
 * 接收构建引擎只读扫描快照并返回 Vite 插件定义的子插件回调类型。
 *
 * @param context - 构建引擎在前置扫描后注入的只读扫描快照。
 * @param context.mode - 当前 Vite 构建模式。
 * @param context.root - Vite 解析后的项目根目录。
 * @param context.sourceDir - 当前构建扫描的源码根目录。
 * @param context.collections - 已启用集合列表。
 * @param context.collections[].directory - 集合源目录绝对路径。
 * @param context.collections[].config - 集合配置对象。
 * @param context.skills - 已启用技能列表。
 * @param context.skills[].collection - 所属集合名称。
 * @param context.skills[].name - 技能目录名。
 * @param context.skills[].source - 技能源目录绝对路径。
 * @param context.skills[].relativeTarget - 技能在归档 payload 中的相对目标路径。
 * @param context.skills[].config - 技能配置对象。
 * @param context.testCases - 已校验的有效测试用例列表。
 * @param context.testCases[].id - 全局唯一用例标识。
 * @param context.testCases[].scope - 测试用例作用域（`skill` 或 `collection`）。
 * @param context.testCases[].collection - 所属集合名称。
 * @param context.testCases[].skill - 所属技能目录名，集合级用例为 `null`。
 * @param context.testCases[].name - 用例目录名。
 * @param context.testCases[].type - 测试用例类型（`trigger` 或 `rule`）。
 * @param context.testCases[].description - 可选用例中文说明。
 * @param context.testCases[].timeoutMs - 可选单组会话超时毫秒覆盖值。
 * @param context.testCases[].mountedSkills - 实验组待挂载的技能键列表。
 * @param context.testCases[].caseDir - 相对 `dist/test/` 的用例输出目录。
 * @param context.testCases[].sourceDir - 用例源码目录绝对路径。
 * @param context.warnings - 扫描期采集的非阻塞告警文案列表。
 * @returns 同步或异步的 Vite 插件定义。
 */
type PluginHandle = (context: {
  readonly mode: CollectionMode
  readonly root: string
  readonly sourceDir: string
  readonly collections: readonly { readonly directory: string, readonly config: CollectionOption }[]
  readonly skills: readonly { readonly collection: string, readonly name: string, readonly source: string, readonly relativeTarget: string, readonly config: CollectionSkillOption }[]
  readonly testCases: readonly { readonly id: string, readonly scope: 'skill' | 'collection', readonly collection: string, readonly skill: string | null, readonly name: string, readonly type: 'trigger' | 'rule', readonly description?: string, readonly timeoutMs?: number, readonly mountedSkills: readonly string[], readonly caseDir: string, readonly sourceDir: string }[]
  readonly warnings: readonly string[]
}) => PluginOption | Promise<PluginOption>

/**
 * 包装构建引擎子插件工厂回调，注入只读构建扫描快照并附加运行时品牌标识。
 *
 * @param factory - 接收只读构建扫描快照并返回 Vite 插件定义的回调函数。
 * @returns 带品牌标识且可直接调用的子插件句柄。
 * @throws 传入参数不是函数时抛出 `TypeError`。
 */
export function definePluginHandle(factory: PluginHandle) {
  if (typeof factory !== 'function')
    throw new TypeError('definePluginHandle 必须传入子插件工厂回调函数')

  const wrapped: PluginHandle = context => factory(context)
  Object.defineProperty(wrapped, Symbol.for('foundry.skills.pluginHandle'), { value: true })
  return wrapped
}
