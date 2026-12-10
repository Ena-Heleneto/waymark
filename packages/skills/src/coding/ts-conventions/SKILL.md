---
name: ts-conventions
description: 编写或修改 TypeScript、JavaScript 或 Vue 脚本代码时使用。覆盖多行中文 TSDoc 注释位置与禁令（排除测试文件）、默认导出包装器文件纯净约束以及对象回调复杂度与平铺组装规则。不适用于测试文件、纯样式或生成产物。
---

# TypeScript 编码与注释规范

本技能是 TypeScript / JavaScript 语言与代码组织层的入口编排文件，适用于所有目标项目的业务与工程源码（不包含测试文件与生成产物）。

## 编排流程

1. 识别本次新增或修改涉及的代码写法与注释场景。
2. 依据下方规则路由表，先读取所有命中的规则文件，再开始编写或修改代码。
3. 完成编辑后，对照命中的规则文件逐项检查 diff。

## 规则路由表

| 开发场景                                                                       | 必读规则文件                                                                            |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| 任何业务 TS/JS/Vue 脚本的注释格式、TSDoc 查阅、函数体禁注释与业务禁工具指令    | [注释通用格式、适用边界与禁令](references/comments/format-and-prohibitions.md)          |
| 普通函数、模块顶层变量/常量、`interface`/`type`/`enum`、非包装器纯数据对象常量 | [普通函数、顶层变量与类型声明注释规则](references/comments/functions-and-types.md)      |
| 组合式函数、函数形态包装器、插件工厂函数、纯对象形态包装器                     | [组合式函数、包装器与插件工厂注释规则](references/comments/composables-and-wrappers.md) |
| `class` 声明及其字段、构造函数、访问器与方法                                   | [类（`class`）声明注释规则](references/comments/classes.md)                             |
| Vue 单文件组件 `<script setup>` 顶层状态与顶层函数                             | [Vue `<script setup>` 注释规则](references/comments/vue-script-setup.md)                |
| 以包装器函数作为默认导出的文件（`export default defineXxx(...)`）              | [默认导出包装器文件外部纯净规则](references/structure/wrapper-file-purity.md)           |
| 对象属性中编写回调函数（简短回调 vs 复杂逻辑提取或平铺组装）                   | [对象回调复杂度与平铺组装规则](references/structure/object-callback-flattening.md)      |
