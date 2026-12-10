---
name: nuxt-conventions
description: 编写或修改 Vue/Nuxt 应用逻辑、响应式状态（ref/reactive/computed）、composables、Pinia 或 watch/watchEffect 时使用。不适用于纯样式布局或非 Vue/Nuxt 脚本。
---

# Nuxt 应用开发规范

本技能是 Nuxt 与 Vue 应用逻辑层的入口编排文件，适用于所有目标 Vue/Nuxt 项目的业务与状态逻辑代码。

## 编排流程

1. 识别本次新增或修改涉及的 Nuxt/Vue 开发场景。
2. 依据下方规则路由表，先读取所有命中的规则文件，再开始编写或重构代码。
3. 完成编辑后，对照命中的规则文件逐项自检。

## 规则路由表

| 开发场景                                                                                          | 必读规则文件                                                              |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 新增或调整 `ref`、`reactive`、`computed`、`v-model`、`props`/`emits`、composables 或 Pinia 状态流 | [声明式响应式数据流规则](references/reactivity/declarative-reactivity.md) |
| 准备新增、保留或修改 `watch`、`watchEffect`、`watchPostEffect`、`watchSyncEffect`                 | [默认禁用 Vue Watcher 规则](references/reactivity/no-watchers.md)         |
