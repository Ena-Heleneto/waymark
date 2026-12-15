# 禁止强制类型断言与非空断言规则

## 适用范围

适用于所有 TypeScript 及 Vue `<script lang="ts">` 业务与工程源码（不适用于测试文件与生成产物）。

## 核心规则

1. **禁止强制类型断言与非空断言**：业务与工程源码中严禁使用任何绕过或覆写编译器类型检查的断言语法，包括：
   - 强制类型断言 `as Type`（含 `as any` 与双重断言 `as unknown as Type`）；
   - 尖括号类型断言 `<Type>expr`；
   - 非空断言运算符 `!`（如 `map.get(key)!`、`match[1]!`、`ref.value!`）。
2. **以类型安全机制替代断言**：
   - **动态导入、反序列化与未知外部输入**：以 `unknown` 接收结果，通过运行时类型守卫（`typeof`、`in`、`instanceof`、`Array.isArray` 或 `value is T` / `asserts value is T` 窄化函数）校验后再访问属性或调用方法；
   - **联合类型与可能为空的值**：通过 `if` 卫语句、判空抛错、可选链 `?.` 与空值合并 `??` 完成控制流窄化；
   - **已知结构与字面量上下文**：在变量声明或函数签名上标注准确类型，由 TypeScript 上下文推断自动校验。
3. **明确允许的合法语法（不属于强制断言）**：
   - **`as const`（常量断言）**：用于将字面量、数组或静态配置收窄为只读字面量类型，属于收窄而非绕过检查，允许按需使用；
   - **`satisfies` 运算符**：在不丢失字面量精确推导的前提下静态校验表达式满足目标契约，推荐优先使用。

## 正误对照示例

**推荐**（通过控制流校验窄化联合类型、通过运行时守卫校验动态导入结果、通过判空卫语句替代 `!`；允许按需使用 `as const` 与 `satisfies`）：

```ts
/**
 * 支持的构建模式联合类型。
 */
type BuildMode = 'development' | 'release' | 'production'

/**
 * 校验外部传入的构建模式字符串并执行模式回调。
 *
 * @param mode - 外部传入的原始模式字符串。
 * @param checkEnabled - 基于强类型构建模式的启用判定函数。
 * @returns 当前模式是否启用。
 */
export function evaluateModeEnabled(mode: string, checkEnabled: (current: BuildMode) => boolean) {
  if (mode !== 'development' && mode !== 'release' && mode !== 'production')
    throw new Error(`不支持的构建模式：${mode}`)

  return checkEnabled(mode)
}

/**
 * 安全执行动态导入模块的 `install` 入口（以 `unknown` 接收并做运行时窄化）。
 *
 * @param moduleUrl - 模块文件 URL。
 * @param context - 传递给模块的上下文对象。
 */
export async function invokeDynamicInstaller(moduleUrl: string, context: object) {
  const loaded: unknown = await import(moduleUrl)
  if (typeof loaded === 'object' && loaded !== null && 'install' in loaded && typeof loaded.install === 'function')
    loaded.install(context)
}

/**
 * 静态常量配置允许使用 `as const` 或 `satisfies` 保留精确字面量类型。
 */
export const DEFAULT_TIMEOUT_POLICY = {
  connectMs: 5000,
  requestMs: 30000,
} as const satisfies Record<string, number>
```

**避免**（使用 `as Type`、`as Promise<...>`、`as unknown as T` 或非空断言 `!` 绕过静态类型校验）：

```ts
export function evaluateModeEnabled(mode: string, checkEnabled: (current: BuildMode) => boolean) {
  return checkEnabled(mode as BuildMode)
}

export async function invokeDynamicInstaller(moduleUrl: string, context: object) {
  const loaded = await (import(moduleUrl) as Promise<{ readonly install?: (ctx: object) => void }>)
  loaded.install!(context)
}
```
