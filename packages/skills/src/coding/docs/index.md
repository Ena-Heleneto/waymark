---
title: Coding 编码规范集合
description: 面向业务与工程源码的 TypeScript、Nuxt、样式与 Shell 领域编码规范集合。
---

## 适用范围

`coding` 集合按技术栈前提与编辑触点拆分为四项高内聚领域技能，面向任意目标项目的业务与工程源码，不适用于测试文件、夹具或构建生成产物。

## 包含技能

:::card-group
::card{title="ts-conventions" to="/skills/coding/ts-conventions"}
TypeScript、JavaScript 与 Vue 脚本的中文 TSDoc 注释位置与代码结构组织规范（23 项规则）。
::

::card{title="nuxt-conventions" to="/skills/coding/nuxt-conventions"}
Vue / Nuxt 应用逻辑层的声明式响应式数据流与默认禁用 Watcher 规范（2 项规则）。
::

::card{title="nuxt-ui-styling" to="/skills/coding/nuxt-ui-styling"}
Nuxt UI `ui` 样式节点查阅、`tw:` 前缀、UnoCSS 属性化写法与产物 CSS 生效核验规范（5 项规则）。
::

::card{title="shell-conventions" to="/skills/coding/shell-conventions"}
Bash / Shell 业务与工程脚本的阶段分块、函数编排与中文注释规范（3 项规则）。
::
:::

## 使用方式

1. 参考 [Skills 技能文档](/skills) 完成一键安装。
2. 编码助手在编辑对应技术栈文件时自动命中领域技能，先读取技能入口 `SKILL.md` 中的规则路由表，再按需查阅 `references/` 下的独立规则文件。
3. 编辑完成后对照命中的规则与项目 Linter / 类型检查逐项自检。
