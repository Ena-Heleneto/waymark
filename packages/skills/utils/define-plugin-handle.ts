import type { PluginOption } from 'vite'
import type { CollectionSkillOption } from '#utils/define-collection-handle'

/**
 * 接收构建引擎只读扫描快照并返回 Vite 插件定义的子插件回调类型。
 *
 * @param context - 构建引擎在前置扫描后按需注入的只读产物快照。
 * @param context.skills - 已启用技能包产物列表。
 * @param context.skills[].collection - 所属集合名称。
 * @param context.skills[].name - 技能目录名。
 * @param context.skills[].source - 技能源目录绝对路径。
 * @param context.skills[].relativeTarget - 技能在归档 payload 中的相对目标路径。
 * @param context.skills[].config - 技能配置对象。
 * @param context.skills[].files - 技能目录下已排除 `docs/` 与 `tests/` 的递归普通文件路径列表。
 * @param context.skills[].files[].source - 文件源绝对路径。
 * @param context.skills[].files[].relativePath - 文件相对技能根目录的 POSIX 路径。
 * @param context.docs - 三层文档产物清单。
 * @param context.docs[].scope - 文档来源层级（`package`、`collection` 或 `skill`）。
 * @param context.docs[].source - 文档源文件绝对路径。
 * @param context.docs[].relativeTarget - 对应 `dist/` 下的文档输出路径。
 * @param context.tests - 两级测试用例产物清单。
 * @param context.tests[].id - 全局唯一用例标识。
 * @param context.tests[].scope - 测试用例作用域（`collection` 或 `skill`）。
 * @param context.tests[].collection - 所属集合名称。
 * @param context.tests[].skill - 所属技能目录名，集合级用例为 `null`。
 * @param context.tests[].name - 用例目录名。
 * @param context.tests[].sourceDir - 用例源目录绝对路径。
 * @param context.tests[].caseDir - 相对 `dist/test/` 的用例输出目录。
 * @param context.tests[].mountedSkills - 实验组待挂载的技能键列表。
 * @param context.tests[].files - 用例目录下递归收集的普通文件路径清单。
 * @param context.tests[].files[].source - 文件源绝对路径。
 * @param context.tests[].files[].relativePath - 文件相对用例根目录的 POSIX 路径。
 * @param context.plugins - 已发现的引擎子插件入口清单。
 * @param context.plugins[].source - 子插件来源类型（`全局`）。
 * @param context.plugins[].name - 子插件目录名。
 * @param context.plugins[].entryPath - 子插件入口文件绝对路径。
 * @returns 同步或异步的 Vite 插件定义。
 */
type PluginHandle = (context: {
  readonly skills: readonly { readonly collection: string, readonly name: string, readonly source: string, readonly relativeTarget: string, readonly config: CollectionSkillOption, readonly files: readonly { readonly source: string, readonly relativePath: string }[] }[]
  readonly docs: readonly { readonly scope: 'package' | 'collection' | 'skill', readonly source: string, readonly relativeTarget: string }[]
  readonly tests: readonly { readonly id: string, readonly scope: 'collection' | 'skill', readonly collection: string, readonly skill: string | null, readonly name: string, readonly sourceDir: string, readonly caseDir: string, readonly mountedSkills: readonly string[], readonly files: readonly { readonly source: string, readonly relativePath: string }[] }[]
  readonly plugins: readonly { readonly source: '全局', readonly name: string, readonly entryPath: string }[]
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
