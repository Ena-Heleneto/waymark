# 紧凑对象字面量单行写法规则

## 适用范围

适用于 TypeScript / JavaScript / Vue 脚本中的扁平对象字面量，尤其是组合式函数与工厂函数的返回对象、函数调用选项对象以及仅由属性简写与简短回调组成的数据对象。

## 核心规则

1. **扁平对象字面量优先单行紧凑写法**：仅包含属性简写、普通键值、函数引用或单表达式简短回调的对象字面量（如组合式函数 `return { ... }`、构造结果 `{ directory, config }`、调用选项 `{ recursive: true, force: true }`），统一写为**单行对象字面量**（Single-line Object Literal），成员间以 `, ` 分隔，**不作多行展开**。
2. **明确豁免多行展开的场景**：满足以下任一特征时保持多行展开，不强行压成单行：
   - 对象内包含多行方法体或带多行 TSDoc 注释的钩子方法（如 Vite / Nuxt 插件对象 `{ name, buildStart() { ... } }`）；
   - 包含多层嵌套结构或大段静态配置/字典映射（如顶层框架配置 `defineConfig(...)`、集合配置 `defineCollectionHandle(...)` 或状态文案映射表），单行书写会破坏层级结构可读性。
3. **与对象回调复杂度规则衔接**：若对象属性中包含复杂逻辑回调，先遵循 `object-callback-flattening.md` 提取为命名函数，再在对象字面量中以属性简写或引用形式保持单行紧凑返回。

## 正误对照示例

**推荐**（组合式函数返回对象与扁平选项对象采用单行紧凑写法）：

```ts
export default function useSourceScanner(mode: string, root: string) {
  /**
   * 本次扫描对应的源码根目录路径。
   */
  const sourceDir = join(root, 'src')

  /**
   * 已启用的集合清单。
   */
  const collections: string[] = []

  /**
   * 执行集合扫描并返回最新结果。
   *
   * @returns 已启用集合列表。
   */
  function scanEnabledCollections() {
    return collections
  }

  return { mode, root, sourceDir, scanEnabledCollections, getCollections: () => collections }
}
```

**避免**（将仅由属性简写与单表达式回调组成的返回对象逐行竖向展开）：

```ts
return {
  mode,
  root,
  sourceDir,
  scanEnabledCollections,
  getCollections: () => collections,
}
```
