/**
 * 单组测试校验回调的返回结构。
 *
 * @property checks - 至少一条原子规则校验结果列表。
 * @property checks[].id - 用例内唯一规则标识。
 * @property checks[].name - 规则可读名称。
 * @property checks[].passed - 当前规则是否通过。
 * @property checks[].detail - 可选失败原因或命中说明。
 * @property notes - 可选人工复核备注列表。
 */
interface HandleTestResult {
  readonly checks: readonly { readonly id: string, readonly name: string, readonly passed: boolean, readonly detail?: string }[]
  readonly notes?: readonly string[]
}

/**
 * 接收只读测试校验上下文并返回原子规则检查结果的测试回调类型。
 *
 * @param context - 只读测试校验上下文。
 * @param context.workspaceDir - 待检查的归档工作区目录路径。
 * @param context.group - 当前实验分组（`baseline` 或 `treatment`）。
 * @param context.caseMeta - 当前测试用例的只读元信息。
 * @param context.caseMeta.id - 全局唯一用例标识。
 * @param context.caseMeta.scope - 用例作用域（`skill` 或 `collection`）。
 * @param context.caseMeta.collection - 所属集合名称。
 * @param context.caseMeta.skill - 所属技能目录名，集合级用例为 `null`。
 * @param context.caseMeta.name - 用例目录名。
 * @param context.caseMeta.type - 用例类型（`trigger` 或 `rule`）。
 * @returns 同步或异步的原子规则检查结果。
 */
type HandleTest = (context: {
  readonly workspaceDir: string
  readonly group: 'baseline' | 'treatment'
  readonly caseMeta: { readonly id: string, readonly scope: 'skill' | 'collection', readonly collection: string, readonly skill: string | null, readonly name: string, readonly type: 'trigger' | 'rule' }
}) => HandleTestResult | Promise<HandleTestResult>

/**
 * 包装技能测试用例的产物校验回调，附加统一类型约束与运行时品牌标识。
 *
 * @param handler - 接收只读校验上下文并返回原子规则结果的回调函数。
 * @returns 带品牌标识且可直接调用的测试句柄。
 * @throws 传入参数不是函数时抛出 `TypeError`。
 */
export function defineHandleTest(handler: HandleTest) {
  if (typeof handler !== 'function')
    throw new TypeError('defineHandleTest 必须传入测试校验回调函数')

  const wrapped: HandleTest = context => handler(context)
  Object.defineProperty(wrapped, Symbol.for('foundry.skills.handleTest'), { value: true })
  return wrapped
}
