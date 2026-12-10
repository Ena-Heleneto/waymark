# 类（`class`）声明注释规则

## 适用场景

适用于所有业务与工程代码中的 `class` 声明（包括命名导出类、默认导出类与抽象类）。

## 注释位置规则

1. **外部 `class` 声明正上方不写注释**。
2. **`class` 内部成员正上方写多行中文 TSDoc**：凡本次新增或语义变化的类字段/属性、构造函数、`getter`/`setter` 以及成员方法，均在其正上方书写准确的多行中文 TSDoc。
3. **方法体内部不写注释**：构造函数、访问器与方法体内部禁止写 `//`、`/* */` 行注释或局部变量注释；逻辑意图统一收拢到该方法正上方的多行 TSDoc。

## 正误对照示例

**推荐**（外部 `class` 不写注释，内部字段与方法正上方写多行中文 TSDoc，方法体内部零注释）：

```ts
export class OrderCounter {
  /**
   * 累计处理的有效订单数量。
   */
  count = 0

  /**
   * 按本次批次增量累加有效订单数。
   *
   * @param delta - 本次新增订单数。
   */
  increment(delta: number) {
    this.count += delta
  }
}
```

**避免**（在外部 `class` 上方写注释，或在方法体内部写过程行注释）：

```ts
/**
 * 订单计数器类。
 */
export class OrderCounter {
  count = 0

  increment(delta: number) {
    // 累加本次新增订单数
    this.count += delta
  }
}
```
