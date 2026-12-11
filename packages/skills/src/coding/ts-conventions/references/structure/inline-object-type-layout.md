# 嵌套内联对象类型单行写法规则

## 适用范围

适用于 TypeScript 中 `interface`、`type` 以及函数类型签名内部出现的匿名内联对象类型（包括内联对象属性与内联对象数组元素类型）。

## 核心规则

1. **嵌套内联对象类型采用单行紧凑写法**：在 `interface`、对象类型或函数类型参数内部嵌套的匿名内联对象类型（如 `{ readonly id: string, readonly name: string }` 或对象数组元素 `{ ... }[]`），统一写为**单行内联对象类型**（Single-line Inline Object Type），成员间使用逗号 `, ` 分隔，**不作多行展开**。
2. **外层主声明保持清晰纵向层级**：外层 `interface` 或整体函数参数对象的顶层属性仍保持逐行声明，仅将内部嵌套的匿名内联对象类型收束为单行，以突出外层主干结构、避免多层大括号缩进拉长视觉跨度。
3. **与适度抽象规则衔接**：若某段嵌套内联对象类型在同一文件内被重复引用 ≥ 2 次或需要自递归，遵循 `wrapper-file-purity.md` 提取为最小私有子 `interface`；子 `interface` 自身的顶层字段逐行书写，其内部若再含嵌套内联对象同样采用单行紧凑写法。

## 正误对照示例

**推荐**（外层主干逐行清晰，内部嵌套的匿名内联对象类型保持单行逗号分隔）：

```ts
/**
 * 单组测试校验回调的返回结构。
 *
 * @property checks - 至少一条原子规则校验结果列表。
 * @property checks[].id - 规则唯一标识。
 * @property checks[].name - 规则可读名称。
 * @property checks[].passed - 当前规则是否通过。
 * @property notes - 可选人工复核备注。
 */
interface VerifyResult {
  readonly checks: readonly { readonly id: string, readonly name: string, readonly passed: boolean }[]
  readonly notes?: readonly string[]
}
```

**避免**（将嵌套的内联匿名对象类型多行展开，导致大括号层级冗长）：

```ts
interface VerifyResult {
  readonly checks: readonly {
    readonly id: string
    readonly name: string
    readonly passed: boolean
  }[]
  readonly notes?: readonly string[]
}
```
