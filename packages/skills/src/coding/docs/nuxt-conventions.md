---
title: nuxt-conventions
description: Vue 与 Nuxt 应用逻辑层的声明式响应式数据流与 Watcher 约束规范。
---

## 适用范围

编写或修改 Vue / Nuxt 应用逻辑、响应式状态（`ref`、`reactive`、`computed`）、composables、Pinia 或 `watch` / `watchEffect` 时使用。

::note
本技能不适用于纯样式布局调整或非 Vue / Nuxt 脚本文件。
::

## 核心规则索引

| 规则主题 | 规则文件 | 关注重点 |
| --- | --- | --- |
| 声明式响应式数据流 | `reactivity/declarative-reactivity.md` | 优先通过 `computed`、单向数据流与事件回调表达状态派生与同步 |
| 默认禁用 Watcher | `reactivity/no-watchers.md` | 默认不新增 `watch` / `watchEffect`，明确例外边界与声明式重构方式 |

## 使用方式

触发技能后，根据本次涉及的响应式状态或副作用场景查阅对应规则文件，完成编辑后自检是否存在可替换为声明式派生的 watcher。
