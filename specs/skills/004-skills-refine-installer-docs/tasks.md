---
description: "技能规范重构、一键安装与动态文档包构建实现任务清单"
---

# Tasks: 技能规范重构、一键安装与动态文档包构建

**Input**: Design documents from `specs/skills/004-skills-refine-installer-docs/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `data-model.md`, `contracts/` (`skill-structure.md`, `piped-installer.md`, `docs-package.md`), `quickstart.md`

**Tests**: 本规格明确要求构建校验、附件链接校验、一键管道安装测试及文档归档隔离验证，因此在对应里程碑中包含明确测试任务。

**Organization & Collaboration Governance**:

- 全部任务按三大独立验收里程碑组织：Phase 3 = 里程碑 M1（US1 / P1）、Phase 4 = 里程碑 M2（US2 / P2）、Phase 5 = 里程碑 M3（US3 / P3）。
- **里程碑硬门禁（FR-001, FR-002）**：上一个里程碑经用户明确验收通过前，严禁自动进入下一个里程碑。
- **用户一步一步参与实施（FR-003）**：尽管部分同阶段独立文件任务标注了 `[P]`（表示文件无写冲突），实际实施时必须逐项呈现改动与验证输出，经用户确认后再推进下一步，不得跨步连续静默执行。
- **ESLint 即时门禁（宪章原则 I）**：每新建或修改一份受检文件后立即执行 `pnpm exec eslint --fix <文件路径>`（沙箱缺 `pnpm` 时使用 `./node_modules/.bin/eslint` 并如实记录）。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 文件隔离且无未完成前置依赖，理论上可并行编写（仍遵守单步确认要求）
- **[Story]**: 仅用于用户故事阶段（`[US1]`、`[US2]`、`[US3]`），Setup / Foundational / Polish 阶段不加 Story 标签
- 每条任务均包含精确文件路径与来自 `data-model.md` / `contracts/` 的关键约束

## Path Conventions

- 技能包源码与构建插件：`packages/skills/src/`、`packages/skills/build/`、`packages/skills/tests/`
- 仓库根约定与链接配置：`AGENTS.md`、`package.json`
- 文档站消费端（M3 跨 Spec 暂停衔接）：`apps/docs/`、`specs/docs/001-docs-site-framework/`

---

## Phase 1: Setup（环境与基线核对）

**Purpose**: 核对工作区基线并创建新技能目标目录骨架

- [x] T001 核对 `packages/skills/vite.config.ts`、`packages/skills/package.json` 与 `packages/skills/src/` 现有目录结构，记录当前工作区 `git status` 及可运行测试基线（不覆盖用户未提交文件）
- [x] T002 创建 `packages/skills/src/coding/{ts-conventions,nuxt-conventions,nuxt-ui-styling}/references/` 目标目录骨架，准备承载按领域与主题拆分的单规则文件

---

## Phase 2: Foundational（前置校验与测试基线盘点）

**Purpose**: 在进入里程碑 M1 前加固构建期技能规范校验并摸清测试耦合点

**⚠️ CRITICAL**: 完成本阶段并经用户确认后，再开始里程碑 M1 的规则编写与重构

- [x] T003 审查 `packages/skills/build/core/vite-plugin-skill/index.ts` 的 frontmatter 与 `references/`、`assets/`、`scripts/` 相对链接校验逻辑，确认其完整保护 `coding` 下三项技能附件链接且保持对未改动集合（`workflow`、`profile`、`eval`）的既有兼容行为（不在全局插件中拒收 `destructive` 或 `name !== directoryName`，改由 M1 专项测试对三项新技能强制校验）
- [x] T004 盘点 `packages/skills/tests/distribution/vite-plugin-skill.test.mjs`、`packages/skills/tests/distribution/entry-discovery.test.mjs`、`packages/skills/tests/distribution/mvu-c.mjs` 与 `packages/skills/tests/distribution/collections.test.mjs` 中对 `coding`、`business-node-delivery`、`vue-reactivity`、`guide.source.md` 和 `placeholderDocuments` 的硬编码耦合点，形成迁移核对清单

**Checkpoint**: 校验门禁与测试耦合清单就绪，可进入里程碑 M1 实施

---

## Phase 3: User Story 1 - 里程碑 M1：按领域重构并规范化 `coding` 集合技能，修复注释规则失效 (Priority: P1) 🎯 MVP

**Goal**: 保留 `coding` 作为统一的编码与技术栈规范大类集合，在其下按高内聚领域交付 `ts-conventions`（语言与代码组织，初版 7 份规则；2026-12-11 增量扩展至 11 份规则）、`nuxt-conventions`（Nuxt/Vue 应用逻辑，2 份规则）、`nuxt-ui-styling`（UI 样式体系，5 份规则）及后续新增的 `shell-conventions`（3 份规则，合计 21 份规则），严格遵循 `agentskills.io` 官方开放规范；移除 `frontend` 集合与 `coding/business-node-delivery`、`coding/document-changed-symbols`，尽早验收发版解除下游仓库阻塞。

**Independent Test**: 独立执行 `packages/skills` 构建、类型检查、ESLint、分发测试与 `ts-conventions` 7 类样例代码审查；核对三项技能元数据合规率 100%、入口链接完整率 100%、已移除 `frontend` 集合及废弃技能残留引用为 0、业务代码注释及组织违规项为 0（见 `quickstart.md` M1 节）。

### Implementation for User Story 1

- [x] T005 [P] [US1] 编写 `nuxt-conventions` 响应式领域两份独立规则文件 `packages/skills/src/coding/nuxt-conventions/references/reactivity/declarative-reactivity.md`（声明式响应式数据流）与 `packages/skills/src/coding/nuxt-conventions/references/reactivity/no-watchers.md`（默认禁用 watcher 及例外/重构约束），去除“仅限本仓库”限定，面向任意目标 Vue/Nuxt 项目
- [x] T006 [P] [US1] 编写 `nuxt-ui-styling` 的 `nuxt-ui/` 两份独立规则文件：`packages/skills/src/coding/nuxt-ui-styling/references/nuxt-ui/slot-lookup.md`（修改样式前先查 Nuxt UI MCP、本地 `.nuxt/ui/<component>.ts` 或官方文档确认 `ui` 样式节点）与 `packages/skills/src/coding/nuxt-ui-styling/references/nuxt-ui/tw-prefix.md`（组件样式一律经 `ui` 属性使用项目配置的 Tailwind 前缀如 `tw:`，禁写 UnoCSS 与外层 `class` 样式）
- [x] T007 [P] [US1] 编写 `nuxt-ui-styling` 的 UnoCSS 属性化规则文件 `packages/skills/src/coding/nuxt-ui-styling/references/unocss/attributify-syntax.md`（规定非 Nuxt UI 元素采用取值式属性化写法，禁止长串 `class` 工具类与纯属性名写法）
- [x] T008 [P] [US1] 迁移并规范化 `nuxt-ui-styling` 的属性冲突规则文件 `packages/skills/src/coding/nuxt-ui-styling/references/unocss/attribute-conflicts.md`（明确按目标项目 `presetAttributify({ prefix })` 配置为准、缺省 `un-`，提供识别方法与正误示例）
- [x] T009 [P] [US1] 迁移并修复 `nuxt-ui-styling` 的样式生效验证规则文件 `packages/skills/src/coding/nuxt-ui-styling/references/verification/rule-verification.md`（移除硬编码 `apps/playground/.output/public/_nuxt/*.css` 路径，改为通用查证、产物 CSS grep 核验与运行时核验闭环）
- [x] T010 [US1] 与用户核对完各注释场景与排除边界后，按不同语法场景拆分编写 `packages/skills/src/coding/ts-conventions/references/comments/` 下 5 份独立规则文件（`format-and-prohibitions.md`、`functions-and-types.md`、`composables-and-wrappers.md`、`classes.md`、`vue-script-setup.md`；Skill 正文不出现仅限规格讨论的「代码单元」术语，明确排除测试文件，推荐示例函数体零注释且业务代码禁工具指令）
- [x] T011 [P] [US1] 编写 `ts-conventions` 的默认导出包装器文件纯净规则 `packages/skills/src/coding/ts-conventions/references/structure/wrapper-file-purity.md`（明确文件使用包装器函数作为默认导出时，默认导出外部禁止声明任何变量、函数或泛型，附正误示例）
- [x] T012 [P] [US1] 编写 `ts-conventions` 的对象回调复杂度与平铺组装规则 `packages/skills/src/coding/ts-conventions/references/structure/object-callback-flattening.md`（明确客观判准：单表达式且无分支的纯委托视为简短回调，允许写在对象属性内；包含语句块、条件分支、循环、异步调用或独立业务规则视为复杂逻辑，普通文件提取为外部命名函数成为代码单元，默认导出包装器文件改为回调函数组装返回对象并将复杂逻辑平铺于包装器体内，第三方包装器不支持函数参数时拆至独立模块导入）
- [x] T013 [US1] 分别编写三项技能的薄入口编排文件 `packages/skills/src/coding/ts-conventions/SKILL.md`、`packages/skills/src/coding/nuxt-conventions/SKILL.md` 与 `packages/skills/src/coding/nuxt-ui-styling/SKILL.md`（均仅含 `agentskills.io` 标准顶层字段 `name` 与非空 `description` <= 1024 字符、禁止 `destructive`；各自只承载本领域总纲与“编辑场景 → 必读规则文件”路由表，全部使用标准 Markdown 相对链接 `[...](references/<topic>/<rule>.md)` 指向各自规则文件）
- [x] T014 [US1] 更新 `packages/skills/src/coding/collection.config.ts`（`publish: true`，启用 `ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling`），并彻底移除 `packages/skills/src/frontend/`、`packages/skills/src/coding/business-node-delivery/` 与 `packages/skills/src/coding/document-changed-symbols/`
- [ ] T015 [US1] [SKIPPED] 更新根目录 `AGENTS.md` 中的技能名称与规则引用为 `ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling`，核对并更新 `package.json` 的 `skills:link` 源路径指向 `packages/skills/src`，同步更新本地 `.agents/skills/` 副本（已按用户指示清空 `AGENTS.md` 留待后续处理，本任务跳过）
- [x] T016 [US1] 同步更新受旧集合/旧技能移除影响的测试文件：`packages/skills/tests/distribution/vite-plugin-skill.test.mjs`、`packages/skills/tests/distribution/entry-discovery.test.mjs`、`packages/skills/tests/distribution/mvu-c.mjs` 与 `packages/skills/tests/distribution/collections.test.mjs`，确保所有有效断言接到 `coding` 新技能或独立夹具（不删断言求绿），并在 `vite-plugin-skill.test.mjs` 新增对 `ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling` 的专项规范断言（仅含 `agentskills.io` 标准顶层字段、无 `destructive`、`name` 与目录名一致、全部 14 份规则链接有效）
- [x] T017 [US1] 执行里程碑 M1 独立验收与门禁核验：运行 `packages/skills` 构建、类型检查、ESLint、分发测试与 Python 测试，按 `quickstart.md` 核验 `SC-001` 与 `SC-002`（逐项覆盖普通函数、组合式函数、类、Vue `<script setup>`、类型定义、包装器文件与测试文件 7 类样例的注释与组织规则审查），向用户呈现验收证据（✅ 经用户确认放行；`SC-002` 实测对照组验证由独立规格 `specs/skills/005-skills-acp-test-engine` 同步并行承载）
- [x] T017a [US1] （2026-12-11 增量修订）结合 `005` 包装器实践细化并去重 `packages/skills/src/coding/ts-conventions/`：(1) `functions-and-types.md` / `format-and-prohibitions.md` / `vue-script-setup.md` 明确 `interface` 与内联对象参数采用简短标题 + `@property`/`@param` 嵌套路径全量覆盖；(2) `wrapper-file-purity.md` 增补包装器声明模块最小导出、外部零私有运行时声明与单导出文件同构整体类型 + 适度抽象（引用 ≥ 2 次或自递归才提取最小私有子类型）；(3) 新增 `references/structure/prefer-type-inference.md` 与 `references/structure/inline-object-type-layout.md`，同步更新 `SKILL.md`、`.agents/skills/ts-conventions/` 与 `packages/skills/tests/distribution/vite-plugin-skill.test.mjs`（规则数断言由 `7/14` 更新为 `9/16` 并通过验证）
- [x] T017b [US1] （2026-12-11 增量修订）结合 `005` 统一扫描器（`use-source-scanner.ts`）实践继续完善 `packages/skills/src/coding/ts-conventions/`：(1) 修复 `wrapper-file-purity.md` 覆盖全部单一主导出文件（`export default` 与单一具名 `export function`，≥ 2 导出模块豁免）并对齐 `format-and-prohibitions.md` / `composables-and-wrappers.md` 对单主导出体内平铺辅助函数的注释归属；(2) 新增 `references/structure/avoid-single-use-helpers.md`（克制函数拆分与禁止一次性微小辅助函数）与 `references/structure/compact-object-literal.md`（组合式函数返回对象与扁平对象字面量单行紧凑写法），同步更新 `SKILL.md`、`.agents/skills/ts-conventions/` 与 `vite-plugin-skill.test.mjs`（`ts-conventions` 规则数更新为 `11`，`coding` 四项技能总计 `21` 并通过验证）

**✅ 里程碑 M1 放行门禁（已完成）**: User Story 1（MVP）已获用户明确确认完成并放行，正式解锁 Phase 4（里程碑 M2）。

---

## Phase 4: User Story 2 - 里程碑 M2：通过单条命令一键安装技能包并透传参数 (Priority: P2)

**Goal**: 将 `packages/skills` 的安装入口升级为单条 `curl --proto '=https' --tlslv1.2 -fsSL '<URL>' | bash -s -- ...` 管道一键执行，封装 `main "$@"` 防断流与 `stdin` 干扰，实现 `--help`/`-h`、有效参数过滤与校验后同名技能目录覆盖升级（不写旧名硬编码清理，不保留环境变量兜底与旧两步式契约）。

**Independent Test**: 通过真实标准输入管道执行 `dist/core/install.sh`，独立验证默认安装、版本与 `--no-mount`/`--hidden` 乱序透传、`--help`/`-h`、未知选项及多余参数静默过滤、同名覆盖升级不误删无关技能、以及截断流防半截执行（见 `quickstart.md` M2 节）。

### Tests for User Story 2

- [x] T018 [US2] 新建一键管道安装自动化测试 `packages/skills/tests/distribution/piped-installer.test.mjs`，覆盖 `contracts/piped-installer.md` 全部 6 类场景（默认管道安装、参数乱序透传、`--help`/`-h` 退出 0、未知 `-*`/`--*` 与多余位置参数静默过滤、校验后同名覆盖且保留无关技能、截断脚本文本流零写入），确认在脚本改造前测试失败

### Implementation for User Story 2

- [x] T019 [US2] 重构 `packages/skills/build/core/vite-plugin-curl/install.source.sh`：按 `shell-conventions` 将整份脚本拆分为逻辑分块与顶层具名函数，末尾由 `main()` 串联、末行仅调用 `main "$@"`；通过单一 `option_specs` 参数表统一驱动帮助输出与具名选项解析（任意位置命中 `--help`/`-h` 优先打印用法并退出 `0`；识别 `--version <ver>`/`-v <ver>`/`--version=<ver>`、`--no-mount`、`--hidden`，缺值或未注册选项与裸位置参数静默忽略并回退 `latest`）；在下载、SHA-256 校验与解压全部成功后对已存在同名 `.agents/skills/<name>` 执行 `rm -rf` 再 `cp -R` 覆盖更新，保留其他无关技能目录且不增加环境变量兜底
- [x] T020 [US2] 核验 `packages/skills/build/core/vite-plugin-curl/index.ts` 与 `packages/skills/build/utils/minify-shell-script.ts` 对新版 `install.source.sh` 的压缩输出，并同步更新 `packages/skills/tests/distribution/vite-plugin-skill.test.mjs` 中 `core/install.sh` 压缩与 `bash -n` 语法断言
- [x] T021 [US2] 执行里程碑 M2 独立验收与门禁核验：运行 `packages/skills` 构建、`bash -n packages/skills/dist/core/install.sh`、`piped-installer.test.mjs`、`vite-plugin-skill.test.mjs` 与 ESLint，核对 `SC-003` 并向用户呈现验收证据（注：对外安装文档示例随 M3 `T025` 重写 `packages/skills/README.md` 统一切换为一键管道命令；已由用户手动验收并通过）

**✅ 里程碑 M2 放行门禁（已完成）**: User Story 2 已获用户明确确认通过并放行，正式解锁 Phase 5（里程碑 M3）。

---

## Phase 5: User Story 3 - 里程碑 M3：按启用范围动态扫描 `docs/` 构建树形 MDC 文档包并衔接文档站 (Priority: P3)

**Goal**: 废弃临时指南 `guide.source.md` 与硬编码 `placeholderDocuments`，将面向文档站的 MDC 源文件统一存放于包级 `packages/skills/docs/`、集合级 `src/<dir>/docs/` 与技能级 `src/<dir>/<skill>/docs/`（不固定文件名，动态递归扫描输出至 `dist/docs/`，缺失或空目录静默跳过，各构建模式逻辑一致）；安装归档仅排除技能目录下的 `docs/` 目录并完整保留技能自身 `README.md`，在触及站点消费端节点时暂停衔接 `specs/docs/001-docs-site-framework` 后回流完成联调验收。

**Independent Test**: 执行 `@foundry/skills` 构建与分发测试，验证 `dist/docs/` 树形动态递归产物、占位符替换、缺失/空 `docs/` 静默跳过无告警、`core/payload.gz` 排除技能 `docs/` 且保留技能 `README.md`；在完成 `001-docs-site-framework` 站点侧需求后，联调验证 `apps/docs` 页面与 MDC 组件渲染（见 `quickstart.md` M3 节）。

### Tests for User Story 3

- [x] T022 [US3] 更新 `packages/skills/tests/distribution/vite-plugin-skill.test.mjs` 中的文档构建与归档断言：验证 `dist/docs/` 动态递归扫描包级 `docs/`（不固定文件名）且已替换 `__SKILLS_INSTALL_URL__`、包级 `docs/` 缺少占位符时构建报错、按 `enabled` 动态递归输出 `docs/<packageName>/<rel>` 与 `docs/<packageName>/<skill>/<rel>`、未启用项不输出、已启用但缺 `docs/` 或 `docs/` 为空静默跳过且无告警日志、技能目录 `docs/` 不进入 `core/payload/skill/` 与 `core/payload.gz` 且技能自身 `README.md` 完整保留

### Implementation for User Story 3

- [ ] T023 [US3] [MOVED → `005/P007`] ~~更新 `packages/skills/build/core/vite-plugin-skill/index.ts`：在 `writeBundle` 复制技能目录至 `core/payload/skill/` 时排除技能 `docs/` 目录并保留技能自身 `README.md`~~（**已移交至 `specs/skills/005-skills-acp-test-engine/tasks.md` 的 `P007`**，与 005 的构建引擎重构及 `T007` 过滤 `tests/` 合并统一实施）
- [ ] T024 [US3] [MOVED → `005/P007`] ~~重构 `packages/skills/build/docs/vite-plugin-docs/index.ts` 并删除临时文件 `guide.source.md` 与 `placeholderDocuments`，按 `enabled` 动态递归扫描各级 `docs/` 目录并替换 `__SKILLS_INSTALL_URL__`~~（**已移交至 `specs/skills/005-skills-acp-test-engine/tasks.md` 的 `P007`**，直接复用 005 引擎前置扫描快照统一实现）
- [ ] T025 [P] [US3] 编写包级 MDC 首屏文档 `packages/skills/docs/index.md`（含 YAML frontmatter `title` 与 `description`、`__SKILLS_INSTALL_URL__` 占位符及最新一键管道安装命令与参数说明，优先直接复用 Nuxt UI 现有组件）
- [ ] T026 [P] [US3] 编写集合级 MDC 文档 `packages/skills/src/coding/docs/index.md`（含 YAML frontmatter `title` 与集合概览，优先复用 Nuxt UI 现有组件）
- [ ] T027 [P] [US3] 编写四项技能级 MDC 文档 `packages/skills/src/coding/ts-conventions/docs/index.md`、`packages/skills/src/coding/nuxt-conventions/docs/index.md`、`packages/skills/src/coding/nuxt-ui-styling/docs/index.md` 与 `packages/skills/src/coding/shell-conventions/docs/index.md`（含 YAML frontmatter `title`、适用范围、规则索引与使用方式，优先复用 Nuxt UI 现有组件，并明确列出需在 `apps/docs` 中同步补充的缺失 MDC 组件清单）
- [ ] T028 [US3] 执行 M3 生产端验证（运行 `@foundry/skills` build、check-types、lint 与 `vite-plugin-skill.test.mjs`，核验 `dist/docs/` 树形动态结构、`core/payload.gz` 排除 `docs/` 且保留 `README.md` 与 `SC-004`），确认通过后**暂停本规格**并向用户汇报跨 Spec 移交清单，切换至 `specs/docs/001-docs-site-framework` 完成站点侧 Phase 5/Phase 7、Nuxt UI 组件复用与缺失 MDC 组件同步开发及旧 US5/FR-010 契约同步

**⏸️ 跨 Spec 暂停门禁**: 必须先解决 `specs/docs/001-docs-site-framework` 中相关的技能文档站与 MDC 组件需求，经用户确认后再恢复执行 T029。

- [ ] T029 [US3] 回流本规格执行跨包端到端联调：重新构建 `@foundry/skills` 并运行 `apps/docs` 构建与页面核验（`/skills`、`/skills/coding`、`/skills/coding/ts-conventions`、`/skills/coding/nuxt-conventions`、`/skills/coding/nuxt-ui-styling`、`/skills/coding/shell-conventions`、MDC 组件渲染及未知地址 404），完成里程碑 M3 最终验收并向用户呈现结果

**🛑 里程碑 M3 放行门禁**: User Story 3 端到端验收完毕。**获得用户明确确认 M3 通过后，进入 Phase 6 收口**。

---

## Phase 6: Polish & Cross-Cutting Concerns（收口与全量门禁）

**Purpose**: 跨里程碑质量复核、全量 ESLint 与类型检查以及验证留痕收尾

- [ ] T030 对本次新增与修改的全部受检文件运行全量 ESLint 检查（`pnpm exec eslint --fix` 或工作区 `./node_modules/.bin/eslint`）及 `pnpm --filter @foundry/skills run check-types`、`pnpm --filter @foundry/skills run lint`
- [ ] T031 按 `specs/skills/004-skills-refine-installer-docs/quickstart.md` 执行最终回归核查，逐项确认 `SC-001` 至 `SC-005` 达成情况并整理最终验收记录

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)** → **Phase 2 (Foundational)**：必须先完成基线与构建校验准备，再进入任何里程碑。
- **Phase 3 (M1 / US1)** → **Phase 4 (M2 / US2)** → **Phase 5 (M3 / US3)**：受 `FR-001`、`FR-002` 里程碑门禁约束，必须严格按 M1 → M2 → M3 顺序依次验收放行：
  - M1 解除下游仓库新版技能阻塞；
  - M2 升级安装器一键管道与同名覆盖升级，并供 M3 重写首屏安装命令；
  - M3 在 T028 完成生产端验收后触发跨 Spec 暂停（衔接 `specs/docs/001-docs-site-framework`），完成后回流执行 T029；
- **Phase 6 (Polish)**：依赖全部三个里程碑完成并获用户验收放行。

### Within Each Milestone

- 遵循 `FR-003` 用户一步一步参与原则：每个任务在落盘前/后与用户对齐确认，不跨多步连续静默执行。
- M1 内先完成规则文件（T005–T012），再编写入口 `SKILL.md`（T013）与集合配置/删除旧目录（T014），随后同步仓库引用与测试（T015–T016）并过 M1 门禁（T017）。
- M2 内先写管道测试（T018），再改 `install.source.sh`（T019）与压缩断言（T020），最后过 M2 门禁（T021）。
- M3 内先更新测试断言（T022），再改 `vite-plugin-skill`（T023）与 `vite-plugin-docs`（T024），编写 3 份 MDC `README.md`（T025–T027），过生产端核验并暂停移交 `001-docs-site-framework`（T028），回流完成联调与 M3 门禁（T029）。

### Parallel Opportunities

- M1 中 T005、T006、T007、T008、T009 各自位于独立规则文件，无写冲突，可分组起草后逐份供用户确认；T011 与 T012 同样文件独立。
- M3 中 T025、T026、T027 分别对应包根、集合、技能三份独立 `README.md`，可在 T024 完成后独立起草。

---

## Parallel Example: User Story 1 (里程碑 M1)

```text
# 独立规则文件起草阶段（文件互不冲突，起草后逐份交付用户确认）：
Task: "T005 编写 packages/skills/src/coding/nuxt-conventions/references/reactivity/{declarative-reactivity,no-watchers}.md"
Task: "T006 编写 packages/skills/src/coding/nuxt-ui-styling/references/nuxt-ui/{slot-lookup,tw-prefix}.md"
Task: "T007 编写 packages/skills/src/coding/nuxt-ui-styling/references/unocss/attributify-syntax.md"
Task: "T008 迁移 packages/skills/src/coding/nuxt-ui-styling/references/unocss/attribute-conflicts.md"
Task: "T009 迁移 packages/skills/src/coding/nuxt-ui-styling/references/verification/rule-verification.md"
```

---

## Implementation Strategy

### MVP First（里程碑 M1 优先）

1. 完成 Phase 1（Setup）与 Phase 2（Foundational），每步与用户确认。
2. 逐项完成 Phase 3（M1 / US1：T005–T017）。
3. **停止并验收 M1**：全部检查通过且获用户明确认可后，即可向依赖新版本技能的下游仓库交付 MVP。

### Incremental Milestone Delivery（按里程碑逐级交付）

1. M1 验收放行 → 进入 M2（T018–T021）→ **停止并验收 M2**。
2. M2 验收放行 → 进入 M3 生产端（T022–T028）→ **跨 Spec 暂停衔接 `001-docs-site-framework`** → 回流执行 T029 → **停止并验收 M3**。
3. M3 验收放行 → 完成 Phase 6 收口（T030–T031）。

---

## Notes

- `[P]` 仅标识文件级无冲突；实际实施节奏始终服从 `FR-003`（用户一步一步参与确认）与 `FR-002`（里程碑门禁放行）。
- 每完成一个涉及受检文件变动的任务，必须按宪章原则 I 立即执行 ESLint 校验并确保通过。
- 涉及远端推送、正式发版或外部资源变更时，须另行取得用户明确授权。
