# 克制函数拆分与禁止一次性微小辅助函数规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本源码中的模块顶层函数、组合式函数内部函数与类私有方法拆分决策。

## 核心规则

1. **严禁薄包装函数与二层套娃拆小函数**：严禁在同文件内为了“拆小”“给几行代码命名”或“表面消除嵌套链”而拆出以下一次性碎片函数：
   - **单行逻辑 / 薄包装函数**（函数体仅 1 条语句或简单包一层转换/调用）；
   - **二层及以上套娃子函数**（在某个单次调用的阶段函数内部，又继续往下拆出只调用 1 次的子辅助函数，造成多层阅读跳转）。
2. **严禁为躲避函数限制或复杂度门禁而新建无归属的碎文件**：新增独立模块文件必须具备**明确的工程架构归属**（如独立可复用基础能力、公共工具模块、符合统一扩展协议的插件/子模块）。严禁把主流程的几个内部步骤撕成一堆 15~25 行的无归属孤儿文件扔在目录里。
3. **同文件内允许声明私有内部函数的边界（服从 ESLint 认知复杂度门禁）**：仅当满足以下任一条件时，才允许在当前文件或组合式函数第一层声明具名内部函数：
   - **真实复用（≥ 2 处调用）**：同一逻辑在当前文件内被复用 2 次及以上；
   - **自递归**：函数自身需要递归调用（如目录树递归遍历与拍平）；
   - **对象属性复杂回调提取**：满足 `object-callback-flattening.md`，将对象属性内的复杂回调提取为具名函数；
   - **主流程顶层平级阶段（服从 ESLint 复杂度与链式回调约束）**：当主流程因 ESLint 认知复杂度门禁（如 `sonarjs/cognitive-complexity <= 15`）或高阶 `.map(fn)` 多步 I/O 回调约束必须拆分时，允许在主函数**第一层**保留极少数平级、高内聚的顶层主阶段函数，且每个阶段函数内部一次写完、禁止继续套娃拆出单次子函数。

## 正误对照示例

**推荐**（仅在第一层保留 1 个承担多步磁盘 I/O 与校验的顶层阶段函数 `_loadCollection`，其内部单行开关判断直接内联，不拆薄包装也不二层套娃）：

```ts
/**
 * 扫描源码根目录下当前构建模式启用的全部集合。
 *
 * @param sourceDir - 集合源码根目录。
 * @param mode - 当前构建模式。
 * @returns 已启用的集合目录与配置清单。
 */
export async function scanEnabledCollections(sourceDir: string, mode: string) {
  /**
   * 加载单个候选集合配置并判定当前构建模式是否启用。
   *
   * @param name - 集合目录名。
   * @returns 已启用的集合目录与配置；未启用时返回 `undefined`。
   */
  async function _loadCollection(name: string) {
    const directory = join(sourceDir, name)
    const configPath = join(directory, 'collection.config.ts')
    if (!lstatSync(configPath, { throwIfNoEntry: false })?.isFile())
      throw new Error(`缺少集合配置：${configPath}`)

    const { default: config } = await import(pathToFileURL(configPath).href)
    const enabled = Boolean(typeof config.enabled === 'function' ? config.enabled(mode) : config.enabled)
    if (!enabled)
      return

    return { directory, config }
  }

  const names = readdirSync(sourceDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort()
  const tasks = names.map(_loadCollection)
  const loaded = await Promise.all(tasks)
  return loaded.filter(item => item !== undefined)
}
```

**避免**（为单行判断拆出薄包装函数，并在阶段函数内部二层套娃继续切碎）：

```ts
function hasConfigFile(configPath: string) {
  return Boolean(lstatSync(configPath, { throwIfNoEntry: false })?.isFile())
}

function isCollectionEnabled(config: CollectionOption, mode: string) {
  return Boolean(typeof config.enabled === 'function' ? config.enabled(mode) : config.enabled)
}

export async function scanEnabledCollections(sourceDir: string, mode: string) {
  async function _loadCollection(name: string) {
    const directory = join(sourceDir, name)
    const configPath = join(directory, 'collection.config.ts')
    if (!hasConfigFile(configPath))
      throw new Error(`缺少集合配置：${configPath}`)

    const { default: config } = await import(pathToFileURL(configPath).href)
    if (!isCollectionEnabled(config, mode))
      return

    return { directory, config }
  }

  const names = readdirSync(sourceDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort()
  const tasks = names.map(_loadCollection)
  const loaded = await Promise.all(tasks)
  return loaded.filter(item => item !== undefined)
}
```
