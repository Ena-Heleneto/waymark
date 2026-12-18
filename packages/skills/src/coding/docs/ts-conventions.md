---
title: ts-conventions
description: TypeScript、JavaScript 与 Vue 脚本层的中文 TSDoc 注释与代码组织规范。
---

## 适用范围

编写或修改 TypeScript、JavaScript 或 Vue `<script>` / `<script setup>` 业务与工程源码时使用。

::note
本技能不适用于测试文件、夹具、纯样式代码或构建生成产物。
::

## 核心规则索引

### 注释规范（`references/comments/`）

| 规则主题 | 规则文件 | 关注重点 |
| --- | --- | --- |
| 通用格式与禁令 | `comments/format-and-prohibitions.md` | 多行中文 TSDoc 格式、函数体零注释与业务代码禁用工具指令 |
| 函数、变量与类型 | `comments/functions-and-types.md` | 普通函数、顶层声明及 `interface`/`type`/`enum` 的 `@param` / `@property` 注释 |
| 组合式函数与包装器 | `comments/composables-and-wrappers.md` | 组合式函数、包装器、插件工厂与单主导出内聚辅助函数的注释归属 |
| 类声明 | `comments/classes.md` | `class` 内部字段、构造函数、访问器与方法的注释边界 |
| Vue `<script setup>` | `comments/vue-script-setup.md` | `<script setup>` 顶层状态与顶层函数的注释规则 |

### 代码组织规范（`references/structure/`）

| 规则主题 | 规则文件 | 关注重点 |
| --- | --- | --- |
| 单主导出与包装器纯净 | `structure/wrapper-file-purity.md` | 单主导出文件与包装器模块外部零私有运行时声明 |
| 对象回调平铺组装 | `structure/object-callback-flattening.md` | 区分简短回调与复杂逻辑，按需提取命名函数或平铺组装 |
| 优先类型推断 | `structure/prefer-type-inference.md` | 省略可推断泛型实参，克制多余泛型参数声明 |
| 紧凑对象类型 | `structure/inline-object-type-layout.md` | 扁平接口与内联对象类型的单行紧凑排版 |
| 紧凑对象字面量 | `structure/compact-object-literal.md` | 组合式函数返回对象与扁平对象字面量单行写法 |
| 克制函数拆分 | `structure/avoid-single-use-helpers.md` | 禁止一次性微小薄函数与无归属碎文件，服从复杂度门禁 |
| 禁止字面量展开 | `structure/avoid-literal-spread.md` | 禁止数组/对象字面量展开语法 `...`（豁免剩余参数） |
| 链式回调简洁写法 | `structure/concise-chained-callbacks.md` | 链式集合操作仅用单表达式简写或函数引用 |
| 禁止嵌套链式与复杂内联实参 | `structure/avoid-nested-chains-and-inline-args.md` | 避免嵌套链式调用与实参内联复杂链式表达式 |
| 扁平控制流 | `structure/flatten-control-flow.md` | 降低循环与条件多重嵌套分支复杂度 |
| 优先路径别名 | `structure/avoid-relative-paths.md` | 优先使用路径别名与显式基准根，避免深层相对路径 |
| 禁止强制类型断言 | `structure/no-type-assertions.md` | 禁止 `as Type` / `as any` / `!`，允许 `as const` 与 `satisfies` |
| 组合式函数最小返回面 | `structure/composable-minimal-return.md` | 仅暴露调用方消费的资源，不透出内部过程 |
| 组合式函数解构调用 | `structure/composable-destructuring.md` | 统一顶层解构 `const { ... } = useXxx()`，禁整包点取 |
| 组合式函数顶层声明调用 | `structure/composable-top-level-declaration.md` | 在首次具备入参的作用域顶部解构并保持返回契约稳定 |
| 内部私有成员标识 | `structure/internal-member-identifiers.md` | 组合式函数内部成员使用 `_` 前缀，类内部使用 `private` |
| 清理无用旧代码 | `structure/clean-obsolete-code.md` | 变更或重构后及时移除死代码、无用导入与废弃文件 |
| 禁止冗余兜底 | `structure/no-redundant-fallbacks.md` | 信任单一契约、快速失败，不写无依据历史兼容 |

## 使用方式

触发技能后，按 `SKILL.md` 的规则路由表定位本次改动命中的规则文件，先阅读规则再编辑，并在改动完成后对照规则检查 diff。
