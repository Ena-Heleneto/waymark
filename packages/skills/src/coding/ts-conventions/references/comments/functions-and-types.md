# 普通函数、顶层变量与类型声明注释规则

## 适用场景

适用于模块顶层的普通函数、箭头函数、独立变量与常量、`interface`、`type`、`enum`，以及非包装器的纯数据对象常量。

## 注释位置规则

1. **普通函数与顶层变量/常量**：在本次新增或语义变化的函数、变量、常量正上方书写多行中文 TSDoc；函数体内部不写注释。
2. **类型定义（`interface` / `type` / `enum`）**：
   - 仅在整个声明正上方书写多行中文 TSDoc，内部属性与枚举成员上方不写注释；
   - `interface` 及对象字面量形态的 `type`：首段用一句简短标题概括职责，再逐条用 `@property <属性路径> - <说明>` **完整覆盖所有顶层属性与内联嵌套属性**（嵌套对象用 `a.b`，数组元素用 `list[].field`），不得遗漏嵌套字段；
   - 函数类型签名中的内联对象参数同理，使用 `@param <参数.属性路径> - <说明>` 完整覆盖所有顶层与嵌套属性。
3. **非包装器的纯数据对象常量**：仅在整个常量声明正上方书写多行中文 TSDoc，对象内部各属性键上方不写注释。

## 正误对照示例

**推荐**（简短标题 + 全量覆盖嵌套属性的 `@property`，内部零注释）：

```ts
/**
 * 仓库取消请求的入参结构。
 *
 * @property operatorId - 发起取消的操作人标识。
 * @property items - 待取消的订单条目列表。
 * @property items[].orderId - 订单编号。
 * @property items[].reason - 可选取消原因。
 */
export interface CancelOrderPayload {
  operatorId: string
  items: readonly { readonly orderId: string, readonly reason?: string }[]
}

/**
 * 订单状态对应的中文展示文案映射表。
 */
export const ORDER_STATUS_LABELS = {
  pending: '待处理',
  done: '已完成',
} as const

/**
 * 过滤无效编号后提交选中订单，发起仓库取消流程。
 *
 * @param payload - 取消请求入参。
 * @returns 取消流程提交完成后的 Promise。
 */
export function submitWarehouseCancel(payload: CancelOrderPayload) {
  const validIds = payload.items.map(item => item.orderId).filter(Boolean)
  return cancelWarehouseOrders(validIds, payload.operatorId)
}
```

**避免**（漏写嵌套属性说明，或在接口属性与函数体内部写注释）：

```ts
/**
 * 仓库取消请求的入参结构。
 *
 * @property items - 待取消的订单条目列表。
 */
export interface CancelOrderPayload {
  /** 发起取消的操作人标识。 */
  operatorId: string
  items: readonly { readonly orderId: string, readonly reason?: string }[]
}

export function submitWarehouseCancel(payload: CancelOrderPayload) {
  /** 有效订单列表。 */
  const validIds = payload.items.map(item => item.orderId).filter(Boolean)
  return cancelWarehouseOrders(validIds, payload.operatorId)
}
```
