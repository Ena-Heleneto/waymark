# 组合式函数顶层声明调用与契约稳定规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本源码中调用组合式函数（`useXxx()` / `async function useXxx(...)`）的 Vue `<script setup>`、包装器回调、插件工厂函数与主流程函数（不适用于测试文件与生成产物）。

## 核心规则

1. **在首次具备入参的宿主代码块顶部声明解构**：
   - **同步且入参已就绪的组合式函数**：必须直接声明在宿主代码块（组件 `<script setup>`、插件工厂、包装器回调或主函数）的**顶部初始化区**，采用 `const { ... } = useXxx()` 解构调用；
   - **异步或依赖运行时入参的组合式函数**：允许组合式函数自身声明为 `async function useXxx(...)`，在**首次具备必需入参的 `async` 宿主函数或钩子体顶部第一行**使用 `const { ... } = await useXxx(...)` 解构调用。
2. **严禁在参数已就绪后继续下沉嵌套调用**：禁止在已经持有必需参数的作用域中，将 `useXxx()` 下沉包裹到更深层的内部回调、事件分支、`if`/`for` 代码块或无关子函数体内调用；在 Vue/Nuxt 场景下尤为禁止，以免丢失组合式运行时上下文或触发重复实例化。
3. **坚持返回契约稳定，禁止为凑顶层调用强行改写返回结构**：组合式函数应直接返回调用方真正消费的业务资源（并可通过 `Object.freeze` / `readonly` 保证只读不可变）。**严禁**为了把异步或带参组合式函数强行提到更外层同步函数顶部，而篡改其原本的返回契约或硬塞额外的 `scan()`、`run()`、`getSnapshot()` 等控制包装返回值。
4. **与解构调用及最小返回面规则协同**：顶层声明同时遵守 `composable-destructuring.md`（一律对象解构提取）与 `composable-minimal-return.md`（仅按需暴露业务资源）。

## 正误对照示例

**推荐**（同步无延迟入参的组合式函数放在外层顶部；异步带参组合式函数保持干净返回契约，在首次获得入参的 `async` 钩子顶部第一行 `await` 解构）：

```ts
export default function useOrderPage() {
  const { keyword, setKeyword } = useOrderFilter()

  /**
   * 更新当前订单筛选条件。
   *
   * @param next - 新的筛选词。
   */
  function applyFilter(next: string) {
    setKeyword(next)
  }

  return { keyword, applyFilter }
}

export default function vitePluginEngine(): Plugin {
  /**
   * 缓存当前构建冻结后的只读扫描快照。
   */
  let _snapshot: Awaited<ReturnType<typeof useSourceScanner>> | undefined

  /**
   * 在配置解析钩子顶部直接 `await` 解构异步组合式函数，不篡改其返回契约。
   *
   * @param config - Vite 已解析的顶层构建配置。
   */
  async function configResolved(config: ResolvedConfig) {
    const { skills, docs, tests, plugins } = await useSourceScanner(config.mode, config.root)
    _snapshot = Object.freeze({ skills, docs, tests, plugins })
  }

  return { name: 'vite-plugin-engine', apply: 'build', configResolved }
}
```

**避免**（参数已就绪却把同步 `useXxx()` 埋进事件回调/条件分支，或为了把异步组合式函数硬拉到外层同步顶部而强行改写其返回契约、塞入额外的 `scan()` / `getSnapshot()` 返回值）：

```ts
export default function useOrderPage() {
  function applyFilter(next: string) {
    const { setKeyword } = useOrderFilter()
    setKeyword(next)
  }

  return { applyFilter }
}

export default function vitePluginEngine(): Plugin {
  const { scan, getSnapshot } = useSourceScanner()

  async function configResolved(config: ResolvedConfig) {
    await scan(config.mode, config.root)
  }

  return { name: 'vite-plugin-engine', apply: 'build', api: { getSnapshot }, configResolved }
}
```
