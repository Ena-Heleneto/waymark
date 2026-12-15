# 优先路径别名与显式基准路径规则（避免相对路径）

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本业务与工程源码中的静态模块导入（`import`）、动态模块加载（`import()`）以及运行时文件系统路径定位。

## 核心规则

1. **模块导入优先使用项目配置的路径别名**：凡目标项目在 `package.json`（`imports` 子路径导入，如 `#utils/*`、`#build/*`、`#src/*`）或 `tsconfig.json` / 构建工具（`paths` / `alias`，如 `@/*`、`~/*`）中配置了路径别名，模块导入一律优先使用对应路径别名，避免书写 `./` 与 `../` 相对导入（尤其是跨层级回退 `../`、`../../`），降低文件迁移与目录重构时的路径耦合。
2. **运行时文件与目录定位避免相对当前模块物理位置**：禁止通过 `new URL('./...', import.meta.url)`、`new URL('../../...', import.meta.url)`、`resolve(__dirname, '../...')` 等强依赖当前文件所在深度的相对路径拼接目标目录或资源文件。统一改用以下稳定锚点：
   - **显式传入的基准根目录**：定位被扫描或被处理的外部工作区、源码目录与产物目录时，基于函数或配置传入的基准路径（如 `root`、`sourceDir`、`workspaceDir`）通过 `join(root, '...')` 拼接；
   - **基于包根别名的解析**：定位当前包自身内置资源或子模块目录（需独立于调用方工作目录）时，通过 `dirname(fileURLToPath(import.meta.resolve('#package.json')))` 等基于包路径别名的解析结果获取稳定包根锚点，再向下 `join(packageDir, '...')` 定位目标目录。
3. **明确兜底豁免边界**：仅当目标项目尚未配置任何路径别名，或目标文件不在任何已配置的路径别名/包根映射范围内时，才允许回退使用相对路径，并应尽量限制在同目录范围，避免深层跨目录回退。

## 正误对照示例

**推荐**（静态导入使用路径别名，运行时包内目录基于 `import.meta.resolve('#package.json')` 锚定，外部工作区目录基于显式 `root` 拼接）：

```ts
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import readSourceTree from '#build/utils/use-source-scanner/read-source-tree'

/**
 * 解析当前包内置目录与外部扫描目标目录的绝对路径。
 *
 * @param root - 外部传入的扫描根目录。
 * @returns 包含文档目录、内置子插件目录与处理模块目录的路径集合。
 */
export function resolveScannerPaths(root: string) {
  const packageDir = dirname(fileURLToPath(import.meta.resolve('#package.json')))
  const docsDir = join(root, 'docs')
  const subPluginsDir = join(packageDir, 'build/engine/sub-plugins')
  const moduleDir = join(packageDir, 'build/utils/use-source-scanner/module')

  return { docsDir, subPluginsDir, moduleDir, readSourceTree }
}
```

**避免**（在已配置路径别名的项目中继续使用 `./` 相对导入，或通过 `new URL('./...', import.meta.url)` / `new URL('../../...', import.meta.url)` 强绑定当前文件的目录深度）：

```ts
import { fileURLToPath } from 'node:url'
import readSourceTree from './read-source-tree.ts'

export function resolveScannerPaths() {
  const subPluginsDir = fileURLToPath(new URL('../../engine/sub-plugins', import.meta.url))
  const moduleDir = fileURLToPath(new URL('./module', import.meta.url))

  return { subPluginsDir, moduleDir, readSourceTree }
}
```
