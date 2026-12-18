---
title: nuxt-ui-styling
description: "Nuxt UI、Tailwind CSS（tw: 前缀）与 UnoCSS 属性化语法的模板样式与核验规范。"
---

## 适用范围

编写或修改采用 Nuxt UI、Tailwind CSS（如 `tw:` 前缀）与 UnoCSS 属性化语法的 Vue / Nuxt 模板样式时使用。

::note
本技能不适用于纯 TypeScript / JavaScript 脚本逻辑；涉及组件样式配置与前缀时以目标项目自身配置为准。
::

## 核心规则索引

| 规则主题 | 规则文件 | 关注重点 |
| --- | --- | --- |
| Nuxt UI 样式节点查阅 | `nuxt-ui/slot-lookup.md` | 修改样式前先经 MCP、本地 `.nuxt/ui/` 类型或文档确认真实 `ui` 插槽节点 |
| Nuxt UI `tw:` 前缀规则 | `nuxt-ui/tw-prefix.md` | Nuxt UI 组件样式经 `ui` 属性配合 Tailwind 前缀编写，禁写 UnoCSS 与外层 `class` |
| UnoCSS 属性化取值式写法 | `unocss/attributify-syntax.md` | 非 Nuxt UI 元素采用取值式属性化语法，避免长串 `class` 工具类与纯属性名写法 |
| 属性名冲突前缀 | `unocss/attribute-conflicts.md` | 属性化样式与组件 prop 或原生 HTML 属性同名时按目标项目前缀配置规避冲突 |
| 样式查证与生效验证 | `verification/rule-verification.md` | 写前核实 utility/shortcut 存在，写后构建并核验产物 CSS 真实生成 |

## 使用方式

编辑模板样式前先区分 Nuxt UI 组件与非 Nuxt UI 元素，按路由表查阅对应规则；样式修改完成后构建目标项目并核验产物 CSS 规则生效。
