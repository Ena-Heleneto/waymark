# 链式操作回调简洁写法规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本业务与工程源码中针对数组或集合的链式高阶函数调用（如 `.filter(...).map(...).flatMap(...).reduce(...)` 等管道链）。

## 核心规则

1. **链式操作回调仅限单表达式简写返回或已有函数引用**：在链式高阶函数调用中，每个步骤的回调函数**仅允许使用单表达式隐式返回的箭头函数**（Expression-bodied Arrow Function，如 `entry => entry.isFile()`、`item => item.name`、`({ name, source }) => ({ name, source })`），或直接传入已有命名函数引用（如 `.map(loadEnabledCollection)`）。
2. **禁止在链式调用中内联块级大函数体**：严禁在链式调用的任一回调内书写带花括号 `{ ... }` 的多语句代码块、多步局部声明、条件早退（如 `if (...) return []`）或混合校验与 I/O 逻辑。块级回调体嵌在链式管道中会拉长缩进层级、打断自上而下的阅读流并掩盖分支语义。
3. **复杂集合处理采用“拍平 + 顶层平级单项函数”或表驱动**：当集合遍历包含多步字段校验、文件系统访问或条件分支时，**禁止回退为 `for` 套 `for` 或 `for` 内堆砌 `if ... continue`**（见 `flatten-control-flow.md`），也**禁止为此新建无归属碎文件或拆出单行薄函数**（见 `avoid-single-use-helpers.md`）：
   - 外层通过单表达式 `.flatMap()` 与 `.filter()` 拍平数据并前置过滤；
   - 单元素的多步校验逻辑收束为主流程第一层的单个平级具名函数（函数内仅含单层卫语句早退 `if (...) return`，无循环嵌套且禁止二次套娃拆子函数），外层通过 `.map(_resolveItem).filter(item => item !== undefined)` 串联；
   - 同一主体上的多条件条目组装改用表驱动或分项过滤后 `.concat()`。
4. **与克制函数拆分规则衔接**：严禁为了保住链式写法而拆出单行薄包装函数、二层套娃小函数或无归属碎文件。

## 正误对照示例

**推荐**（简单转换保持单表达式箭头函数链式调用；含多步校验与 I/O 的逻辑先拍平预过滤，再交由扁平单项函数处理）：

```ts
/**
 * 收集目录下全部 TypeScript 文件名并按字典序返回。
 *
 * @param targetDir - 目标目录绝对路径。
 * @returns 已排序的文件名列表。
 */
export function listTypeScriptFiles(targetDir: string) {
  return readdirSync(targetDir, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.ts'))
    .map(entry => entry.name)
    .sort()
}

/**
 * 提取已启用且磁盘上存在正文文件的技能清单（集合加载阶段已前置塑形 `skillCandidates`，多步磁盘校验收束为顶层平级函数）。
 *
 * @param collections - 已启用的集合清单。
 * @param collections[].skillCandidates - 当前集合下已启用的技能候选项列表。
 * @returns 通过存在性校验的技能条目列表。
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
```

**避免**（在链式 `.filter(...).flatMap(...)` 中内联带 `{ ... }` 的多步块级函数体，并通过返回 `[]` / `[{ ... }]` 模拟条件分支）：

```ts
const enabledSkills = collections.flatMap(({ directory, packageName, skill }) =>
  Object.entries(skill)
    .filter(([, { enabled }]) => enabled)
    .flatMap(([name, config]) => {
      const source = join(directory, name)
      const info = lstatSync(source, { throwIfNoEntry: false })
      if (!info)
        return []
      if (info.isSymbolicLink())
        return [{ collection: packageName, name, source, config }]
      if (!info.isDirectory() || !lstatSync(join(source, 'SKILL.md'), { throwIfNoEntry: false }))
        return []

      return [{ collection: packageName, name, source, config }]
    }))
```
