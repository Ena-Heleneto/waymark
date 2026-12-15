# 禁止嵌套链式调用与实参内联复杂表达式规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本业务与工程源码中的高阶集合链式调用（`.map()`、`.filter()`、`.flatMap()`、`.reduce()`、`.forEach()` 等）以及函数调用实参传递（不适用于测试文件与生成产物）。

## 核心规则

1. **禁止嵌套链式调用（Nested Chained Calls）**：在任一高阶集合方法的回调函数内部，**严禁再直接嵌套另一层高阶集合链式调用**（例如 `list.flatMap(a => getChildren(a).map(b => ...))` 或 `list.flatMap(a => Object.entries(a.items).filter(...).map(...))`）——即使内层同样是单表达式箭头函数，也不允许套娃嵌套。
2. **禁止用单行薄函数掩盖嵌套链，应治本重塑数据或下沉职责**：严禁为了消除嵌套链而抽一个“仅调用 1 次、函数体只有 1 行逻辑”的薄包装函数（违背 `avoid-single-use-helpers.md`）。优先采用以下治本手段：
   - **职责下沉到已有协作函数**：若内层链是在给某独立模块/函数的返回值补上下文标签（如 `readSourceTree(rootDir).map(...)`），直接把扫描根/上下文结构传给该协作函数由其直接产出目标形态，外层只需单层 `_scanRoots.flatMap(readSourceTree)`；
   - **在数据生产端前置塑形**：在上一阶段加载或解析对象时，顺手把子列表整理成扁平字段（如加载集合配置时直接产出 `skillCandidates`），下游外层只需单层 `.flatMap(({ skillCandidates }) => skillCandidates)`；
   - **收束为顶层平级多步阶段函数（不建无归属碎文件）**：若某一步确实承载多步校验、I/O 与早退分支（受 ESLint 认知复杂度门禁或链式多步回调约束），按 `avoid-single-use-helpers.md` 在主函数第一层保留平级阶段函数（内部不二次套娃），严禁为了拆函数新建无归属碎文件。
3. **禁止在函数调用实参中内联复杂链式或组合表达式**：调用函数（如 `_sanitizeEntries(rawEntries, enabledSkills)`、`Promise.all(tasks)`、`base.concat(extra)`）时，若某个实参本身是链式管道、嵌套调用或多步组合表达式，**必须先抽离为语义清晰的局部常量**，再以简短标识符作为实参传入，禁止把整段链式计算直接塞进函数调用括号内。

## 正误对照示例

**推荐**（将上下文标签下沉到 `readSourceTree` 直接产出目标结构，加载集合时前置塑形 `skillCandidates`；外层仅单层链式，函数调用只传简短局部常量，且零单行薄包装函数）：

```ts
const _collectionTasks = _collectionNames.map(_loadEnabledCollection)
const _loadedCollections = await Promise.all(_collectionTasks)
const _enabledCollections = _loadedCollections.filter(collection => collection !== undefined)

const _enabledSkills = _enabledCollections
  .flatMap(({ skillCandidates }) => skillCandidates)
  .map(_resolveEnabledSkill)
  .filter(item => item !== undefined)

const _rawEntries = _scanRoots.flatMap(readSourceTree)
const _entries = _sanitizeEntries(_rawEntries, _enabledSkills)
```

**避免**（在 `flatMap` 回调内嵌套 `.map()`、把整段超长链塞进函数调用实参，或为了表面去嵌套拆出单次调用的单行薄函数）：

```ts
const _entries = _sanitizeEntries(
  _scanRoots.flatMap(({ area, collection, skill, rootDir }) => readSourceTree(rootDir).map(({ source, relativePath, kind }) => ({ area, collection, skill, source, relativePath, kind }))),
  _enabledSkills,
)

function _readRootEntries({ area, collection, skill, rootDir }: ScanRoot) {
  return readSourceTree(rootDir)
    .map(({ source, relativePath, kind }) => ({ area, collection, skill, source, relativePath, kind }))
}
```
