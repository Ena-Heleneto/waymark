# 组合式函数、包装器与插件工厂注释规则

## 适用场景

适用于组合式函数（`useXxx`）、函数形态包装器（如 `defineStore(..., () => {})`、`defineEventHandler`、`defineNuxtPlugin`、回调组装返回对象的包装器）、插件工厂函数，以及纯对象形态包装器（如 `defineNuxtConfig({...})`、`defineCollectionHandle({...})`、`definePageMeta({...})`）。

## 注释位置规则

1. **组合式函数（`export function useXxx()` / `export default function useXxx()`）**：
   - 外层组合式函数本身正上方**不写注释**；
   - 组合式函数内部平铺声明的状态（`ref`、`reactive`、`computed`、变量/常量）和内部函数正上方写多行中文 TSDoc；
   - 各内部函数的函数体内部不再写注释。
2. **函数形态包装器**：
   - 外层包装器调用及外层回调函数正上方**不写注释**；
   - 回调函数体内平铺声明的状态与内部函数正上方写多行中文 TSDoc；
   - 内部函数的函数体内部不再写注释。
3. **插件工厂函数**（如 Vite / Nuxt 插件工厂函数）：
   - 按组合式函数规则处理：外层工厂函数与返回插件对象壳本身**不写注释**；
   - 工厂函数内部平铺的状态、辅助函数以及返回对象上的各个钩子方法（如 `buildStart`、`generateBundle`）正上方写多行中文 TSDoc；
   - 钩子方法体与辅助函数体内部不再写注释。
4. **单主导出普通函数内聚的平铺辅助函数**（配合 `wrapper-file-purity.md`）：
   - 外层主导出函数本身正上方**照常写多行中文 TSDoc**（供外部调用方查看职责、参数与返回值）；
   - 因外部纯净规则收拢在其函数体第一层的私有命名 `function` 与关键私有常量正上方可写多行中文 TSDoc；
   - 各内部辅助函数的函数体及主流程执行代码块内部严格保持零注释。
5. **纯对象形态包装器**（内部仅传配置对象、无复杂业务逻辑）：
   - 整体**不写注释**（需要说明时直接查阅包装器本身的类型与文档注释）；
   - 配置对象内部的属性键与简短回调同样不写注释。

## 正误对照示例

**推荐**（组合式函数外层不写注释，内部状态与函数正上方写多行中文 TSDoc）：

```ts
export default function useOrderFilter() {
  /**
   * 当前列表筛选关键字。
   */
  const keyword = ref('')

  /**
   * 清空当前筛选条件。
   */
  function resetFilter() {
    keyword.value = ''
  }

  return { keyword, resetFilter }
}
```

**推荐**（插件工厂函数外层不写注释，内部状态与钩子方法正上方写多行中文 TSDoc）：

```ts
export default function createAssetsPlugin() {
  /**
   * 本次构建已收集的资产路径列表。
   */
  const _collectedPaths: string[] = []

  return {
    name: 'assets-plugin',

    /**
     * 在构建开始前重置当次收集的资产列表。
     */
    buildStart() {
      _collectedPaths.length = 0
    },

    /**
     * 读取本次构建已收集的资产数量。
     *
     * @returns 已收集的资产总数。
     */
    getCollectedCount() {
      return _collectedPaths.length
    },
  }
}
```

**推荐**（纯对象形态包装器整体不写注释）：

```ts
export default defineNuxtConfig({
  devtools: { enabled: true },
})
```
