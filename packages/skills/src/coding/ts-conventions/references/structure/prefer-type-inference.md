# 优先类型自动推断与克制使用泛型规则

## 适用范围

适用于所有 TypeScript 业务与工程源码中的函数声明、类型定义、变量声明与泛型函数调用。

## 核心规则

1. **调用侧省略可推断的泛型实参**：调用 `ref`、`computed`、`new Set`、`new Map`、数组方法或包装器等泛型函数时，只要入参已携带完整类型信息，禁止冗余书写 `<T>`；仅在初始值无法表达目标类型时（如空数组 `[]`、空 `Map`/`Set`、`null`/`undefined` 初始值的联合类型）按需补充泛型实参或类型注解。
2. **定义侧克制声明多余泛型参数**：
   - 函数、回调或类型仅面向固定领域结构或已知联合类型工作时，直接使用具体类型，不引入不必要的 `<T>`；
   - 泛型参数若只在单一位置出现且未建立“入参 → 返回值”或“参数之间”的类型关联，直接替换为具体类型、上界类型或 `unknown`；
   - 仅在确实需要维持调用方精确类型关联（如容器透传、`K extends keyof T`、按入参推导精确返回值）时才声明泛型。
3. **局部变量与返回值优先自动推断**：当初始值、上下文或函数实现已能清晰推导类型时，不重复手写冗余的类型注解或独立函数类型（公开契约边界或需要显式约束返回结构时按需补写）。

## 正误对照示例

**推荐**（依赖参数与初始值自动推断，不写多余泛型参数与实参）：

```ts
/**
 * 汇总订单状态集合并返回已去重的状态数组。
 *
 * @param statuses - 原始订单状态列表。
 * @returns 去重后的状态数组。
 */
export function collectUniqueStatuses(statuses: readonly string[]) {
  const uniqueSet = new Set(statuses)
  return Array.from(uniqueSet)
}

/**
 * 读取订单标题并在缺失时回退为空字符串。
 *
 * @param order - 包含可选标题字段的订单对象。
 * @returns 规范化后的标题文本。
 */
export function readOrderTitle(order: { title?: string }) {
  return order.title ?? ''
}
```

**避免**（冗余声明单次出现的无用泛型参数，以及在可自动推断的调用处重复写 `<string>`）：

```ts
export function collectUniqueStatuses<T extends string>(statuses: readonly T[]): T[] {
  const uniqueSet = new Set<T>(statuses)
  return Array.from(uniqueSet)
}

export function readOrderTitle<T extends { title?: string }>(order: T): string {
  return order.title ?? ''
}
```
