# Vue `<script setup>` 注释规则

## 适用场景

适用于 Vue 单文件组件（SFC）中 `<script setup>` 块内的脚本代码。

## 注释位置规则

1. **`<script setup>` 顶层声明正上方写多行中文 TSDoc**：凡本次新增或语义变化的顶层状态与方法声明，均在声明正上方书写准确的多行中文 TSDoc，包括：
   - `ref`、`reactive`、`computed`、常量与变量；
   - `defineProps`、`defineEmits`、`defineModel` 赋值的顶层声明；
   - 顶层函数、事件处理函数与异步动作函数；
   - 顶层局部 `interface`、`type`、`enum`（遵循 `functions-and-types.md`，内部成员不写注释，`interface` 与对象字面量形态 `type` 使用简短标题 + `@property` 说明）。
2. **函数体与对象内部不写注释**：顶层函数体与配置对象字面量内部均保持零注释。
3. **纯对象形态宏调用不写注释**：未赋值给顶层变量、仅传纯配置对象的宏调用（如 `definePageMeta({ layout: 'default' })`）不写注释。

## 正误对照示例

**推荐**（`<script setup>` 顶层状态与函数正上方写多行中文 TSDoc，函数体内部零注释）：

```ts
/**
 * 当前展示的筛选关键字。
 */
const keyword = ref('')

/**
 * 根据关键字派生当前可见的表格行。
 */
const visibleRows = computed(() =>
  rawRows.value.filter(row => row.title.includes(keyword.value)),
)

/**
 * 提交筛选条件并触发列表刷新。
 */
function handleSearch() {
  emit('search', keyword.value.trim())
}
```

**避免**（在函数体内部写过程注释或局部变量注释）：

```ts
function handleSearch() {
  // 去掉首尾空白再派发事件
  const normalized = keyword.value.trim()
  emit('search', normalized)
}
```
