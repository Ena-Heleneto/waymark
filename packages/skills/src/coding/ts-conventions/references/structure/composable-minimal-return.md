# 组合式函数最小返回面与按需暴露规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本源码中的组合式函数（`useXxx`）及同构状态工厂函数的返回值设计（不适用于测试文件与生成产物）。

## 核心规则

1. **按需暴露，坚持最小返回面（Minimal Return Surface）**：组合式函数的 `return { ... }` **仅暴露外部调用方当前实际消费的状态、派生值与操作方法**，对外接口保持最小且职责单一。
2. **禁止全量透出内部过程与中间产物**：严禁出于“以后可能用到”或“把顶层声明全部导出去”的惯性，将以下内容放入 `return`：
   - 仅在组合式函数内部参与计算、缓存、校验或流程中转的局部状态、中间集合与临时上下文对象；
   - 调用方已经自行持有或作为入参传入的基础参数（如 `mode`、`root`、`options`），除非外部确实需要消费经转换后的派生形态；
   - 仅供当前组合式函数内部编排使用的辅助函数。
3. **按需增量扩展与及时收敛**：仅当外部调用方出现明确消费诉求时，再将对应成员纳入 `return` 并去除内部下划线前缀；当某项返回值不再被任何引用方使用时，及时从 `return` 移除并收归内部（参见 `internal-member-identifiers.md`）。
4. **与单行紧凑写法协同**：精简后的返回对象遵循 `compact-object-literal.md`，采用单行对象字面量属性简写返回（如 `return { skills, docs, tests, plugins }`）。

## 正误对照示例

**推荐**（仅暴露外部调用方实际消费的最终产物，内部中间状态与辅助函数全部加 `_` 前缀收拢在闭包内）：

```ts
export default async function useSourceScanner(mode: string, root: string) {
  /**
   * 本次扫描对应的源码根目录路径。
   */
  const _sourceDir = join(root, 'src')

  /**
   * 仅在内部流水线阶段流转的平面目录条目清单。
   */
  const _entries = await _scanEntries(mode, _sourceDir)

  /**
   * 供下游构建插件消费的最终产物集合。
   */
  const { skills, docs, tests, plugins } = _collectArtifacts(_entries)

  return { skills, docs, tests, plugins }
}
```

**避免**（将入参、内部路径、中间平面条目与内部辅助函数一股脑全部塞进 `return`，导致对外契约臃肿且泄漏实现细节）：

```ts
export default async function useSourceScanner(mode: string, root: string) {
  const sourceDir = join(root, 'src')
  const entries = await scanEntries(mode, sourceDir)
  const { skills, docs, tests, plugins } = collectArtifacts(entries)

  return { mode, root, sourceDir, entries, scanEntries, skills, docs, tests, plugins }
}
```
