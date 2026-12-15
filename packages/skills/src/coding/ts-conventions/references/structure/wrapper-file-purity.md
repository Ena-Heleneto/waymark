# 单主导出文件与包装器模块外部纯净规则

## 适用范围

- **适用**（凡整份文件仅对外提供 **1 个主导出**，无论采用 `export default` 还是单一具名 `export function`，均强制适用）：
  - 以包装器函数调用作为默认导出的文件（如 `export default defineNuxtConfig(...)`、`export default defineStore(...)`、`export default defineEventHandler(...)`、`export default defineNuxtPlugin(...)`、`export default defineCollectionHandle(...)` 等）；
  - 仅导出 1 个主函数的文件（包括默认导出函数、唯一具名导出函数以及定义 `defineXxx` 的包装器声明模块）。
- **明确不适用**：
  - 集中声明共享领域模型的公共类型文件（如 `types/*.ts`）；
  - 对外导出 **≥ 2 个独立函数/常量**的多导出工具模块（多个导出共享内部辅助函数与常量属于正常组织）；
  - 被多个模块显式 `import type` 复用的公共子类型（应抽到共享类型模块，不在多个文件内重复定义）。

## 核心规则

### 一、包装器消费文件（`export default defineXxx(...)`）

1. **默认导出外部零声明**：在以包装器函数作为默认导出的文件中，除 `import` 导入语句外，**默认导出外部禁止声明任何变量、常量、函数、类、接口、类型别名、枚举或泛型**。
2. **局部逻辑向内收拢**：仅服务于当前包装器的内部状态与辅助函数，直接平铺声明在包装器回调函数体内部（类组合式函数写法），并按注释规范为这些内部声明编写多行中文 TSDoc。
3. **跨文件复用向外拆模块**：若辅助函数或类型需要被多个文件复用，拆到独立模块后在当前文件通过 `import` 引入（受限纯对象包装器中的复杂回调拆分规则另见 `object-callback-flattening.md`）。

### 二、单导出函数与包装器声明模块（定义 `defineXxx` 函数的文件）

1. **最小导出面**：定义包装器函数本身的模块默认**只对外导出该包装器函数**（如仅 `export function definePluginHandle(...)`），让调用方通过单一入口获得完整类型推导。禁止顺手暴露内部品牌校验/类型守卫函数（如 `isXxxHandle`）、内部品牌符号或未被调用方显式引用的类型；**仅当外部调用方实际需要显式引用时**，再按需导出。
2. **外部零私有运行时声明**：仅服务于当前主导出函数的私有常量、内部状态与辅助函数，一律平铺收拢到主函数体第一层内部（注释归属遵循 `composables-and-wrappers.md` 第 4 条），**严禁在主导出外部零散声明**。
3. **简单函数不外提类型，复杂结构同构整体 + 适度抽象**：
   - **简单函数**：参数与返回值结构简单时，遵循 `prefer-type-inference.md` 直接内联或自动推断，不在外部声明独立类型；
   - **复杂结构**：当入参、上下文或返回结构较复杂、直接内联会损害函数签名可读性时，在主导出上方声明与主导出形态同构的整体类型——主导出是函数（或接收/返回回调的包装器），整体类型也写成**函数类型**（`type Xxx = (...) => ...`）；主导出是配置对象，整体类型才写成对应的对象类型或 `interface`；
   - **适度抽象（禁止无意义碎片化）**：仅出现 1 次的嵌套结构直接内联在整体类型中，禁止为单次使用的嵌套字段拆出一堆零碎子接口；**仅当某段子结构在整体类型内部被重复引用 ≥ 2 次（如 `Result | Promise<Result>`、入出参共用结构）或需要自递归时**，允许在同文件紧邻整体类型处提取最小私有子 `interface`/`type` 用于去重（不为此额外拆出新类型文件，也不使用 `namespace`）。

## 正误对照示例

**推荐（包装器消费文件）**（默认导出外部仅保留 `import`，辅助状态与函数全部内聚在包装器函数体内）：

```ts
import { fetchUserProfile } from '~/services/user'

export default defineEventHandler(async (event) => {
  /**
   * 校验并规范化请求中的用户编号，空值或格式非法时直接拒绝请求。
   *
   * @param rawId - 原始用户编号参数。
   * @returns 校验通过的用户编号。
   */
  function _parseUserId(rawId: string | undefined) {
    const normalized = (rawId ?? '').trim()
    if (!/^[a-z0-9-]+$/i.test(normalized))
      throw createError({ statusCode: 400, statusMessage: '用户编号格式非法' })
    return normalized
  }

  /**
   * 当前请求的操作人编号与目标用户编号。
   */
  const _operatorId = _parseUserId(getHeader(event, 'x-operator-id'))
  const _targetUserId = _parseUserId(getRouterParam(event, 'id'))

  return fetchUserProfile(_targetUserId, _operatorId)
})
```

**推荐（包装器声明模块：同构整体类型 + 适度抽象去重）**（仅对重复引用的返回结构提取 1 个私有 `interface`，其余单次使用的嵌套结构直接内联在同构函数类型中，私有符号收进函数体，仅导出包装器函数）：

```ts
/**
 * 单次规则校验的返回结果。
 *
 * @property checks - 原子规则检查列表。
 * @property checks[].id - 规则唯一标识。
 * @property checks[].passed - 当前规则是否通过。
 * @property notes - 可选人工复核备注。
 */
interface RuleCheckResult { readonly checks: readonly { readonly id: string, readonly passed: boolean }[], readonly notes?: readonly string[] }

/**
 * 接收只读校验上下文并返回规则检查结果的回调函数类型。
 *
 * @param context - 只读校验上下文。
 * @param context.workspaceDir - 待检工作区路径。
 * @param context.group - 当前实验分组。
 * @param context.caseMeta - 当前用例元信息。
 * @param context.caseMeta.id - 用例唯一标识。
 * @param context.caseMeta.name - 用例名称。
 * @returns 同步或异步的规则校验结果。
 */
type RuleCheckHandler = (context: {
  readonly workspaceDir: string
  readonly group: 'baseline' | 'treatment'
  readonly caseMeta: { readonly id: string, readonly name: string }
}) => RuleCheckResult | Promise<RuleCheckResult>

/**
 * 包装规则校验回调并附加运行时品牌标识。
 *
 * @param handler - 校验回调函数。
 * @returns 带品牌标识的校验句柄。
 */
export function defineRuleCheck(handler: RuleCheckHandler) {
  const wrapped: RuleCheckHandler = context => handler(context)
  Object.defineProperty(wrapped, Symbol.for('app.ruleCheck'), { value: true })
  return wrapped
}
```

**避免**（简单函数也外提函数类型；或为单次使用的嵌套字段拆出一堆零碎子接口、顶层符号常量与冗余导出的 `isXxx`）：

```ts
const RULE_CHECK_BRAND = Symbol.for('app.ruleCheck')

export interface CaseMeta {
  id: string
  name: string
}

export interface RuleCheckContext {
  workspaceDir: string
  caseMeta: CaseMeta
}

export function isRuleCheck(value: unknown) {
  return typeof value === 'function' && Reflect.get(value, RULE_CHECK_BRAND) === true
}

export function defineRuleCheck(handler: (context: RuleCheckContext) => void) {
  return handler
}
```
