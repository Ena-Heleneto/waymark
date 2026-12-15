# 组合式函数解构调用规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本业务与工程源码中调用组合式函数（`useXxx()`）的引用方代码（不适用于测试文件与生成产物）。

## 核心规则

1. **调用组合式函数一律采用对象解构形式**：获取组合式函数返回的资源时，统一在首次具备必需入参的宿主代码块顶部（见 `composable-top-level-declaration.md`）使用对象解构赋值（`const { ... } = useXxx()` 或异步 `const { ... } = await useXxx(...)`），仅按需解构当前作用域实际消费的状态与方法。
2. **禁止整包接收后再通过实例属性点取**：严禁将组合式函数返回值先赋值给一个整体实例变量，再以 `instance.xxx` 形式反复点取属性或方法（如 `const filter = useOrderFilter(); filter.setKeyword(...)`）。整包接收会掩盖调用方实际消费的成员清单，弱化与 `composable-minimal-return.md`（最小返回面）的双向可见性。
3. **同名冲突使用解构别名**：若同一作用域内调用多个组合式函数导致解构键名冲突，使用标准解构重命名语法（`const { keyword: orderKeyword, reset: resetOrder } = useOrderFilter()`），不退回整包实例点取写法。
4. **整包转发场景仍显式解构再组装**：若调用方确需将组合式函数产出冻结或转发给下游多个消费方，仍先在对应作用域顶部显式解构出全部业务键名再组装转发（如 `const { skills, docs, tests, plugins } = await useSourceScanner(config.mode, config.root)`），使消费契约在调用处一目了然，不为此篡改组合式函数原有返回结构。
5. **Vue 响应式解构提示**：组合式函数内部应以 `ref` / `computed` 属性对象形式返回状态，确保调用方直接解构后仍保持响应式；若对接外部返回 `reactive` 对象的 Pinia store，则配合 `storeToRefs(store)` 解构状态并直接解构动作方法。

## 正误对照示例

**推荐**（在作用域顶部按需对象解构调用，同名冲突用解构别名，异步组合式函数直接 `await` 解构）：

```ts
const { keyword, setKeyword } = useOrderFilter()
const { keyword: archiveKeyword, reset: resetArchive } = useArchiveFilter()
const { skills, docs, tests, plugins } = await useSourceScanner(config.mode, config.root)
```

**避免**（将组合式函数返回值整包存入实例变量再通过点语法反复访问）：

```ts
const orderFilter = useOrderFilter()
orderFilter.setKeyword('pending')
console.log(orderFilter.keyword.value)

const scanner = await useSourceScanner(config.mode, config.root)
const snapshot = Object.freeze(scanner)
```
