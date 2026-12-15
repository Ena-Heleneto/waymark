# 禁止字面量展开语法（Spread Syntax）规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本业务与工程源码中的数组构造、对象构造与合并逻辑（不适用于测试文件与生成产物）。

## 核心规则

1. **数组字面量中禁止使用展开语法（`...`）**：禁止在 `[...]` 字面量中使用展开语法进行数组合并（`[...a, ...b]`）、条件元素插入（`...(condition ? [item] : [])`）、可迭代对象转数组（`[...set]`）或内联映射/拍平展开（`...list.map(...)` / `...list.flatMap(...)`）。统一改用以下显式写法：
   - **按条件或遍历动态组装**：优先通过声明式规则表 + `.filter()` + `.concat()` 组合，或配合单表达式 `.flatMap()` / `.map().filter()`（见 `flatten-control-flow.md`）；需要顺序追加单项时逐项 `.push(item)`，禁止使用 `target.push(...items)` 变相展开，亦避免在循环中堆砌 `if` / `continue` 分支；
   - **可迭代对象转数组或纯数组拼接**：使用 `Array.from(iterable)` 或 `base.concat(extra)`。
2. **对象字面量中禁止使用展开语法（`...`）**：禁止在 `{ ... }` 字面量中使用展开语法进行对象浅拷贝、多对象合并（`{ ...defaults, ...overrides }`）或条件属性插入（`...(condition ? { key: value } : {})`）。统一改用以下显式写法：
   - **构造或补充字段**：直接显式列出目标属性（`{ area, source: entry.source, kind: entry.kind }`），或先构造基础对象再通过 `if` 分支做显式属性赋值；
   - **合并多个对象**：使用 `Object.assign({}, defaults, overrides)`。
3. **唯一豁免场景 — 函数剩余参数（Rest Parameters）**：仅允许在函数形参列表中使用 `...` 声明不定长剩余参数（如 `function formatLog(level: string, ...messages: string[])`）；该豁免不适用于数组字面量、对象字面量或条件/映射展开。
4. **规则意图**：将分支逻辑从字面量表达式内剥离回线性控制流，避免条件展开与嵌套 `flatMap` 展开造成的视觉噪音、类型拓宽（被迫穿插 `as const`）以及冗余临时数组/空对象分配。

## 正误对照示例

**推荐**（使用平铺单层 `.filter().map()` + `.concat()` 组装数组，对象合并使用 `Object.assign()` 或显式属性赋值；仅函数剩余参数保留 `...`）：

```ts
/**
 * 组装本次构建需要采集的全部扫描根入口列表。
 *
 * @param root - 包根目录绝对路径。
 * @param collections - 已启用的集合清单。
 * @param collections[].directory - 集合目录绝对路径。
 * @param collections[].packageName - 集合包标识。
 * @param collections[].hasPlugin - 集合是否启用子插件目录。
 * @param collectionsWithTests - 需采集测试目录的集合标识集合。
 * @returns 组装后的扫描根入口数组。
 */
export function buildScanRoots(
  root: string,
  collections: readonly { readonly directory: string, readonly packageName: string, readonly hasPlugin: boolean }[],
  collectionsWithTests: ReadonlySet<string>,
) {
  const baseRoots: readonly { readonly area: 'package-docs' | 'collection-docs' | 'collection-tests' | 'collection-plugin', readonly collection: string | null, readonly rootDir: string }[] = [
    { area: 'package-docs', collection: null, rootDir: `${root}/docs` },
  ]
  const docRoots = collections.map(({ directory, packageName }) => ({ area: 'collection-docs' as const, collection: packageName, rootDir: `${directory}/docs` }))
  const testRoots = collections
    .filter(({ packageName }) => collectionsWithTests.has(packageName))
    .map(({ directory, packageName }) => ({ area: 'collection-tests' as const, collection: packageName, rootDir: `${directory}/tests` }))
  const pluginRoots = collections
    .filter(({ hasPlugin }) => hasPlugin)
    .map(({ directory, packageName }) => ({ area: 'collection-plugin' as const, collection: packageName, rootDir: `${directory}/plugin` }))
  return baseRoots.concat(docRoots, testRoots, pluginRoots)
}

/**
 * 合并默认请求配置与调用方覆写项，并按需附加追踪标识。
 *
 * @param defaults - 默认配置对象。
 * @param overrides - 调用方覆写项。
 * @param traceId - 可选链路追踪标识。
 * @returns 合并后的最终请求配置。
 */
export function mergeRequestOptions(
  defaults: { timeout: number, retry: number, traceId?: string },
  overrides: Partial<{ timeout: number, retry: number }>,
  traceId?: string,
) {
  const merged = Object.assign({}, defaults, overrides)
  if (traceId)
    merged.traceId = traceId
  return merged
}

/**
 * 拼接多段日志内容为单行文本（函数剩余参数豁免）。
 *
 * @param level - 日志级别标签。
 * @param messages - 不定长日志消息片段。
 * @returns 格式化后的日志字符串。
 */
export function formatLog(level: string, ...messages: string[]) {
  return `[${level}] ${messages.join(' ')}`
}
```

**避免**（在数组与对象字面量中使用展开语法、条件展开或内联 `flatMap` 展开，破坏控制流可读性并引入 `as const` 与临时空数组/空对象）：

```ts
const roots = [
  { area: 'package-docs' as const, collection: null, rootDir: `${root}/docs` },
  ...collections.flatMap(({ directory, packageName, hasPlugin }) => [
    { area: 'collection-docs' as const, collection: packageName, rootDir: `${directory}/docs` },
    ...(collectionsWithTests.has(packageName) ? [{ area: 'collection-tests' as const, collection: packageName, rootDir: `${directory}/tests` }] : []),
    ...(hasPlugin ? [{ area: 'collection-plugin' as const, collection: packageName, rootDir: `${directory}/plugin` }] : []),
  ]),
]

const merged = {
  ...defaults,
  ...overrides,
  ...(traceId ? { traceId } : {}),
}
```
