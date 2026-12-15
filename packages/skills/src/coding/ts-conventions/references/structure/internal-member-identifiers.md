# 组合式函数与类内部私有成员局部标识符规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本业务与工程源码中的组合式函数（`useXxx`）与类（`class`）声明（不适用于测试文件与生成产物）。

## 核心规则

1. **组合式函数内部私有成员使用单下划线前缀 `_`**：组合式函数依托函数闭包实现封装，不具备语言级 `private` 访问修饰符；凡**仅在组合式函数内部使用、不通过 `return` 对外暴露**的状态、常量、临时上下文与内部辅助函数，一律使用**单下划线前缀 `_`** 标识（如 `_sourceDir`、`_entries`、`_resolveEnabledSkill`）。
   - **边界硬约束**：任何以 `_` 开头的局部标识符**严禁放入组合式函数的 `return` 对象**；凡需通过 `return` 对外暴露的公开成员，一律使用无下划线前缀的语义化名称（如 `skills`、`resetFilter`），使阅读者在函数体任意位置都能一眼区分内部实现与公开契约。
2. **`class` 内部私有成员使用 TypeScript `private` 修饰符**：在 `class` 中，凡仅在类内部使用、不面向外部调用方暴露的字段、访问器与方法，一律显式声明 TypeScript **`private`** 访问修饰符（如 `private items: string[] = []`、`private normalize(raw: string)`），不在成员名上重复添加 `_` 前缀。
   - **兼容 `erasableSyntaxOnly` 约束**：在启用 `erasableSyntaxOnly: true` 的项目中，禁止使用构造函数参数属性简写（`constructor(private rootDir: string)`），应显式声明 `private readonly rootDir: string` 字段并在构造函数体中赋值。
3. **与最小返回面及注释规则协同**：
   - 组合式函数内部带 `_` 前缀的平铺状态与辅助函数，仍按 `composables-and-wrappers.md` 在其正上方编写多行中文 TSDoc；
   - 类内部的 `private` 字段与方法，仍按 `classes.md` 在其正上方编写多行中文 TSDoc，方法体内部保持零注释；
   - 组合式函数对外暴露成员遵循 `composable-minimal-return.md`，做到按需暴露。

## 正误对照示例

**推荐**（组合式函数内部成员使用 `_` 前缀且不放进 `return`，类内部成员显式声明 `private` 修饰符）：

```ts
export default function useOrderFilter() {
  /**
   * 内部默认空筛选词常量。
   */
  const _defaultKeyword = ''

  /**
   * 校验并规范化输入关键字，超长时按最大长度截断。
   *
   * @param raw - 原始输入文本。
   * @returns 清洗后的安全关键字。
   */
  function _normalizeKeyword(raw: string) {
    const trimmed = raw.trim()
    if (trimmed.length > 64)
      return trimmed.slice(0, 64)
    return trimmed
  }

  /**
   * 当前列表筛选关键字。
   */
  const keyword = ref(_defaultKeyword)

  /**
   * 更新当前列表筛选关键字。
   *
   * @param raw - 外部输入的新关键字。
   */
  function setKeyword(raw: string) {
    keyword.value = _normalizeKeyword(raw)
  }

  return { keyword, setKeyword }
}

export class OrderRegistry {
  /**
   * 内部维护的订单编号集合。
   */
  private readonly ids = new Set<string>()

  /**
   * 规范化并校验订单编号格式，空串直接抛错。
   *
   * @param raw - 原始订单编号。
   * @returns 规范化后的大写订单编号。
   */
  private normalizeId(raw: string) {
    const normalized = raw.trim().toUpperCase()
    if (!normalized)
      throw new Error('订单编号不能为空')
    return normalized
  }

  /**
   * 登记一条新的订单编号。
   *
   * @param raw - 待登记的原始订单编号。
   */
  register(raw: string) {
    this.ids.add(this.normalizeId(raw))
  }
}
```

**避免**（组合式函数内部成员无 `_` 标识或将 `_` 成员泄露进 `return`；类内部私有成员省略 `private` 导致默认 `public` 暴露）：

```ts
export default function useOrderFilter() {
  const defaultKeyword = ''
  const _internalCache = new Map<string, string>()
  const keyword = ref(defaultKeyword)

  return { keyword, _internalCache }
}

export class OrderRegistry {
  ids = new Set<string>()

  normalizeId(raw: string) {
    return raw.trim().toUpperCase()
  }
}
```
