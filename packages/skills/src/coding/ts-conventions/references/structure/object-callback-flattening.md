# 对象回调复杂度与平铺组装规则

## 适用范围

适用于所有包含对象字面量回调属性的 TypeScript / JavaScript / Vue 脚本代码，包括配置对象、映射表、插件选项与包装器入参对象。

## 简短回调与复杂逻辑的客观判准

- **简短回调（允许直接内联在对象属性中）**：单表达式且无条件分支的纯委托或简单取值回调，例如 `enabled: mode => mode === 'development'`、`getKey: item => item.id`。
- **复杂逻辑（禁止直接内联在对象属性中）**：满足以下任一特征即视为复杂逻辑：
  - 包含多条语句的代码块（`{ ... }`）；
  - 包含条件分支（`if`、`switch`、多层三元）或循环；
  - 包含异步流程（`async`/`await`、`Promise` 链）或异常处理（`try`/`catch`）；
  - 承载独立的业务规则、数据转换或校验逻辑。

## 核心规则

1. **对象属性中仅允许简短回调**：不得在对象字面量的属性值位置堆砌多行复杂回调函数。
2. **普通文件（非默认导出包装器文件）**：对象属性中出现复杂回调逻辑时，须将逻辑提取为外部独立的命名 `function`（并为其书写多行中文 TSDoc），对象属性中仅传递函数引用。
3. **默认导出包装器文件**：为同时遵守默认导出外部零声明约束，若包装器传入的对象属性出现复杂回调逻辑：
   - **包装器支持回调函数参数时**：将对象参数形态改为**回调函数组装并返回对象**，把复杂逻辑以命名函数与状态的形式平铺在包装器函数体内部（类组合式函数写法），在返回对象中引用这些内部函数；
   - **第三方包装器仅支持纯对象、不支持回调函数参数时**：将复杂回调函数拆到独立的业务/工具模块文件，再通过 `import` 引入并在配置对象中传引用，保持默认导出外部无本地声明。

## 正误对照示例

**推荐（普通文件）**（将复杂逻辑提取为独立命名函数，对象中只传引用）：

```ts
/**
 * 判断集合在当前构建模式下是否启用。
 *
 * @param mode - 当前构建模式。
 * @returns 仅在开发或发布模式下返回 true。
 */
function isCollectionEnabled(mode: string) {
  if (mode === 'development')
    return true

  return mode === 'release'
}

/**
 * 集合构建规则配置项。
 */
export const collectionRule = {
  enabled: isCollectionEnabled,
}
```

**推荐（默认导出包装器文件）**（改为回调函数组装返回对象，将复杂逻辑平铺在包装器函数体内）：

```ts
export default defineCollectionConfig(() => {
  /**
   * 判断集合在当前构建模式下是否启用。
   *
   * @param mode - 当前构建模式。
   * @returns 仅在开发或发布模式下返回 true。
   */
  function isCollectionEnabled(mode: string) {
    if (mode === 'development')
      return true

    return mode === 'release'
  }

  return {
    packageName: 'coding',
    enabled: isCollectionEnabled,
  }
})
```

**避免**（在对象属性中直接内联多行带分支的复杂回调函数）：

```ts
export default defineCollectionConfig({
  packageName: 'coding',
  enabled: (mode: string) => {
    if (mode === 'development')
      return true

    return mode === 'release'
  },
})
```
