# Implementation Plan: 技能规范重构、一键安装与动态文档包构建

**Branch**: `feature/refine-skills-and-speckit-installer` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/skills/004-skills-refine-installer-docs/spec.md`

## Summary

本计划围绕 `@foundry/skills` 按三个独立可验收的里程碑（M1 → M2 → M3）推进，并全程落实“里程碑门禁放行 + 用户一步一步参与确认”的协作方式：

1. **里程碑 M1（P1）**：按 `agentskills.io` 开放规范与“职能大类集合 + 高内聚领域 Skill + 单规则单文件”三层结构，保留 `coding` 集合（移除 `frontend` 集合、`business-node-delivery` 与旧 `document-changed-symbols`），在 `packages/skills/src/coding/` 下交付 `ts-conventions`（语言与代码组织层，含「代码单元」注释、包装器纯净、对象回调平铺 3 份规则）、`nuxt-conventions`（Nuxt/Vue 应用逻辑层，含声明式响应式与默认禁 watcher 2 份规则）与 `nuxt-ui-styling`（UI 样式体系层，含 4 份样式与核验规则）；同步 `collection.config.ts`、`AGENTS.md`、本地链接脚本与测试，尽早验收交付给下游仓库。
2. **里程碑 M2（P2）**：重构 `packages/skills/build/core/vite-plugin-curl/install.source.sh`，以 `main "$@"` 防半截执行与 `stdin` 干扰，切换为 `curl --proto '=https' --tlslv1.2 -fsSL '<URL>' | bash -s -- ...` 一键管道安装，采用有效参数过滤策略与同名技能目录覆盖升级（不写旧名硬编码清理，不保留环境变量兜底与旧两步式契约），补齐管道安装自动化测试。
3. **里程碑 M3（P3）**：废弃临时指南 `guide.source.md` 与硬编码 `placeholderDocuments`，将文档站 MDC 源文件统一存放于各级 `docs/` 目录（包级 `packages/skills/docs/`、集合级 `src/<dir>/docs/`、技能级 `src/<dir>/<skill>/docs/`），不固定文档文件名，由 `vite-plugin-docs` 按当前模式 `enabled` 动态递归扫描输出树形 `dist/docs/`（所有构建模式逻辑一致，缺失或空目录静默跳过）；`vite-plugin-skill` 复制安装归档时仅排除技能下的 `docs/` 目录并完整保留技能自身 `README.md`；当推进到依赖 `specs/docs/001-docs-site-framework` 的站点侧需求时暂停本规格，待文档站侧完成后回流收口。

## Technical Context

**Language/Version**: TypeScript (ESM, strict)、Bash 5.x、Markdown / MDC、Node.js >= 22.20.0、Python 3 (部分既有测试)

**Primary Dependencies**: Vite 8 (`packages/skills` 构建插件链)、`sh-syntax`（Shell AST 压缩）、`yaml`、`defu`、Nuxt 4 + `@nuxt/content` + `@nuxt/ui` + `@unocss/nuxt`（`apps/docs` 消费端，跨 Spec 衔接）

**Storage**: 文件系统静态资产（`packages/skills/src/**`、`packages/skills/dist/core/**`、`packages/skills/dist/docs/**`、目标项目 `.agents/skills/**`）

**Testing**: Node.js 原生测试 (`node --test` / `packages/skills/tests/distribution/*.test.mjs`)、Bash 语法检查 (`bash -n`) 与真实管道执行沙箱测试、Python `unittest` (`pnpm --filter @foundry/skills test`)、ESLint 与 `tsc --noEmit`

**Target Platform**: Linux（目标项目安装环境要求 Bash、curl、Node.js、npm、tar、uv）

**Project Type**: Monorepo 包（`packages/skills` 技能内容包、Shell 安装器与文档包构建插件，联动 `apps/docs` 文档站）

**Performance Goals**: 单次 `packages/skills` 构建与分发测试在秒级完成；`SKILL.md` 入口保持精简（< 150 行），降低编码助手上下文占用并提升规则遵循率

**Constraints**: 严格遵循里程碑门禁（M1 → M2 → M3）与用户一步一步参与确认；不保留环境变量兜底与旧两步式安装向后兼容；安装归档严禁混入文档站 `docs/` 目录且须完整保留技能自身 `README.md`；未获明确授权不执行远端推送或正式公网发布

**Scale/Scope**: 将 2 个原有集合（`coding` + `frontend`）重构收拢为 1 个职能大类集合 `coding`，下辖 3 个高内聚领域技能（共 14 份独立规则文件）；升级 1 套公网管道安装入口；重构 1 套动态文档构建插件并产出 5 份首批 MDC 文档源（包根 + 集合 + 3 项技能）

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

对照 `.specify/memory/constitution.md`（Version 1.0.0）与仓库 `AGENTS.md` 执行核验：

| 门禁项                               | Phase 0 前核验 | Phase 1 设计后复核 | 执行与留痕方式                                                                                                                                                                                                          |
| ------------------------------------ | -------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I. ESLint 规则（单文件即时门禁）** | 通过           | 通过               | 每新建或修改受检代码、配置或 Markdown 文件后，立即运行 `pnpm exec eslint --fix <文件路径>`（若沙箱 `PATH` 缺失 `pnpm`，使用工作区 `./node_modules/.bin/eslint` 并如实记录前置差异）；未通过前不标记完成                 |
| **规则来源与忽略边界**               | 通过           | 通过               | 严格遵守根目录 `eslint.config.ts` 与目标工作区配置，不禁用规则或删断言求绿；`specs/**` 在根目录忽略名单中，但新撰写的规格与计划文档仍额外以 `--no-ignore --fix` 自检通过，历史原始归档 `requirements/raw/**` 保持原字节 |
| **TS/JS 注释与简体中文约定**         | 通过           | 通过               | 修改 `packages/skills/build/**` 或测试中的 TS/JS 代码时遵守 `AGENTS.md` 与新「代码单元」多行中文 JSDoc 约定；全部文档与注释使用简体中文                                                                                 |
| **验证留痕与边界守恒**               | 通过           | 通过               | 失败、缺前置与未执行分列记录，不伪报通过；不手改 `.agents/skills/` 副本（统一通过来源包与链接脚本同步）                                                                                                                 |

**Gate Decision**: PASS（无宪章违规项，无需例外豁免）。

## Project Structure

### Documentation (this feature)

```text
specs/skills/004-skills-refine-installer-docs/
├── spec.md                              # 功能规格说明书（含 2026-12-10 澄清）
├── plan.md                              # 本文件（/speckit-plan 输出）
├── research.md                          # Phase 0 技术调研与决策依据
├── data-model.md                        # Phase 1 核心实体与状态流转
├── quickstart.md                        # Phase 1 端到端验证指南
├── contracts/
│   ├── skill-structure.md               # M1：nuxt-conventions 目录与规范契约
│   ├── piped-installer.md               # M2：curl 一键管道安装与覆盖升级契约
│   └── docs-package.md                  # M3：动态 MDC 树形文档包与跨 Spec 协同契约
├── checklists/
│   └── requirements.md                  # 规格质量检查清单（16/16 通过）
├── requirements/
│   ├── README.md                        # 需求来源与关联规格索引
│   ├── raw/
│   │   └── 2026-12-10-original-request.md
│   └── prompts/
│       └── speckit-prompt.md
└── tasks.md                             # Phase 2 输出（由 /speckit-tasks 生成）
```

### Source Code (repository root)

```text
AGENTS.md                                                 # (M1) 同步为 nuxt-conventions 引用
package.json                                              # (M1) 核对/同步 skills:link 指向 packages/skills/src

packages/skills/
├── docs/                                                 # (M3) 包级 MDC 文档目录（含 __SKILLS_INSTALL_URL__，递归输出至 dist/docs/）
├── build/
│   ├── core/
│   │   ├── vite-plugin-curl/
│   │   │   ├── index.ts                                  # (M2) 核验占位符替换与压缩输出
│   │   │   └── install.source.sh                         # (M2) main "$@" 封装、参数过滤、--help、同名覆盖
│   │   └── vite-plugin-skill/
│   │       └── index.ts                                  # (M1/M3) 校验链接；writeBundle 排除技能 docs/ 目录并保留技能 README.md
│   └── docs/
│       └── vite-plugin-docs/
│           └── index.ts                                  # (M3) 删除 guide.source.md，按 enabled 动态递归扫描各级 docs/ 目录
├── src/
│   └── coding/
│       ├── collection.config.ts                          # (M1/2026-12-11) 启用 ts-conventions、nuxt-conventions、nuxt-ui-styling、shell-conventions
│       ├── docs/                                         # (M3) coding 集合 MDC 文档目录
│       ├── ts-conventions/                               # (M1) 领域 1：TS/JS 语言与代码组织层
│       │   ├── SKILL.md                                  # (M1) 标准 frontmatter + 薄入口路由表
│       │   ├── docs/                                     # (M3) ts-conventions 技能 MDC 文档目录（不进入安装归档）
│       │   └── references/
│       │       ├── comments/
│       │       │   ├── format-and-prohibitions.md        # (M1) 多行中文 JSDoc 格式、禁令与排除项
│       │       │   ├── functions-and-types.md            # (M1) 普通函数、顶层变量与类型声明注释
│       │       │   ├── composables-and-wrappers.md       # (M1) 组合式函数、包装器与插件工厂注释
│       │       │   ├── classes.md                        # (M1) class 声明注释
│       │       │   └── vue-script-setup.md               # (M1) Vue <script setup> 注释
│       │       └── structure/
│       │           ├── wrapper-file-purity.md            # (M1) 单主导出文件与包装器模块外部纯净、最小导出与整体类型规则
│       │           ├── object-callback-flattening.md     # (M1) 对象回调简短限制与平铺组装规则
│       │           ├── prefer-type-inference.md          # (M1/2026-12-11) 优先类型自动推断与克制泛型规则
│       │           ├── inline-object-type-layout.md      # (M1/2026-12-11) 嵌套内联对象类型单行写法规则
│       │           ├── avoid-single-use-helpers.md       # (M1/2026-12-11) 克制函数拆分与禁止一次性微小辅助函数规则
│       │           └── compact-object-literal.md         # (M1/2026-12-11) 紧凑对象字面量单行写法规则
│       ├── nuxt-conventions/                             # (M1) 领域 2：Nuxt/Vue 应用逻辑层
│       │   ├── SKILL.md                                  # (M1) 标准 frontmatter + 薄入口路由表
│       │   ├── README.md                                 # (M3) nuxt-conventions 技能 MDC 文档
│       │   └── references/
│       │       └── reactivity/
│       │           ├── declarative-reactivity.md         # (M1) 声明式响应式数据流规则
│       │           └── no-watchers.md                    # (M1) 默认禁用 watcher 及例外/重构规则
│       ├── nuxt-ui-styling/                              # (M1) 领域 3：Nuxt UI + Tailwind tw: + UnoCSS 样式体系层
│       │   ├── SKILL.md                                  # (M1) 标准 frontmatter + 薄入口路由表
│       │   ├── README.md                                 # (M3) nuxt-ui-styling 技能 MDC 文档
│       │   └── references/
│       │       ├── nuxt-ui/
│       │       │   ├── slot-lookup.md                    # (M1) 修改前查 MCP/类型/文档确认 ui 样式节点
│       │       │   └── tw-prefix.md                      # (M1) Nuxt UI 组件 ui + tw: 规则（禁 UnoCSS 与外层 class）
│       │       ├── unocss/
│       │       │   ├── attributify-syntax.md             # (M1) UnoCSS 取值式属性化规则
│       │       │   └── attribute-conflicts.md            # (M1) 属性冲突与前缀配置规则
│       │       └── verification/
│       │           └── rule-verification.md              # (M1) 查证与产物 CSS 核验规则（无硬编码路径）
│       └── shell-conventions/                            # (M2/2026-12-11) 领域 4：Bash/Shell 脚本结构与注释层
│           ├── SKILL.md                                  # 标准 frontmatter + 薄入口路由表
│           ├── README.md                                 # (M3) shell-conventions 技能 MDC 文档
│           └── references/
│               ├── comments/
│               │   ├── format-and-prohibitions.md        # 简体中文 # 注释格式、函数体零注释、禁工具指令与排除项
│               │   └── headers-and-functions.md          # Shebang/协议头保护、阶段分块头与结构化函数头注释
│               └── structure/
│                   └── logical-blocks-and-functions.md   # 按阶段逻辑分块、具名函数拆分、表驱动参数与 main "$@" 编排
└── tests/
    └── distribution/
        ├── vite-plugin-skill.test.mjs                    # (M1/M2/M3) 同步新技能、管道入口与动态文档断言
        ├── piped-installer.test.mjs                      # (M2) 新增真实管道透传、过滤、帮助、覆盖与断流测试
        ├── entry-discovery.test.mjs                      # (M1) 解除对已删除 coding/business-node-delivery 的依赖
        ├── mvu-c.mjs                                     # (M1) 解除对已删除 frontend/vue-reactivity 的依赖
        └── collections.test.mjs                          # (M1) 核对集合扫描断言

apps/docs/                                                # (M3 跨 Spec 暂停衔接 specs/docs/001-docs-site-framework)
├── content.config.ts                                     # 既有 skills 集合扫描 dist/docs（prefix: '/skills'）
└── app/                                                  # 站点侧树形侧栏、集合/详情页、Nuxt UI 复用及补充 MDC 组件
```

**移除目录（M1）**：

- `packages/skills/src/frontend/`（含 `collection.config.ts`、`vue-reactivity/` 与旧 `nuxt-ui-styling/`）
- `packages/skills/src/coding/business-node-delivery/`
- `packages/skills/src/coding/document-changed-symbols/`

**移除文件（M3）**：

- `packages/skills/build/docs/vite-plugin-docs/guide.source.md`

**Structure Decision**: 本功能完全落在现有 monorepo 的 `packages/skills` 工作区内（仅在 M1 同步根目录 `AGENTS.md` 与 `skills:link` 配置）；文档站渲染与自定义 MDC 组件严格按跨 Spec 分工在 M3 暂停后移交 `specs/docs/001-docs-site-framework` 于 `apps/docs` 中完成，避免跨规格重复建设。

## 里程碑实施编排与用户逐步参与机制

为严格落实 `FR-001`、`FR-002`、`FR-003` 与 `FR-019`，后续 `/speckit-tasks` 与 `/speckit-implement` 必须按以下编排执行：

### 协作执行守则（贯穿全部里程碑）

1. **单步对齐与确认**：每个里程碑拆分为粒度明确的单步任务；每一步落盘前或涉及规则措辞/接口设计时先与用户确认，完成后立即呈现具体变更文件、关键 diff 摘要与实际验证输出，获得用户认可后再推进下一步，禁止连续跨多步静默执行。
2. **里程碑硬门禁**：每个里程碑结尾设置独立验收节点（M1 门禁、M2 门禁、M3 门禁），仅在用户明确认可当前里程碑验收通过后，才解锁下一个里程碑。

### 三大里程碑推进节奏

1. **里程碑 M1（P1）：按三层领域重构 `coding` 集合技能与修复注释规则**
   - Step M1.1：完成 `coding/nuxt-conventions` 与 `coding/nuxt-ui-styling` 下的独立规则文件（拆分响应式、禁用 watcher、Nuxt UI 样式、UnoCSS 属性化、属性冲突与通用 CSS 核验，去本仓库限定与硬编码路径）。
   - Step M1.2：与用户逐项细化并敲定「代码单元」场景清单，编写 `coding/ts-conventions` 下的 `code-unit-comments.md`、`wrapper-file-purity.md`、`object-callback-flattening.md` 三份联动规则文件及无矛盾示例。
   - Step M1.3：分别编写 `ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling` 的薄入口 `SKILL.md`（标准 frontmatter + 场景路由表 + 标准相对链接），更新 `coding/collection.config.ts` 并移除 `frontend/`、`coding/business-node-delivery/` 与 `coding/document-changed-symbols/`。
   - Step M1.4：同步 `AGENTS.md`、核对 `package.json` 的 `skills:link` 源路径并更新 `.agents/skills/` 副本，同步 `packages/skills/tests/distribution/` 中引用旧集合/旧技能的测试断言。
   - **M1 验收门禁**：运行 `@foundry/skills` 构建、类型检查、ESLint、分发测试与 `ts-conventions` 7 类代码样例审查；用户确认 M1 通过后方可进入 M2（此时即可按需发版解除下游仓库阻塞）。

2. **里程碑 M2（P2）：`curl` 一键安装与参数透传**
   - Step M2.1：先编写 `piped-installer.test.mjs` 契约与集成测试（覆盖管道默认安装、参数乱序透传、`--help`/`-h` 任意位置优先退出 0、未知选项/多余参数过滤、同名覆盖保留无关技能、截断流防执行），确认改造前测试失败。
   - Step M2.2：改造 `packages/skills/build/core/vite-plugin-curl/install.source.sh`（`main "$@"` 封装、`--help`/`-h`、有效参数过滤、校验后同名覆盖升级）。
   - Step M2.3：验证 `vite-plugin-curl` 与 `minifyShellScript` 压缩产物语法及语义等价性，同步 `vite-plugin-skill.test.mjs` 压缩断言。
   - **M2 验收门禁**：呈现全部管道测试实测证据与产物核验结果（说明文档示例将在 M3 重写 `packages/skills/README.md` 时统一切换）；用户确认 M2 通过后方可进入 M3。

3. **里程碑 M3（P3）：动态 MDC 文档包构建与跨 Spec 协同**
   - Step M3.1：先更新 `vite-plugin-skill.test.mjs` 中的文档包动态递归扫描 `docs/`、不固定文件名、缺失静默跳过、占位符替换、技能 `docs/` 排除与技能 `README.md` 保留断言。
   - Step M3.2（已移交 `specs/skills/005-skills-acp-test-engine` `P007`）：由 `005/P007` 随构建引擎重构统一更新 `vite-plugin-skill`（排除技能 `docs/` 与 `tests/` 并完整保留技能 `README.md`）并重构 `vite-plugin-docs`（删除 `guide.source.md` 与 `placeholderDocuments`，消费引擎前置扫描快照在所有模式下动态递归扫描各级 `docs/` 目录且缺失或空静默跳过，替换 `.md` 中 `__SKILLS_INSTALL_URL__`）。
   - Step M3.3：编写包级 `packages/skills/docs/index.md`（含最新一键管道命令与 `__SKILLS_INSTALL_URL__`）、集合级 `src/coding/docs/index.md` 与四项领域技能 `src/coding/{ts-conventions,nuxt-conventions,nuxt-ui-styling,shell-conventions}/docs/index.md`（优先复用 Nuxt UI 现有组件，记录所需补充 MDC 组件清单），运行 M3 生产端核验。
   - **跨 Spec 暂停门禁（移交 `specs/docs/001-docs-site-framework`）**：在此节点暂停本规格，切换至 `specs/docs/001-docs-site-framework` 完成文档站 Phase 5/Phase 7、Nuxt UI 组件复用验证与缺失 MDC 组件同步开发，并更新其旧 US5/FR-010 契约。
   - Step M3.4（回流联调）：文档站侧完成后回到本规格，执行 `@foundry/skills` 构建 → `apps/docs` 扫描与页面联调核验。
   - **M3 验收门禁**：用户确认 M3 端到端通过，关闭本规格。

## Complexity Tracking

无宪章违规项，无需复杂性豁免说明。
