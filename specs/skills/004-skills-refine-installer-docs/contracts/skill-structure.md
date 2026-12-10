# 契约 1：领域路由技能目录结构与规范契约（里程碑 M1）

**Applies to**: `packages/skills/src/coding/`（`ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling` 与 `collection.config.ts`）

---

## 1. 目标目录结构

```text
packages/skills/src/
└── coding/
    ├── collection.config.ts                              # publish: true; 启用 ts-conventions、nuxt-conventions、nuxt-ui-styling
    ├── README.md                                         # (M3) 集合 MDC 说明文档（/skills/coding）
    ├── ts-conventions/                                   # 领域 1：TS/JS 语言与代码组织层（全语言栈通用）
    │   ├── SKILL.md                                      # 薄入口编排（标准 frontmatter + 场景路由表）
    │   ├── README.md                                     # (M3) 技能 MDC 说明文档（不进入安装归档）
    │   └── references/                                   # 遵循 agentskills.io 标准目录；scripts/ 与 assets/ 按需创建
    │       ├── comments/
    │       │   ├── format-and-prohibitions.md            # 规则：多行中文 JSDoc 格式、函数/声明内部禁注释、业务禁工具指令与排除项
    │       │   ├── functions-and-types.md                # 规则：普通函数、顶层变量/常量、interface/type/enum、纯数据对象常量注释
    │       │   ├── composables-and-wrappers.md           # 规则：组合式函数、函数形态包装器、插件工厂与纯对象形态包装器注释
    │       │   ├── classes.md                            # 规则：class 声明（外部不写，内部字段/构造函数/方法写多行 JSDoc）
    │       │   └── vue-script-setup.md                   # 规则：Vue <script setup> 顶层状态与顶层函数注释
    │       └── structure/
    │           ├── wrapper-file-purity.md                # 规则：默认导出包装器文件外部禁止声明变量/函数/泛型
    │           └── object-callback-flattening.md         # 规则：对象内仅允许简短回调，复杂逻辑提取或平铺组装
    ├── nuxt-conventions/                                 # 领域 2：Nuxt/Vue 应用逻辑与状态层
    │   ├── SKILL.md                                      # 薄入口编排（标准 frontmatter + 场景路由表）
    │   ├── README.md                                     # (M3) 技能 MDC 说明文档（不进入安装归档）
    │   └── references/
    │       └── reactivity/
    │           ├── declarative-reactivity.md             # 规则：声明式 Vue/Nuxt 响应式数据流
    │           └── no-watchers.md                        # 规则：默认禁用 watch/watchEffect 等 watcher 及例外/重构约束
    └── nuxt-ui-styling/                                  # 领域 3：Nuxt UI + Tailwind tw: + UnoCSS 样式体系层
        ├── SKILL.md                                      # 薄入口编排（标准 frontmatter + 场景路由表）
        ├── README.md                                     # (M3) 技能 MDC 说明文档（不进入安装归档）
        └── references/
            ├── nuxt-ui/
            │   ├── slot-lookup.md                      # 规则：修改 Nuxt UI 样式前先查 MCP/类型/文档确认 ui 样式节点
            │   └── tw-prefix.md                        # 规则：Nuxt UI 组件样式一律经 ui 属性使用 tw: 前缀（禁 UnoCSS 与外层 class）
            ├── unocss/
            │   ├── attributify-syntax.md                 # 规则：非 Nuxt UI 元素采用 UnoCSS 取值式属性化写法
            │   └── attribute-conflicts.md                # 规则：属性冲突识别与按项目配置加属性化前缀
            └── verification/
                └── rule-verification.md                  # 规则：写前查证 + 写后 grep 产物 CSS + 必要时运行时核验
```

同时移除：

- `packages/skills/src/frontend/`（含 `collection.config.ts`、`vue-reactivity/` 与旧 `nuxt-ui-styling/`）
- `packages/skills/src/coding/business-node-delivery/`
- `packages/skills/src/coding/document-changed-symbols/`

---

## 2. Frontmatter 规范（对齐 `agentskills.io`）

三项技能均须遵守：

```yaml
---
name: <ts-conventions | nuxt-conventions | nuxt-ui-styling>
description: <针对本领域的清晰触发描述，明确何时使用及边界，不超过 1024 字符>
---
```

约束：

- 仅使用开放规范标准顶层字段（`name`、`description`、`license`、`compatibility`、`metadata`、`allowed-tools` 中所需项）。
- 禁止出现 `destructive` 等非标准顶层字段。
- `name` 必须与父目录名完全一致。

---

## 3. 入口文件 `SKILL.md` 编排契约

- 篇幅精简，不堆叠各条规则全文。
- 必须包含**“编辑场景 → 必读规则文件”路由表**，使用标准 Markdown 相对路径链接 `[描述](references/<topic>/<rule>.md)`，确保被 `vite-plugin-skill` 附件链接完整性检查覆盖。
- 严格遵循 `agentskills.io` 标准可选目录分工：`references/` 存放规则与参考文档，`scripts/` 存放可执行脚本，`assets/` 存放模板与静态资源（不另建 `template/`，无对应内容时不创建空目录）。
- 面向任意目标项目表述，不出现“仅限本仓库”或单个项目硬编码路径（如 `apps/playground/.output/public/_nuxt/*.css`）。

---

## 4. 注释与代码组织规则验收底线（`ts-conventions`）

- 规格讨论中使用的「代码单元（Code Unit）」概念仅用于本规格对齐，**不得出现在实际 Skill 正文中**；`references/comments/` 下的 5 份规则文件直接以具体 TS/JS/Vue 语法形态阐述注释位置、禁令、正误示例与自检清单（推荐示例函数体内严禁出现 `// ...` 占位注释或工具指令注释，测试文件明确排除）。
- `wrapper-file-purity.md` 须明确：文件使用包装器函数作为默认导出时，默认导出外部禁止声明任何变量、函数或泛型。
- `object-callback-flattening.md` 须明确客观判准：单表达式且无分支的纯委托视为简短回调；包含语句块、条件分支、循环、异步调用或独立业务规则视为复杂逻辑，普通文件提取为外部命名函数，默认导出包装器文件改为回调函数组装并返回对象且平铺逻辑（类组合式函数写法）；第三方包装器不支持函数参数时拆分至独立模块导入。
