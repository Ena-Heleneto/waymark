# 变更后及时清理无用旧代码与死代码规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本源码与工程模块的新增、修改、迁移与重构场景（不适用于测试夹具或生成产物）。

## 核心规则

1. **同一变更内彻底清理无用旧代码**：每次修改或重构逻辑后，必须在本次改动收尾前将因变更而失去引用或已被替代的旧代码一并清理干净，严禁出于“先留着以防万一”或“以后再删”而把死代码残留在代码库中。
2. **必须核查并清理的残留范围**：
   - **未使用的局部与模块级声明**：不再被引用的变量、常量、函数参数、私有辅助函数、`interface` / `type` 定义及 `import` / `import type` 语句；
   - **过时的分支与逻辑**：重构后永不命中的条件分支、已被上层/下层替代的兜底路径、已失效的注释与过期 TODO；
   - **废弃的整份模块文件**：当某个独立工具文件或旧实现已被新模块完全替代且仓库内无任何有效引用时，在同次变更中直接移除（仅当用户或任务明确要求延迟清理时留痕说明）。
3. **清理后必做双重闭环核验**：
   - 执行全局引用搜索（如 `grep`）确认待删符号或文件在仓库内零残余调用；
   - 执行 ESLint（含 `unused-imports/no-unused-vars`、`--max-warnings=0`）与 TypeScript 类型检查（`tsc --noEmit`），确保清理后零未定义引用、零未使用警告。

## 正误对照示例

**推荐**（将职责下沉至 `readSourceTree` 后，立即删除已无用的旧包装函数、冗余类型与多余导入）：

```ts
import readSourceTree from '#build/utils/use-source-scanner/read-source-tree'

const _rawEntries = _scanRoots.flatMap(readSourceTree)
const _entries = sanitizeEntries(_rawEntries, _enabledSkills)
```

**避免**（新实现已上线却仍保留废弃的旧辅助函数、冗余接口或未使用的导入语句）：

```ts
import type { OldUnusedOption } from '#utils/define-collection-handle'
import readSourceTree from '#build/utils/use-source-scanner/read-source-tree'

interface ScanRoot { readonly area: string, readonly rootDir: string }

function _legacyReadRootEntries(rootDir: string) {
  return readSourceTree(rootDir)
}

const _rawEntries = _scanRoots.flatMap(readSourceTree)
const _entries = sanitizeEntries(_rawEntries, _enabledSkills)
```
