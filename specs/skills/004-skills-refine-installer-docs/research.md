# Phase 0 技术调研：`@foundry/skills` 技能规范重构、一键安装与动态文档包

**Feature**: `004-skills-refine-installer-docs` | **Date**: 2026-12-10

本调研记录里程碑 M1、M2、M3 涉及的核心技术决策、调研依据与被排除的替代方案，确保 Phase 1 设计与后续逐步实施零未知阻塞。

---

## 1. 主流 Agent Skills 规范与领域路由架构（M1）

### Decision

采用 `agentskills.io` 开放规范的三层渐进式披露架构，将原 `vue-reactivity`、`nuxt-ui-styling`、`document-changed-symbols` 合并为统一领域路由技能 `packages/skills/src/frontend/nuxt-conventions`：

- **第 1 层（Frontmatter）**：仅使用开放规范标准顶层字段（`name`、`description`，移除非标准顶层字段 `destructive`），`name` 与目录名严格一致且满足 `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`。
- **第 2 层（薄入口 `SKILL.md`）**：保持精简，只承载领域总纲、触发边界与“开发场景 → `references/<rule>.md`”条件路由表，全部使用标准 Markdown 相对链接 `[...](references/<file>.md)`。
- **第 3 层（单规则单文件 `references/`）**：同一技能下的不同规则按文件名独立拆分，互不混写。

### Rationale

- `packages/skills/build/core/vite-plugin-skill/index.ts` 已对 `SKILL.md` 中指向 `references/`、`assets/`、`scripts/` 的标准 Markdown 相对链接执行构建期死链校验，将细则文件放入 `references/` 并改用标准 Markdown 链接能天然获得构建期防断链保护。
- 领域路由技能可避免把小规则拆得过碎导致改一个 `.vue` 文件时漏触发，同时用薄入口加独立引用文件避免单文件过长稀释模型对关键规则（尤其是注释禁令与样式查证闭环）的遵循率。

### Alternatives Considered

- **保持 3 个独立技能**：修改单个 Nuxt 页面需同时命中多份技能，且下游需要跟踪多套名称。
- **新建非标准目录（如 `rules/`）存放细则**：偏离 `agentskills.io` 标准三目录（`references/`、`assets/`、`scripts/`），且需要额外修改构建插件链接校验白名单。

---

## 2. 「代码单元」注释模型与包装器/回调代码组织规则（M1）

### Decision

在 `nuxt-conventions/references/` 中将注释与代码结构组织拆分为三条互相配合的独立规则文件：

1. `code-unit-comments.md`：以本规格专属概念「代码单元（Code Unit）」划清容器壳与代码单元边界，仅在代码单元正上方写多行中文 JSDoc；容器壳上方、声明内部与代码单元内部一律不写过程性行注释或局部变量注释；实际业务代码禁工具指令注释（仅测试等附属文件按需允许）。
2. `wrapper-file-purity.md`：默认导出包装器文件（如 `export default defineXxx(...)`）的默认导出外部禁止声明任何变量、函数或泛型。
3. `object-callback-flattening.md`：对象属性仅允许简短回调；复杂回调在普通文件中提取为外部命名函数（自动成为代码单元），在默认导出包装器文件中改为回调函数组装并返回对象，将复杂逻辑以代码单元平铺在包装器函数体内（类组合式函数写法）；第三方包装器不支持函数参数时拆分至独立模块导入。

### Rationale

原 `document-changed-symbols` 规则失效源于三处自相矛盾：未禁止函数体内部 `//` 行注释、要求给“每个变量（含局部变量）”写 JSDoc、推荐示例自身在函数体内写了 `// ...`。通过「代码单元」抽象叠加包装器与回调平铺规则，三者形成逻辑闭环：函数体和对象花括号内部始终零注释，复杂逻辑总能落到具名代码单元并获得清晰的多行中文 JSDoc。

### Alternatives Considered

- **仅在原 `document-changed-symbols` 末尾追加“函数内禁写 `//`”**：无法解决“包装器对象内含复杂回调但文件外部又禁声明函数”的结构冲突。
- **对象内回调原地挂 JSDoc**：破坏对象字面量内部零注释的统一规则。

---

## 3. `curl` 一键管道安装、有效参数过滤与同名覆盖升级（M2）

### Decision

对标 `uv`、`rustup`、`Claude Code` 与 `OpenCode` 的管道安装实践，改造 `packages/skills/build/core/vite-plugin-curl/install.source.sh`：

- **对外命令**：
  - 默认：`curl --proto '=https' --tlslv1.2 -fsSL '<URL>/install.sh' | bash`
  - 透传参数：`curl --proto '=https' --tlslv1.2 -fsSL '<URL>/install.sh' | bash -s -- [version] [--no-mount] [--hidden]`
- **防半截执行与防 `stdin` 冲突**：整份脚本包裹在 `main() { ... }; main "$@"` 中，确保 Bash 读完完整脚本流才开始执行，既防网络断流跑半截，又避免子命令消费管道 `stdin`。
- **有效参数过滤策略**：遍历 `"$@"`，识别 `--help`/`-h`（打印用法退出 0）、`--no-mount`、`--hidden`；忽略其余未识别的 `-*`/`--*` 选项；记录首个非空且不以 `-` 开头的参数作为版本标识，忽略多余位置参数，不因额外参数报错阻断。
- **同名覆盖升级**：仅在下载、SHA-256 校验与解压全部成功后，若目标 `.agents/skills/<name>` 已存在（目录或符号链接），先 `rm -rf -- "$installed_path"` 再 `cp -R`，支持重复运行一键命令平滑升级；严禁清空整个 `.agents/skills/`，不写针对历史旧名的定制删除逻辑。
- **压缩兼容性验证**：验证 `packages/skills/build/utils/minify-shell-script.ts` 压缩包裹 `main "$@"` 后的脚本能通过 `bash -n` 并在真实管道执行下语义完全等价。

### Rationale

- `curl --proto '=https' --tlslv1.2 -fsSL` 可避免服务端返回 404/500 错误页被当脚本执行，且防止重定向降级到明文 HTTP。
- `main "$@"` 是 `curl | bash` 安装脚本的行业通用安全封装模式，且与现有 `sh-syntax` AST 压缩器兼容（`canFoldStatement` 保留复合函数体边界）。
- 同名覆盖升级与有效参数过滤消除了重复安装报错和无关参数误判为版本号的痛点，同时保持脚本简洁。

### Alternatives Considered

- **环境变量兜底 + 兼容两步式下载执行**：已明确放弃，减少维护面与测试矩阵。
- **按旧技能名称硬编码删除历史目录**：未来技能再改名会持续累积历史名单，维护成本高且存在误删风险。
- **严格校验未知参数并报错退出**：用户明确选择按需过滤有效参数，避免被额外透传参数阻塞。

---

## 4. 动态扫描 MDC `README.md` 构建树形文档包与跨 Spec 协同（M3）

### Decision

- **废弃临时指南，重写首屏源**：删除 `packages/skills/build/docs/vite-plugin-docs/guide.source.md`，使用 MDC 语法重写 `packages/skills/README.md`，保留 `__SKILLS_INSTALL_URL__` 占位符，由 `vite-plugin-docs` 替换为同次 `core/download-base.txt` 提供的 HTTPS 安装入口地址并输出 `dist/docs/index.md`（若占位符缺失则构建失败）。
- **按 `enabled` 动态扫描树形文档**：重构 `packages/skills/build/docs/vite-plugin-docs/index.ts`，移除硬编码 `placeholderDocuments`，复用 `scanCollections(mode, ...)` 与 `scanSkills(mode, ...)` 仅扫描当前模式已启用集合与已启用技能目录下的 `README.md`：
  - `packages/skills/README.md` → `dist/docs/index.md`（对应 `/skills`）
  - `packages/skills/src/<dir>/README.md` → `dist/docs/<packageName>/index.md`（对应 `/skills/<packageName>`）
  - `packages/skills/src/<dir>/<skill>/README.md` → `dist/docs/<packageName>/<skill>.md`（对应 `/skills/<packageName>/<skill>`）
  - 缺少 `README.md` 时静默跳过，不报错、不输出告警。
- **安装归档隔离**：`packages/skills/build/core/vite-plugin-skill/index.ts` 复制技能目录到 `core/payload/skill/<collection>/<skill>` 时，使用 `cp(..., { filter })` 排除技能根目录的 `README.md`，防止面向文档站的 MDC 文档落盘到目标项目 `.agents/skills/`。
- **MDC 组件复用与跨 Spec 暂停衔接**：各级 `README.md` 优先直接使用 Nuxt UI 现有组件，不重复封装；仅在 Nuxt UI 缺少所需展示组件时于 `apps/docs` 中同步开发 MDC 内容组件。M3 完成 `packages/skills` 文档包生产并触及站点消费验收节点时，暂停本规格，先处理 `specs/docs/001-docs-site-framework` 中的 Phase 5/Phase 7、MDC 组件及旧 US5/FR-010 契约同步，再回流完成本规格最终验收。

### Rationale

- `apps/docs/content.config.ts` 已配置 `skills` 集合扫描 `node_modules/@foundry/skills/dist/docs/`（`prefix: '/skills'`，排除 `README.md`），上述树形路径与 `specs/docs/001-docs-site-framework/contracts/site-navigation.md` 100% 契合。
- 复用 `scanCollections` / `scanSkills` 保证文档包与安装归档对 `development` / `release` / `production` 三种模式的启用集合与技能口径完全一致。

### Alternatives Considered

- **直接渲染 `SKILL.md` 作为文档站正文**：`SKILL.md` 面向编码助手指令编排而非面向人类阅读的站点文档，职责不同。
- **在本规格中直接重写 `apps/docs` 全套技能页面**：会与 `specs/docs/001-docs-site-framework` 的 Phase 5/Phase 7 任务冲突，采用“暂停衔接再回流”最清晰。

---

## 5. 现有仓库受影响文件与同步清单

经全仓扫描，以下文件受 M1/M2/M3 直接影响，将在各自里程碑中逐步同步：

- **M1**：
  - `packages/skills/src/frontend/nuxt-conventions/`（新建 `SKILL.md` 与 `references/*.md`）
  - `packages/skills/src/frontend/collection.config.ts`（更新启用技能为 `nuxt-conventions`）
  - 删除 `packages/skills/src/frontend/vue-reactivity/`、`packages/skills/src/frontend/nuxt-ui-styling/`、`packages/skills/src/coding/`
  - `AGENTS.md`（同步技能名称与规则说明）
  - 根 `package.json` 的 `skills:link`（检查并指向 `packages/skills/src`，确保本地 `.agents/skills/` 同步链路可用）
  - 测试文件：`packages/skills/tests/distribution/vite-plugin-skill.test.mjs`、`entry-discovery.test.mjs`、`mvu-c.mjs`、`collections.test.mjs`
- **M2**：
  - `packages/skills/build/core/vite-plugin-curl/install.source.sh`
  - `packages/skills/build/core/vite-plugin-curl/index.ts`（核验压缩后语法与占位符替换）
  - `packages/skills/tests/distribution/`（新增/更新管道一键安装、参数过滤、帮助与同名覆盖升级测试）
- **M3**：
  - `packages/skills/README.md`（MDC 重写）
  - 删除 `packages/skills/build/docs/vite-plugin-docs/guide.source.md`
  - `packages/skills/build/docs/vite-plugin-docs/index.ts`（动态扫描重构）
  - `packages/skills/build/core/vite-plugin-skill/index.ts`（复制技能至 payload 时排除技能根 `README.md`）
  - `packages/skills/src/frontend/README.md` 与 `packages/skills/src/frontend/nuxt-conventions/README.md`
  - `packages/skills/tests/distribution/vite-plugin-skill.test.mjs`（更新文档构建与归档隔离断言）
  - 暂停衔接 `specs/docs/001-docs-site-framework`（站点侧树形目录、集合/技能页、MDC 组件与旧 US5 契约同步）
