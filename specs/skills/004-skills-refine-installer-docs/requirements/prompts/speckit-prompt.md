# `@foundry/skills` 技能规范重构、一键安装与文档包构建 Spec Kit 提示词

根据以下已对齐的需求与调研结论，为 `packages/skills` 起草完整的功能规格说明书。先读取 `AGENTS.md`、`.specify/memory/constitution.md`、`packages/skills/` 当前源码与构建插件，以及关联规格 `specs/docs/001-docs-site-framework/spec.md`、`specs/docs/001-docs-site-framework/contracts/site-navigation.md` 和 `specs/docs/001-docs-site-framework/tasks.md`。

按仓库约定设置 `SPECIFY_FEATURE_DIRECTORY`，将规格归入 `specs/skills/004-<功能名>/`。在创建目标 spec 目录后，将原始需求 `.tmp/2026-12-10/a.md` 重命名并移动到 `<spec-dir>/requirements/raw/2026-12-10-original-request.md`，将本提示词 `.tmp/2026-12-10/speckit-prompt.md` 移动到 `<spec-dir>/requirements/prompts/speckit-prompt.md`，并在 `<spec-dir>/requirements/README.md` 建立出处索引，移动时保持原文不变。遵循宪章要求，每创建或修改受检文件后立即执行 `pnpm exec eslint --fix <文件路径>`。当前阶段工作止于 `spec.md` 与规格质量检查。

## 整体范围、里程碑划分与协作约束

本期所有需求合并为单一 Spec，**原始需求中的每一组大需求对应一个独立里程碑（M1 / M2 / M3）**，按优先级依次推进并逐个里程碑验收：

1. **里程碑 M1（P1，最高优先，解除下游仓库阻塞）**：审查、合并并规范化 `packages/skills` 中的前端与编码技能，修复注释规则失效问题，使其具备发版给其他依赖仓库使用的质量。
2. **里程碑 M2（P2）**：将 `packages/skills` 的安装方式升级为 `curl` 一键管道执行与 CLI 参数透传。
3. **里程碑 M3（P3，含跨 Spec 协同暂停点）**：在 `packages/skills` 中重写首屏文档并实现基于 MDC 语法的动态 `README.md` 树形文档包构建，并与 `specs/docs/001-docs-site-framework` 联动验收。

### 里程碑逐步验收与用户全程参与要求

- **按里程碑门禁推进**：每个里程碑必须定义清晰、可独立核验的验收条件与交付结果；上一个里程碑经用户明确验收通过前，不得自动进入下一个里程碑。
- **用户一步一步参与实施**：在后续 `plan.md`、`tasks.md` 与实际实施阶段，必须将每个里程碑拆解为粒度清晰、可逐项确认的单步动作；实施过程中不得一次性跨多步连续静默推进，每一步涉及关键决策或落盘改动后须向用户呈现实际变更与验证结果，经用户确认后再继续下一步。

## 里程碑 M1（P1）：技能定位重构、规范化与注释规则修复

### 单个 Skill 定位与集合收拢

- 确立“领域路由型 Skill（薄入口 `SKILL.md`）+ 单规则单文件（`references/<rule>.md`）”的渐进式披露组织方式，作为本仓库基础规则集合 Skill 的设计标准：入口文件负责领域触发与场景路由，细则按单一规则拆入独立文件，兼顾触发召回率与单规则遵循率。
- 将以下 3 项原有技能合并为一个统一的 Nuxt 领域基础规则 Skill，目录与声明名统一为 **`packages/skills/src/frontend/nuxt-conventions`**（`name: nuxt-conventions`），后续所有 Nuxt 通用规范均归入该技能下按规则分文件维护：
  - `packages/skills/src/frontend/vue-reactivity`
  - `packages/skills/src/frontend/nuxt-ui-styling`
  - `packages/skills/src/coding/document-changed-symbols`
- 移除 `packages/skills/src/coding/business-node-delivery` 与整个 `packages/skills/src/coding/` 集合。
- 同步更新 `packages/skills/src/frontend/collection.config.ts`、仓库 `AGENTS.md` 中的技能名称与规则引用，以及依赖旧集合或旧技能名称的构建与分发测试。`workflow`、`profile`、`eval` 等其余集合不在本次重构与删除范围内。

### 对照主流 Agent Skills 规范（`agentskills.io`）修复与目录优化

- Frontmatter 严格遵循标准顶层字段（`name`、`description` 等），移除非标准顶层字段（如原有的 `destructive: false`）。
- `SKILL.md` 仅承担入口总纲、适用范围与“开发场景 → 规则文件”的显式条件加载编排，避免把完整规则正文堆叠在入口文件中；所有附件引用统一使用标准 Markdown 相对链接 `[...](references/<file>.md)`，确保被 `vite-plugin-skill` 的附件链接完整性检查覆盖。
- 同一 Skill 内的不同规则不得混写在同一文件中，须按职责以清晰的文件名拆分至 `references/` 目录（例如响应式数据流、Nuxt UI 组件样式、UnoCSS 属性化与属性冲突、样式查证与生效验证、JSDoc 注释规范与函数块内注释禁令等）。
- 清理影响跨仓库复用的既有瑕疵：
  - 去除“适用于本仓库”等局限于当前仓库的表述，改为适用于目标项目并按项目实际配置为准；
  - 移除硬编码的项目产物路径（如原 `rule-verification.md` 中的 `apps/playground/.output/public/_nuxt/*.css`）；
  - 清理与 TS/JS/Vue 适用范围矛盾的内容（如原测试词中的 Python 示例），以及不适合随技能归档分发给下游 Agent 的测试提示词文件。

### 注释规则失效修复

原 `document-changed-symbols` 规则失效的直接原因包括：仅禁止对象/接口/枚举成员内部写注释而未明确禁止函数体/代码块内写 `//` 行注释、要求给“每个变量（含局部变量）”补 JSDoc 导致与“注释收拢到函数上方”冲突，以及推荐示例自身在函数体内写了 `// ...`。并入 `nuxt-conventions` 后的注释规则必须明确且无矛盾地约束：

- 外层声明（函数、方法、类、接口、类型别名、枚举、模块/组件顶层变量与常量、导出符号等）在新增或语义变化时，正上方必须具备准确的多行中文 JSDoc（`/** ... */`），不得以单行 JSDoc 或 `//` 替代。
- 禁止在声明内部（对象字面量属性、interface/type 属性、枚举成员、泛型参数）以及**函数/方法/代码块内部**书写过程性行注释（`//`、`/* */`）或局部变量注释；逻辑意图、约束与业务说明统一收拢到外层声明上方的多行 JSDoc。
- **实际业务代码中禁止出现工具指令注释**（如 `eslint-disable`、`@ts-expect-error`、`@ts-ignore`、`@vite-ignore` 等）；仅测试文件等附属文件在确有必要时允许使用工具指令。
- 规则文档需提供无自相矛盾的正误对照示例与完成前 diff 自检清单。

## 里程碑 M2（P2）：优化 `@packages/skills` 的 `curl` 一键安装与参数透传

### 调研依据与目标体验

对照主流 CLI 与 Agent 工具（`uv`、`rustup`、`Claude Code`、`OpenCode`、`mise`）的一键安装实践，取消现有“先 `curl -o install.sh` 再 `bash install.sh`”的两步操作，改为标准 `curl` 管道一键执行与 CLI 参数透传：

- 默认安装：`curl --proto '=https' --tlslv1.2 -fsSL '<安装入口 URL>' | bash`
- 参数透传：`curl --proto '=https' --tlslv1.2 -fsSL '<安装入口 URL>' | bash -s -- [version] [--no-mount] [--hidden]`

### 脚本改造与边界约束

- 改造 `packages/skills/build/core/vite-plugin-curl/install.source.sh`（并核验经 `minifyShellScript` 压缩后语义完全一致）：
  - 整份脚本使用 `main() { ... }; main "$@"` 包裹，确保网络断流时不执行半截脚本，同时避免子命令误消费管道 `stdin`；
  - 完整透传并正确解析 `version`、`--no-mount`、`--hidden`；
  - 补齐 `--help` / `-h` 使用说明，并对未知的 `--*` 选项显式报错退出（避免误判为版本号）。
- **明确不包含**：不增加环境变量兜底传参，也不保留旧版两步式下载执行的向后兼容契约。同步更新相关分发测试与文档中的安装命令示例。

## 里程碑 M3（P3）：`@packages/skills` 动态 MDC 文档包构建与跨 Spec 协同

### 文档包构建需求

- **重写首屏文档**：旧 `packages/skills/build/docs/vite-plugin-docs/guide.source.md` 为临时文档，直接废弃移除；使用 MDC 语法重写 `packages/skills/README.md`，支持在构建期将安装入口地址占位符替换为同次构建交付的实际 HTTPS 安装地址，由其构建生成 `dist/docs/index.md` 渲染 `@apps/docs` 的技能包首屏（`/skills`）。
- **动态扫描生成树形文档包**：重构 `packages/skills/build/docs/vite-plugin-docs/`，移除硬编码的 `placeholderDocuments`，按当前 Vite 构建 mode 的 `enabled` 过滤规则（与 `scanCollections` / `scanSkills` 一致）动态扫描集合与技能目录下的 `README.md`（均使用 MDC 语法），生成树形 `dist/docs/` 文档结构：
  - 首屏：`packages/skills/README.md` → `dist/docs/index.md`（对应 `/skills`）
  - 集合文档：`packages/skills/src/<collection>/README.md` → `dist/docs/<collection>/index.md`（对应 `/skills/<collection>`）
  - 技能文档：`packages/skills/src/<collection>/<skill>/README.md` → `dist/docs/<collection>/<skill>.md`（对应 `/skills/<collection>/<skill>`）
- **缺失处理规则**：严格按 `enabled` 过滤；已启用的集合或技能若缺少 `README.md`，静默跳过，不报错也不输出警告。
- **安装归档与文档源隔离**：`vite-plugin-skill` 打包技能进入 `core/payload/skill/` 时排除技能目录内的 `README.md`，避免面向文档站的 MDC 文件被安装到目标项目的 `.agents/skills/` 中。
- 为本次已启用的集合（`frontend`）与技能（`nuxt-conventions`）编写符合 MDC 语法的 `README.md`。

### 与 `specs/docs/001-docs-site-framework` 的关联暂停与衔接

- `@packages/skills` 产出的 `dist/docs/` 路径结构严格对齐 `specs/docs/001-docs-site-framework/contracts/site-navigation.md` 与 `apps/docs/content.config.ts`（`prefix: '/skills'`）。
- 在规格的依赖与执行边界中明确记录跨 Spec 协同规则：**本次 Spec 推进到依赖 `specs/docs/001-docs-site-framework` 的节点（站点侧两级树形侧栏、集合页与技能详情页真实渲染、MDC 渲染支持、正式文档包接入，以及将其旧 US5/FR-010 契约同步更新为按 `enabled` 过滤且缺失 `README.md` 静默跳过）时，暂停本次 Spec，先处理 `specs/docs/001-docs-site-framework` 中的相关需求，完成后再继续推进并收口本次 Spec。**

## 规格编写要求

- 输出与三大里程碑一一对应的可独立验证 User Stories（M1/P1 → M2/P2 → M3/P3）与 Given/When/Then 验收场景，以及完整的 Edge Cases、Functional Requirements、Key Entities（如适用）和可度量 Success Criteria。
- 为 M1、M2、M3 分别定义独立的里程碑验收标准与门禁条件，并在规格的约束/协作条款中固化“按里程碑逐步验收、实施过程由用户一步一步参与确认（每步对齐并核验后再推进下一步）”的要求，传递至后续 Plan 与 Tasks 阶段。
- 明确覆盖构建校验、附件链接校验、分发与管道安装测试、`README.md` 不进入技能安装归档的校验，以及 `AGENTS.md` 与跨 Spec 衔接的验收边界。
- 在创建 spec 目录后，按开头约定移动并重命名原始需求与本提示词文件至 `<spec-dir>/requirements/`。
