---
name: nuxt-ui-styling
description: "编写或修改使用 Nuxt UI、Tailwind CSS（tw: 前缀）与 UnoCSS 属性化语法的 Vue/Nuxt 模板样式时使用。覆盖 Nuxt UI ui 样式节点查阅、tw: 前缀、UnoCSS 取值式写法、同名属性冲突前缀及产物 CSS 生效验证。不适用于纯脚本逻辑。"
---

# Nuxt UI 与 UnoCSS 样式规范

本技能是 Nuxt UI、Tailwind CSS 与 UnoCSS 样式体系的入口编排文件，适用于所有采用该样式方案的目标 Vue/Nuxt 项目。

## 编排流程

1. 识别本次编辑涉及的组件类型（Nuxt UI 组件或非 Nuxt UI 元素）与验证需求。
2. 依据下方规则路由表，先读取所有命中的规则文件（修改 Nuxt UI 组件前先查清 `ui` 样式节点），再开始编写样式。
3. 完成修改后，按生效验证规则核对构建产物 CSS 确实生成目标规则。

## 规则路由表

| 开发场景                                                                         | 必读规则文件                                                                |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 修改 Nuxt UI 组件样式前，查阅 MCP、本地类型或文档确认真实 `ui` 样式节点          | [Nuxt UI 组件 `ui` 样式节点查阅规则](references/nuxt-ui/slot-lookup.md)     |
| 编写 Nuxt UI 组件样式（经 `ui` 属性使用 `tw:` 前缀，禁写 UnoCSS 与外层 `class`） | [Nuxt UI 组件样式前缀规则](references/nuxt-ui/tw-prefix.md)                 |
| 编写原生 HTML 标签、业务组件等非 Nuxt UI 元素的 UnoCSS 属性化样式                | [UnoCSS 属性化取值式写法规则](references/unocss/attributify-syntax.md)      |
| 属性化样式名与组件 prop（如 `NuxtLink` 的 `text`）或原生 HTML 属性同名冲突       | [UnoCSS 属性冲突与属性化前缀规则](references/unocss/attribute-conflicts.md) |
| 写前核实 utility/shortcut 存在，写后构建并核验产物 CSS 真实生成                  | [样式规则查证与生效验证规则](references/verification/rule-verification.md)  |
