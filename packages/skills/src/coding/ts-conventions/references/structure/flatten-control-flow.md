# 扁平控制流与降低分支复杂度规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本业务与工程源码中的循环、条件分支与集合组装逻辑（不适用于测试文件与生成产物）。

## 核心规则

1. **避免多重控制流嵌套与循环内分叉**：严格控制单函数内的控制流嵌套深度与认知复杂度，避免以下高复杂度结构：
   - **循环嵌套循环**（`for` 内套 `for` / `while`）；
   - **循环内堆叠条件分叉与跳转**（`for` 内套多层 `if`、或在循环体中连续使用 `if (...) continue` 跳过元素）；
   - **条件嵌套条件**（`if` 内套 `if` / 深层 `else if` 阶梯）。
2. **优先采用四种结构化降维手段**：
   - **数据先拍平与预过滤**：使用单表达式 `.flatMap()` 与 `.filter()`（遵守 `concise-chained-callbacks.md`，仅写单表达式隐式返回）将多层集合拍平为一维列表并前置剔除无效项，彻底消除 `for` 套 `for` 与 `for` + `if continue`；
   - **表驱动与映射查找**：面对同一主体上的多路条件分支或按条件拼接多类条目时，改用声明式规则表（数组 + `.filter(({ enabled }) => enabled)`）或 `Map` / `Record` 字典映射替代循环内堆砌多个 `if`；
   - **卫语句早退（Early Return）与合并条件**：在函数顶层对非法状态、空值或短路情形直接 `return` / `throw`，将原本嵌套的 `if { if { ... } }` 展平为单层线性卫语句；
   - **单项多步处理收束为顶层平级阶段函数（不建无归属碎文件）**：当集合中每个元素需要多步校验或 I/O 读取，无法写成单表达式箭头函数且受 ESLint 认知复杂度约束时，在主流程第一层声明单个平级具名处理函数（内部仅含单层卫语句早退、严禁二次套娃拆子函数，亦严禁为此新建无归属碎文件，见 `avoid-single-use-helpers.md`），外层以 `.map(_resolveItem).filter(item => item !== undefined)` 串联。
3. **与其他结构规则协同**：降维重构过程中同时保持零字面量展开语法（`avoid-literal-spread.md`，拼接数组使用 `.concat()`）、链式回调单表达式简洁写法（`concise-chained-callbacks.md`）以及零强制类型断言（`no-type-assertions.md`）。

## 正误对照示例

**推荐**（先用单表达式管道拍平与预过滤，单项校验由扁平早退函数承接；多条件条目改用表驱动 + `.filter()` + `.concat()`，全程无嵌套循环、无 `for + if/continue`、无 `if` 嵌套 `if`）：

```ts
/**
 * 收集已启用集合下的全部有效技能条目（集合加载阶段已前置塑形 `skillCandidates`，此处单层拍平后交由顶层平级校验函数处理）。
 *
 * @param collections - 已启用集合列表。
 * @param collections[].skillCandidates - 当前集合已启用的技能候选项列表。
 * @returns 通过存在性校验的技能清单。
 */
export function collectEnabledSkills(
  collections: readonly { readonly skillCandidates: readonly { readonly directory: string, readonly packageName: string, readonly name: string }[] }[],
) {
  /**
   * 校验单个已启用技能候选项并解析其磁盘路径；缺失目录或正文文件时返回 `undefined`。
   *
   * @param candidate - 拍平后的单个技能候选项。
   * @returns 通过校验的技能条目；无效项返回 `undefined`。
   */
  function _resolveEnabledSkill(candidate: { readonly directory: string, readonly packageName: string, readonly name: string }) {
    const source = join(candidate.directory, candidate.name)
    const info = lstatSync(source, { throwIfNoEntry: false })
    if (!info)
      return
    if (info.isSymbolicLink())
      return { collection: candidate.packageName, name: candidate.name, source }
    if (!info.isDirectory() || !lstatSync(join(source, 'SKILL.md'), { throwIfNoEntry: false }))
      return

    return { collection: candidate.packageName, name: candidate.name, source }
  }

  return collections
    .flatMap(({ skillCandidates }) => skillCandidates)
    .map(_resolveEnabledSkill)
    .filter(item => item !== undefined)
}

/**
 * 通过声明式规则表展开单个集合的扫描根入口（无循环内 `if` 分叉）。
 *
 * @param directory - 集合目录绝对路径。
 * @param packageName - 集合包标识。
 * @param hasTests - 是否采集集合测试目录。
 * @param hasPlugin - 是否采集集合子插件目录。
 * @returns 当前集合命中的扫描根列表。
 */
export function resolveCollectionRoots(directory: string, packageName: string, hasTests: boolean, hasPlugin: boolean) {
  const specs: readonly { readonly enabled: boolean, readonly area: 'collection-docs' | 'collection-tests' | 'collection-plugin', readonly subDir: string }[] = [
    { enabled: true, area: 'collection-docs', subDir: 'docs' },
    { enabled: hasTests, area: 'collection-tests', subDir: 'tests' },
    { enabled: hasPlugin, area: 'collection-plugin', subDir: 'plugin' },
  ]
  return specs
    .filter(({ enabled }) => enabled)
    .map(({ area, subDir }) => ({ area, collection: packageName, rootDir: join(directory, subDir) }))
}
```

**避免**（`for` 嵌套 `for`、循环内堆砌多个 `if ... continue`、以及 `if` 内嵌套 `if`，导致缩进层级与认知复杂度飙升）：

```ts
export function collectEnabledSkills(collections: readonly CollectionItem[]) {
  const result = []
  for (const { directory, packageName, skill } of collections) {
    for (const [name, config] of Object.entries(skill)) {
      if (!config.enabled)
        continue

      const source = join(directory, name)
      const info = lstatSync(source, { throwIfNoEntry: false })
      if (info) {
        if (info.isDirectory() && lstatSync(join(source, 'SKILL.md'), { throwIfNoEntry: false }))
          result.push({ collection: packageName, name, source })
      }
    }
  }
  return result
}
```
