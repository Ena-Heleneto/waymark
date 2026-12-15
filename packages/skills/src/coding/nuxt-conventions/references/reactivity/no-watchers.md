# 默认禁用 Vue Watcher 规则

## 适用范围

适用于所有目标项目中的 Vue 与 Nuxt 响应式代码。

## 核心规则

默认禁止新增任何基于 Vue watcher 的副作用代码，避免新增：

- `watch`
- `watchEffect`
- `watchPostEffect`
- `watchSyncEffect`

## 允许的例外

仅在满足以下任一条件时，才允许新增 Vue watcher：

- 用户明确要求使用 watcher。
- 确实不存在实用的声明式替代方案（例如对接非响应式的外部 DOM 实例或第三方订阅源）。

在例外情况下新增 watcher，必须同时遵守：

- 说明为何 `computed`、`props`/`emits`、模板绑定或显式动作函数无法满足当前场景。
- 保持 watcher 职责窄而局部，只处理单一外部同步目标。
- 禁止在 watcher 回调中顺带修改无关状态。
- 若注册了定时器、事件监听或外部订阅，必须通过 `onCleanup` 或组件卸载钩子完整清理资源。

## 修改既有 Watcher 代码的重构方向

修改包含旧 watcher 的前端代码时，优先按对应场景替换：

- **监听源状态后写入派生 `ref`**：改为 `computed`。
- **监听标志位变化后再发请求或提交**：改为由用户交互直接调用的显式事件/动作函数。
- **通过 watcher 手动同步 `props` 与本地输入值**：改为 `v-model` / `defineModel`。
- **多个组件重复监听同类状态**：收敛到共享 composable 中统一暴露状态与方法。

## 正误对照示例

**推荐**（由用户动作显式触发查询，无需 watcher 监听状态变化）：

```ts
/**
 * 按当前筛选关键字发起列表查询。
 */
async function handleSearch() {
  items.value = await fetchItems(keyword.value)
}
```

**避免**（使用 `watch` 监听源状态并镜像写入另一份状态）：

```ts
watch([items, keyword], () => {
  filteredItems.value = items.value.filter(item => item.name.includes(keyword.value))
})
```
