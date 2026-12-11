# 克制函数拆分与禁止一次性微小辅助函数规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本源码中的模块顶层函数、组合式函数内部函数与类私有方法拆分决策。

## 核心规则

1. **禁止为单次调用的简短逻辑拆分独立函数**：若一段逻辑在当前作用域内**仅被调用 1 次**，且逻辑本身简短直观（如单次条件判定、单次字段校验、单步配置读取或简单数据转换），应直接内联在当前主流程函数中，禁止为了“拆小”或“给几行代码命名”而将其抽成独立辅助函数，防止模块随需求演进产生大量一次性碎片函数、破坏顺序阅读流。
2. **以清晰命名与提前返回替代碎片函数**：逻辑保留在主流程内时，依靠语义明确的局部常量名与卫语句（Early Return / Guard Clause）保持可读性，不借由拆出一次性薄包装函数来充当注释，亦遵循 `format-and-prohibitions.md` 保持函数体内部零注释。
3. **仅在具备明确工程价值时拆分独立函数**：满足以下任一条件时，才允许或应当拆分为独立命名函数：
   - **真实复用（≥ 2 处调用）**：同一逻辑在当前文件或流程中被复用 2 次及以上；
   - **对象属性复杂回调提取**：满足 `object-callback-flattening.md` 要求，需将对象字面量属性内的复杂回调提取为命名函数；
   - **自递归或独立阶段边界**：逻辑本身需要递归调用、需对外导出，或属于可独立成章的完整业务阶段（拆出后能显著消除深层嵌套或降低圈复杂度，而非几行薄封装）。

## 正误对照示例

**推荐**（仅调用一次的配置读取、开关判定与字段校验直接内聚在主流程中，结构紧凑、自上而下顺畅阅读）：

```ts
/**
 * 扫描源码根目录下当前构建模式启用的全部集合。
 *
 * @param sourceDir - 集合源码根目录。
 * @param mode - 当前构建模式。
 * @returns 已启用的集合目录与配置清单。
 */
export async function scanEnabledCollections(sourceDir: string, mode: string) {
  const names = readdirSync(sourceDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort()

  const loaded = await Promise.all(names.map(async (name) => {
    const directory = join(sourceDir, name)
    const configPath = join(directory, 'collection.config.ts')
    if (!lstatSync(configPath, { throwIfNoEntry: false })?.isFile())
      throw new Error(`缺少集合配置：${configPath}`)

    const { default: config } = await import(pathToFileURL(configPath).href)
    const enabled = Boolean(typeof config.enabled === 'function' ? config.enabled(mode) : config.enabled)
    if (!enabled)
      return

    return { directory, config }
  }))

  return loaded.filter(item => item !== undefined)
}
```

**避免**（将仅调用一次的几行逻辑拆成多个一次性辅助函数，造成函数数量膨胀与阅读来回跳转）：

```ts
function isCollectionEnabled(config: CollectionOption, mode: string) {
  return Boolean(typeof config.enabled === 'function' ? config.enabled(mode) : config.enabled)
}

async function readSingleCollection(sourceDir: string, name: string, mode: string) {
  const directory = join(sourceDir, name)
  const configPath = join(directory, 'collection.config.ts')
  if (!lstatSync(configPath, { throwIfNoEntry: false })?.isFile())
    throw new Error(`缺少集合配置：${configPath}`)

  const { default: config } = await import(pathToFileURL(configPath).href)
  if (!isCollectionEnabled(config, mode))
    return

  return { directory, config }
}

export async function scanEnabledCollections(sourceDir: string, mode: string) {
  const names = readdirSync(sourceDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort()

  const loaded = await Promise.all(names.map(name => readSingleCollection(sourceDir, name, mode)))
  return loaded.filter(item => item !== undefined)
}
```
