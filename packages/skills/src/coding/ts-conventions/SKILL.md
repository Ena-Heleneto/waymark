---
name: ts-conventions
description: 编写或修改 TypeScript、JavaScript 或 Vue 脚本代码时使用。覆盖多行中文 TSDoc 注释位置与禁令（排除测试文件）、单主导出与包装器纯净约束、优先类型自动推断与克制泛型声明、禁止强制类型断言与非空断言、扁平接口与紧凑对象字面量单行写法、克制函数拆分（禁薄函数/二层套娃/无归属碎文件并服从 ESLint 复杂度门禁）、禁止数组与对象字面量展开语法、链式操作回调简洁写法、禁止嵌套链式调用与实参内联复杂表达式、扁平控制流与降低分支复杂度、优先路径别名避免相对路径、组合式函数最小返回面与顶层解构调用、内部成员局部标识符（组合式函数 `_` 前缀、类 `private`）、变更后及时清理无用旧代码、禁止冗余兜底与无依据历史兼容，以及对象回调复杂度与平铺组装规则。不适用于测试文件、纯样式或生成产物。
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
| 组合式函数、函数形态包装器、插件工厂、纯对象形态包装器及单主导出内聚辅助函数     | [组合式函数、包装器与插件工厂注释规则](references/comments/composables-and-wrappers.md)   |
| `class` 声明及其字段、构造函数、访问器与方法                                   | [类（`class`）声明注释规则](references/comments/classes.md)                             |
| Vue 单文件组件 `<script setup>` 顶层状态与顶层函数                             | [Vue `<script setup>` 注释规则](references/comments/vue-script-setup.md)                |
| 任何仅含单个主导出的文件（`export default` 或单一 `export function`）与包装器模块 | [单主导出文件与包装器模块外部纯净规则](references/structure/wrapper-file-purity.md)       |
| 对象属性中编写回调函数（简短回调 vs 复杂逻辑提取或平铺组装）                   | [对象回调复杂度与平铺组装规则](references/structure/object-callback-flattening.md)      |
| 函数与类型的泛型声明决策、泛型实参省略与类型自动推断                             | [优先类型自动推断与克制使用泛型规则](references/structure/prefer-type-inference.md)       |
| 扁平 `interface`、对象类型与函数签名内部嵌套内联对象类型的单行紧凑写法         | [紧凑对象类型与接口单行写法规则](references/structure/inline-object-type-layout.md)         |
| 组合式函数返回对象与扁平对象字面量的单行紧凑写法（不作多行展开）                 | [紧凑对象字面量单行写法规则](references/structure/compact-object-literal.md)              |
| 函数拆分与文件归属控制（禁薄函数/二层套娃/无归属碎文件，服从 ESLint 认知复杂度门禁） | [克制函数拆分与禁止一次性微小辅助函数规则](references/structure/avoid-single-use-helpers.md) |
| 数组与对象字面量构造、合并及条件组装（禁止字面量展开语法 `...`，仅豁免剩余参数） | [禁止字面量展开语法（Spread Syntax）规则](references/structure/avoid-literal-spread.md)     |
| 链式高阶集合操作回调写法（仅限单表达式简写返回或函数引用，禁止内联块级大函数体）   | [链式操作回调简洁写法规则](references/structure/concise-chained-callbacks.md)                 |
| 链式调用层级控制与函数调用实参（禁止嵌套链式调用，禁止在实参内联复杂链式表达式）   | [禁止嵌套链式调用与实参内联复杂表达式规则](references/structure/avoid-nested-chains-and-inline-args.md) |
| 循环与条件控制流组织（避免 `for`-`for`、`for`-`if`/`continue`、`if`-`if` 多重分叉，降复杂度） | [扁平控制流与降低分支复杂度规则](references/structure/flatten-control-flow.md)                |
| 静态/动态模块导入与运行时目录定位（优先路径别名与显式基准根，避免相对路径）       | [优先路径别名与显式基准路径规则（避免相对路径）](references/structure/avoid-relative-paths.md) |
| TypeScript 类型收窄与校验（禁止 `as Type` / `as any` / `!` 强制断言，允许 `as const` 与 `satisfies`） | [禁止强制类型断言与非空断言规则](references/structure/no-type-assertions.md)                  |
| 组合式函数 `return` 返回面设计（仅按需暴露引用方实际消费的资源，禁止全量透出内部过程） | [组合式函数最小返回面与按需暴露规则](references/structure/composable-minimal-return.md)         |
| 组合式函数调用方式（统一采用 `const { ... } = useXxx()` 解构赋值，禁止整包实例点取）   | [组合式函数解构调用规则](references/structure/composable-destructuring.md)                      |
| 组合式函数调用位置与契约稳定（首次具备入参的作用域顶部解构，支持 `async`/`await`，禁为凑顶层改写返回契约） | [组合式函数顶层声明调用与契约稳定规则](references/structure/composable-top-level-declaration.md) |
| 组合式函数与 `class` 内部不暴露成员标识（组合式函数 `_` 前缀且禁入 `return`，类用 `private`） | [组合式函数与类内部私有成员局部标识符规则](references/structure/internal-member-identifiers.md) |
| 代码改动、重构或迁移收尾（及时清理无用变量、导入、孤儿函数、冗余接口与废弃旧文件） | [变更后及时清理无用旧代码与死代码规则](references/structure/clean-obsolete-code.md)          |
| 配置消费、默认值与错误处理（信任单一契约、快速失败，禁止冗余兜底与无依据历史兼容）   | [禁止冗余兜底与无依据历史兼容规则](references/structure/no-redundant-fallbacks.md)             |
