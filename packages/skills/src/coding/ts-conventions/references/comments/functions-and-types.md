# 普通函数、顶层变量与类型声明注释规则

## 适用场景

适用于模块顶层的普通函数、箭头函数、独立变量与常量、`interface`、`type`、`enum`，以及非包装器的纯数据对象常量。

## 注释位置规则

1. **普通函数与顶层变量/常量**：在本次新增或语义变化的函数、变量、常量正上方书写多行中文 TSDoc；函数体内部不写行注释或局部变量注释。
2. **类型定义（`interface` / `type` / `enum`）**：仅在整个声明正上方书写多行中文 TSDoc，字段、成员与枚举项的语义统一收拢在上方说明，禁止在内部属性或枚举成员上方单独挂注释。
3. **非包装器的纯数据对象常量**：仅在整个常量声明正上方书写多行中文 TSDoc，对象内部各属性键上方不写注释。

## 正误对照示例

**推荐**（仅在函数、类型与对象常量正上方写多行中文 TSDoc，内部保持零注释）：

```ts
/**
 * 仓库取消请求的入参结构，包含待取消的订单编号列表 `orderIds` 与操作人标识 `operatorId`。
 */
export interface CancelOrderPayload {
  orderIds: string[]
  operatorId: string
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
  const validIds = payload.orderIds.filter(Boolean)
  return cancelWarehouseOrders(validIds, payload.operatorId)
}
```

**避免**（在接口属性、对象键或函数体内部写注释）：

```ts
export interface CancelOrderPayload {
  /** 待取消的订单编号列表。 */
  orderIds: string[]
}

export function submitWarehouseCancel(payload: CancelOrderPayload) {
  /** 有效订单列表。 */
  const validIds = payload.orderIds.filter(Boolean)
  return cancelWarehouseOrders(validIds, payload.operatorId)
}
```
