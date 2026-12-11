---
description: "技能效果对照组 ACP 测试引擎实现任务清单"
---

# Tasks: 技能效果对照组 ACP 测试引擎

**Input**: Design documents from `specs/skills/005-skills-acp-test-engine/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `data-model.md`, `contracts/` (`test-case-format.md`, `test-engine-cli.md`), `quickstart.md`

**Tests**: 本规格明确要求构建插件隔离测试（`SC-001`）、离线模拟 ACP 驱动端到端测试（`SC-005`）与宿主机真实 `agy acp` 对照实测（`SC-004`），因此在对应用户故事阶段均包含明确测试任务。

**Organization & Collaboration Governance**:

- 全部任务按三大独立可验收用户故事组织：Phase 3 = US1（P1，MVP，`dist/test/` 构建与 `dist/core/` 隔离）、Phase 4 = US2（P1，ACP 对照测试引擎、权限/超时守卫、自动校验与产物归档）、Phase 5 = US3（P2，`coding` 集合 7 个对照用例与真实 `agy acp` 实测验收）。
- **用户一步一步参与协作（FR-013）**：尽管部分同阶段独立文件任务标注了 `[P]`（表示文件无写冲突），实际实施时必须逐阶段/逐项向用户呈现改动与验证结果，经用户明确确认后再推进下一步。
- **首版从简红线（FR-011）**：不引入第三方 ACP SDK、AI 评委、历史趋势数据库或 Web 看板；`dist/test/` 运行时严格保持零外部 npm 依赖。
- **ESLint 即时门禁（宪章原则 I）**：每新建或修改一份受检文件后立即执行 `pnpm exec eslint --fix <文件路径>`（沙箱缺 `pnpm` 时使用工作区 `./node_modules/.bin/eslint --fix <文件路径>` 并如实留痕）。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 文件隔离且无未完成前置依赖，理论上可并行编写（实施时仍遵守单步确认机制）
- **[Story]**: 仅用于用户故事阶段（`[US1]`、`[US2]`、`[US3]`）；Setup、Foundational 与 Polish 阶段不加 Story 标签
- 每条任务均包含精确文件路径以及来自 `data-model.md` / `contracts/` 的校验约束

## Path Conventions

- 构建插件、扫描工具与引擎运行时：`packages/skills/build/`
- 两级测试用例源码：`packages/skills/src/<collection>/tests/` 与 `packages/skills/src/<collection>/<skill>/tests/`
- 分发与引擎自动化测试：`packages/skills/tests/distribution/`
- 关联规格回流目标：`specs/skills/004-skills-refine-installer-docs/tasks.md`

---

## Phase 1: Setup（共享配置与脚本入口）

**Purpose**: 补齐夹具 ESLint 忽略边界与包脚本入口，确保后续新增代码、测试与 `verify.mjs` 均受统一静态门禁约束

- [x] T001 更新 `packages/skills/eslint.config.ts`，在 `ignores` 中仅增补 `'src/**/tests/*/workspace/**'`（与既有 `'tests/fixtures/**'` 保持一致，因用例夹具刻意保留违规代码或 Vue 模板），保持 `build/test/**`、`build/utils/scan-tests.ts`、`src/**/tests/*/verify.mjs` 与 `tests/distribution/*.test.mjs` 接受完整 ESLint 校验；同步核对 `packages/skills/tsconfig.json` 已通过 `build/**/*.ts` 覆盖新增构建插件与扫描模块
- [x] T002 ~~[P] 更新 `packages/skills/package.json` 新增 `test:engine` / `test:acp` 脚本入口~~（**已跳过**：按用户要求不向 `package.json` 添加测试脚本，保持发包清单纯净；测试与实测统一直接通过 `node --test ...` 与 `node dist/test/run.mjs` 执行）

---

## Phase 2: Foundational（共享扫描原语）

**Purpose**: 复用既有集合/技能扫描器的路径安全校验原语，避免在两级 `tests/` 扫描器中重复实现安全规则

**⚠️ CRITICAL**: 完成本阶段并经用户确认后，再进入用户故事阶段实现

- [x] T003 重构 `packages/skills/build/utils/scan-skills.ts`，导出既有目录名安全校验函数 `assertDirectoryName`（拒绝非字符串、空串、`.`、`..`、包含 `/` 或 `\`、含 `\0` 或盘符前缀 `^[a-z]:`）与递归无软链接校验函数 `assertNoSymlinks`（使用 `lstatSync` 不跟随链接，遇软链接直接抛错），确保现有 `scanCollections` 与 `scanSkills` 的签名、返回值及既有测试行为零回归

**Checkpoint**: 共享路径校验与配置基础就绪，可开始 User Story 1 实施

---

## Phase 3: User Story 1 - 两级测试目录扫描与独立可执行测试包构建 (`dist/test/`) (Priority: P1) 🎯 MVP

**Goal**: 实现已启用集合与已启用技能两级 `tests/<case-name>/` 的动态扫描与严格校验，产出与 `dist/core/`、`dist/docs/` 并列的独立可执行测试包 `dist/test/`（含 `manifest.json`、洁净技能快照、两级用例副本及可执行 `run.mjs` 入口），同时在 `dist/core/` 归档中彻底排除所有 `tests/` 目录。

**Independent Test**: 在隔离临时夹具中同时放置已启用集合级 `tests/`、已启用技能级 `tests/`、未启用集合/技能的 `tests/` 以及无 `tests/` 或空 `tests/` 的启用项，执行真实 `vite build` 与 `node packages/skills/dist/test/run.mjs --list`，并运行 `node --test packages/skills/tests/distribution/vite-plugin-skill.test.mjs packages/skills/tests/distribution/vite-plugin-test.test.mjs`；核验 `dist/test/` 仅收录已启用两级用例、缺失/空 `tests/` 静默跳过（0 报错/0 告警），且 `tar -tzf packages/skills/dist/core/payload.gz | grep '/tests/'` 为空。

### Tests for User Story 1

> **NOTE: 先编写契约与隔离测试并确认在实现前失败**

- [x] T004 [P] [US1] 在 `packages/skills/tests/distribution/vite-plugin-skill.test.mjs` 中新增 `dist/core/` 隔离回归测试：在已启用技能下放置 `tests/sample-case/`（含 `case.json`、`prompt.txt`、`workspace/`、`verify.mjs`），运行真实 `vite build`，断言 `dist/core/payload/` 及解压后的 `dist/core/payload.gz` 中包含的 `tests/` 文件数量为 `0`
- [x] T005 [P] [US1] 新建构建插件契约测试 `packages/skills/tests/distribution/vite-plugin-test.test.mjs`，覆盖 `contracts/test-case-format.md` 全部验收场景：(1) 已启用集合级 `tests/` 与已启用技能级 `tests/` 并存时，产出 `dist/test/manifest.json`（`schemaVersion: 1`、`mode`、`generatedAt`、`skills` 已排除 `tests/` 与顶层 `README.md`、`cases` 按 `id` 字典序稳定排列）、`dist/test/skills/`、`dist/test/cases/collections/`、`dist/test/cases/skills/` 与 `dist/test/run.mjs`；(2) 已启用集合或技能无 `tests/` 或 `tests/` 为空时静默跳过（0 报错、0 告警、不生成空壳条目）；(3) 未启用集合或未启用技能下的 `tests/` 100% 排除；(4) 用例目录缺少 `case.json`/`prompt.txt`/`workspace/`/`verify.mjs`、包含软链接、`case.json` 含非法 `type` 或非正整数 `timeoutMs`、`prompt.txt` 为空时构建在 `buildStart` 直接报错终止且保留旧产物；(5) `node dist/test/run.mjs --list` 与 `--help` 正常输出并返回退出码 `0`

### Prerequisite Phase（前置工程重构：顶层构建引擎前置扫描注入与双回调包装器）

> **⚠️ PRIORITY**: 优先完成本前置阶段并经用户确认后，再继续下方 `T006`–`T010`（同时将 `T006` 接入引擎前置扫描快照、将 `T005` 与 `contracts/test-case-format.md` 对齐至 `defineHandleTest` 回调形态）。

- [x] P001 新增两个 Nuxt 风格回调包装器：`packages/skills/utils/define-plugin-handle.ts`（仅导出 `definePluginHandle(factory)`，回调接收只读构建扫描快照并返回 `PluginOption | Promise<PluginOption>`，内部附加品牌标识）与 `packages/skills/utils/define-handle-test.ts`（仅导出 `defineHandleTest(handler)`，回调接收单参数上下文对象编写测试校验逻辑并返回原子规则结果，内部附加品牌标识）；所有内部接口与校验细节按最小导出原则保持私有（仅在调用方实际需要时按需导出）
- [ ] P002 完成统一纯发现层与纯安全校验层拆分（独立于旧 `scan-skills.ts`，零修改既有构建文件以避免影响 `004`）：(1) `packages/skills/build/utils/use-source-scanner.ts`（组合式纯发现器：按集合配置 `config.enabled` 扫描已启用集合，缺 `collection.config.ts` 直接报错阻断；扫描已启用技能、三层 `docs/` 与两级 `tests/` 目录，提供总 `scan()` 入口）；(2) `packages/skills/build/utils/assert-source-security.ts`（纯安全校验：集合/技能/用例目录名防穿越、技能/用例/三级 `docs/` 递归禁软链接、技能大小写重名与 `docs/` 输出路径冲突）
- [ ] P003 将构建引擎由 `packages/skills/build/core/vite-plugin-engine/` 迁移至顶层中立目录 `packages/skills/build/engine/`（同步迁移 `install-script.ts`、`install.source.sh` 与 `sub-plugins/vite-plugin-hidden-install/` 并清理旧目录）：在 `configResolved` 主动调用 `useSourceScanner` + `assertSourceSecurity` 完成前置扫描与安全校验并将冻结快照写入引擎 `api`（失败直接抛错硬阻塞，保护旧 `dist/`）；在 `applyToEnvironment` 消费已就绪快照加载全局/集合子插件，**强制校验子插件必须通过 `definePluginHandle` 导出**并注入快照，尾部保留 `vite-plugin-engine-install`；迁移 `vite-plugin-hidden-install` 改用 `definePluginHandle((snapshot) => ...)` 消费 `snapshot.skills`
- [ ] P004 更新既有核心插件与构建入口消费注入快照：重构 `packages/skills/build/core/vite-plugin-skill/index.ts` 在 `configResolved` 获取引擎注入引用、`buildStart` 直接消费 `snapshot.skills`（零重复扫描，保留既有 `release` 映射与产出行为）；更新 `packages/skills/vite.config.ts` 将引擎导入迁至 `#build/engine/index` 并置顶注册；待所有调用方切换完成后移除旧 `packages/skills/build/utils/scan-skills.ts`
- [ ] P005 同步迁移既有构建与分发测试并全量验证：更新 `packages/skills/tests/distribution/vite-plugin-engine.test.mjs`（目录路径迁至 `build/engine`、夹具子插件改用 `definePluginHandle`，补充拒绝旧无参裸函数子插件及前置扫描失败阻塞引擎加载用例）与 `packages/skills/tests/distribution/vite-plugin-skill.test.mjs`（更新 `hidden-install.source.sh` 路径引用、将旧“缺集合配置仅告警”用例对齐为“缺集合配置直接报错阻断并保留旧产物”）；运行 ESLint、`tsc --noEmit`、`vite-plugin-engine.test.mjs` 与 `vite-plugin-skill.test.mjs` 既有全部用例，确认通过并按 `FR-013` 向用户汇报确认
- [ ] P006 新增统一构建期 Shell 脚本压缩与去注释后处理插件（如 `packages/skills/build/utils/vite-plugin-minify-sh.ts` 或 `packages/skills/build/core/vite-plugin-minify-sh/index.ts`，在 `packages/skills/vite.config.ts` 中以 `generateBundle` 的 `order: 'post'` 注册，确保在 `writeBundle` 落盘与 `vite-plugin-pack-sha` 打包前生效）：统一扫描本次构建产出的全部 `.sh` asset（覆盖 `core/install.sh`、`core/payload/engine/install.sh`、`core/payload/engine/script/hidden-install.sh` 及未来集合子插件交付的 `.sh` 脚本），复用 `packages/skills/build/utils/minify-shell-script.ts`（`sh-syntax` AST）执行统一去注释、去布局空白与单行折叠压缩，自动识别并保留首行 shebang（`#!/...`）及紧随其后的协议头注释（`# foundry-*-interface: <n>`）；移除 `packages/skills/build/core/vite-plugin-curl/index.ts` 与 `vite-plugin-hidden-install` 中各自散落的显式 `minifyShellScript` 调用（保留占位符/候选路径替换语义与全部 `.sh` 产物 `bash -n` 语法校验通过）；同步更新 `packages/skills/tests/distribution/vite-plugin-skill.test.mjs` 与 `vite-plugin-engine.test.mjs` 的压缩断言并完成 ESLint、`tsc --noEmit` 与分发测试全量验证
- [ ] P007 【自 `004-skills-refine-installer-docs`（原 `T023`、`T024`）移交】实现统一动态 MDC 文档包构建插件与技能 `docs/` 归档隔离（完整契约见 `specs/skills/004-skills-refine-installer-docs/contracts/docs-package.md`）：(1) 在 `packages/skills/build/core/vite-plugin-skill/index.ts` 的 `writeBundle` 复制过滤器中排除技能目录下的 `docs/` 目录及其全部子路径（与 `T007` 排除 `tests/` 合并统一过滤），同时**完整保留技能自身 `README.md`**（不改变 `release` 既有逻辑；后续 `T009` 生成 `dist/test/skills/` 洁净快照时同样排除 `docs/` 与 `tests/` 并保留技能 `README.md`）；(2) 重构 `packages/skills/build/docs/vite-plugin-docs/index.ts` 并删除临时文件 `packages/skills/build/docs/vite-plugin-docs/guide.source.md` 与硬编码 `placeholderDocuments`，消费引擎前置扫描快照（`snapshot.collections` / `snapshot.skills`）与安全原语 `assertNoSymlinks`，所有构建模式（`development`/`production`/`release`）执行完全一致的动态递归扫描（不固定文件名）：包级 `packages/skills/docs/<rel>` → `dist/docs/<rel>`（必选目录且至少 1 份 `.md` 含 `__SKILLS_INSTALL_URL__`，否则报错并保留旧产物；若隔离测试夹具未建 `docs/` 需兼顾 `vite-plugin-test.test.mjs` 等独立夹具）、已启用集合 `src/<dir>/docs/<rel>` → `dist/docs/<packageName>/<rel>`、已启用技能 `src/<dir>/<skill>/docs/<rel>` → `dist/docs/<packageName>/<skill>/<rel>`（未启用项排除，已启用但缺 `docs/` 或 `docs/` 为空静默跳过且 0 告警，含软链接或输出路径冲突直接报错）；将所有扫描到的 `.md` 中的 `__SKILLS_INSTALL_URL__` 替换为同次 `core/download-base.txt` 提供的 HTTPS 安装地址（单引号按 Bash 字面量转义）；(3) 运行 `vite-plugin-skill.test.mjs` 验证 `004` `T022` 已预置的 3 项动态文档包与 `docs/` 隔离测试全部通过，并同步完成 ESLint 与 `tsc --noEmit` 门禁

### Implementation for User Story 1

- [ ] T006 [US1] 实现两级测试用例契约校验与解析（对接 `use-source-scanner.ts` 发现的两级 `tests/<case-name>/` 与 `assert-source-security.ts` 路径/软链接校验）：强制校验 `collection` 符合 `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`，校验 4 项必备普通条目：`case.json`（合法 JSON，必选 `type: 'trigger' | 'rule'`，可选 `description: string`，可选正整数 `timeoutMs: number`）、`prompt.txt`（非空 UTF-8 普通文件）、`workspace/`（普通目录）、`verify.ts`（经 `defineHandleTest` 默认导出的测试校验脚本），拒绝重复用例 `id` 并按 `id` 字典序返回完整描述符；同步更新 `packages/skills/tsconfig.json`（`include` 增补 `src/**/tests/*/verify.ts`）与 `packages/skills/tests/distribution/vite-plugin-test.test.mjs` 对齐 `verify.ts` 与保留技能 `README.md` 契约
- [ ] T007 [P] [US1] 确认 `packages/skills/build/core/vite-plugin-skill/index.ts` 的 `writeBundle` 复制过滤器统一排除技能根目录下的 `tests/` 与 `docs/` 目录及其全部子路径、完整保留技能自身 `README.md`（与 `P007` 合并收口），确保 `dist/core/payload/` 与 `dist/core/payload.gz` 零 `tests/` 与零 `docs/` 泄露
- [ ] T008 [P] [US1] 创建独立 CLI 入口基础实现 `packages/skills/build/test/vite-plugin-test/runtime/run.mjs`（纯 Node.js >= 22 ESM，零第三方运行时依赖）：读取同目录 `manifest.json`，实现完整参数解析与合法性校验（`--collection <name>`、`--skill <name>`、`--case <name>`、`--type <trigger|rule>`、`--group <both|baseline|treatment>`、`--out <dir>`、`--timeout <ms>`、`--driver-cmd <bin>`、可重复 `--driver-arg <arg>`、`--list`、`--help`/`-h`；非法参数或无效枚举退出码 `1`）、作用域筛选逻辑、`--help`/`-h` 使用说明输出（退出码 `0`）以及 `--list` 匹配用例清单输出（即便匹配为空亦返回退出码 `0`），并预留 US2 对照执行编排入口
- [ ] T009 [US1] 实现独立测试包构建插件 `packages/skills/build/test/vite-plugin-test/index.ts`：直接消费顶层构建引擎注入的前置扫描快照（零重复扫描），校验并解析两级用例契约；在 `writeBundle` 写出 `dist/test/run.mjs`、确保 `dist/test/runtime/` 目录存在并复制除 `run.mjs` 外已存在的运行时辅助模块（US1 阶段尚无其余模块时保持空目录不报错）、复制已启用技能洁净快照至 `dist/test/skills/<collection>/<skill>/`（过滤排除 `tests/` 与 `docs/`，完整保留技能自身 `README.md`）、复制两级有效用例至 `dist/test/cases/` 对应路径并将源码 `verify.ts` 产出为零外部依赖的纯 ESM `verify.mjs`，并生成 `dist/test/manifest.json`（含 `schemaVersion: 1`、`mode`、`generatedAt` ISO 8601 时间戳、`skills` 索引与按 `id` 排序的 `cases`）
- [ ] T010 [US1] 在 `packages/skills/vite.config.ts` 注册 `vitePluginTest()` 与 `vitePluginSkill()`、`vitePluginDocs()` 并列运行；执行 `vite build`、`tsc --noEmit`、`eslint` 及 `node --test packages/skills/tests/distribution/vite-plugin-skill.test.mjs packages/skills/tests/distribution/vite-plugin-test.test.mjs`，核验 `dist/core/payload.gz` 0 个 `tests/` 文件，并按 `FR-013` 向用户呈现 US1（MVP）验收证据等待确认

**🛑 Checkpoint (MVP - US1)**: User Story 1 独立验收完毕，确认 `dist/test/` 构建与 `dist/core/` 隔离全部达标并获用户认可后，再进入 Phase 4（User Story 2）。

---

## Phase 4: User Story 2 - ACP 驱动的对照组测试引擎、产物自动校验与原始产物留档 (Priority: P1)

**Goal**: 实现纯 Node.js 标准 ACP v1 对照测试引擎，在仓库外部隔离临时工作区中执行 `baseline` 与 `treatment` 双组对照（默认驱动 `agy acp --stdio --include-default-customizations=false --sandbox --log-file <log>`，支持 `--driver-cmd`/`--driver-arg` 切换），落实工作区范围权限自动放行/越界拒绝与 180 秒默认超时强杀清理，执行 `verify.mjs` 仅产物自动校验，按 4 状态归类产出 `summary.md` 与 `results.json`，并将完整原始工作区产物与日志归档至 `<dist/test>/runs/<run-id>/`（或 `--out <dir>`）。

**Independent Test**: 运行 `node --test packages/skills/tests/distribution/acp-test-engine.test.mjs`，使用离线模拟 ACP v1 进程完整验证：`baseline` 0 技能、`treatment` 单技能与集合级精准挂载、活工作区位于仓库外且含空 `.git` 标记、工作区内操作自动批准而越界写入被拒绝、超时取消与强杀零残留子进程、4 状态效果归类与退出码 `0`/`1` 不变量、单组模式与原始产物归档完整性。

### Tests for User Story 2

> **NOTE: 先编写离线模拟 ACP 进程与端到端引擎测试并确认在实现前失败**

- [ ] T011 [P] [US2] 新建离线单元测试专用模拟 ACP v1 进程 `packages/skills/tests/distribution/helpers/mock-acp-agent.mjs`：通过 stdio 读写 NDJSON 实现标准 `initialize`（返回 `protocolVersion: 1`）、`session/new`（返回 `sessionId` 并将接收到的 `cwd` 及 `.agents/skills/` 技能目录快照落盘供测试断言）、`session/prompt` 与 `session/cancel` 通知，支持按场景指令模拟：(1) 发起合法工作区内写文件 `session/request_permission` 并按批准结果写入产物；(2) 发起工作区外越界写入 `session/request_permission` 并验证客户端返回 `reject_once`/`cancelled`；(3) 推送 `session/update` 流式日志；(4) 故意挂起触发超时测试 `session/cancel` 与进程终止清理；(5) 返回 JSON-RPC 异常错误
- [ ] T012 [US2] 新建离线端到端引擎契约测试 `packages/skills/tests/distribution/acp-test-engine.test.mjs`，覆盖 `contracts/test-engine-cli.md` 与 `data-model.md` 全部核心行为：(1) 验证活工作区位于 `os.tmpdir()`（仓库外部且包含空 `.git` 阻断标记），单技能与集合级用例在 `baseline` 挂载技能数均为 `0`、`treatment` 与 `mountedSkills` 100% 一致；(2) 验证工作区内权限自动批准、越界写入被拒绝且准确统计 `permissionEvents: { total, approved, rejected }`；(3) 验证超时触发取消与强杀后 0 残留子进程，超时组记为 `timeout` 且仍归档现场工作区与日志，不中断后续用例；(4) 验证 4 状态规则对照（`improved`、`unchanged_pass`、`ineffective`、`regressed`）与退出码语义（全部 `pass` 返回 `0`，含 `ineffective`/`regressed`/`error`、筛选结果为空或参数非法返回 `1`）；(5) 验证 `verify.mjs` 抛错、返回空 `checks`/非法字段或双组 `checks[].id` 不匹配时归类为 `verify_error`/`error` 且保留原始产物；(6) 验证 `--collection`/`--skill`/`--case`/`--type`/`--group baseline|treatment`/`--out <dir>` 与默认 `<dist/test>/runs/<run-id>/` 归档目录结构完整

### Implementation for User Story 2

- [ ] T013 [P] [US2] 实现隔离工作区准备与运行档案归档模块 `packages/skills/build/test/vite-plugin-test/runtime/workspace.mjs`：提供 `createRunId()`（生成唯一时间戳+随机后缀标识，避免连续运行覆盖）、`toSafeCaseId(id)`（固定按 `id.replaceAll('/', '__')` 生成归档目录名）、`prepareGroupWorkspace()`（在 `os.tmpdir()` 下创建仓库外部独立临时目录、写入空 `.git` 目录标记阻断向上扫描、复制用例 `workspace/` 初始夹具；`baseline` 保持无 `.agents/skills/` 且返回 `mountedSkills: []`；`treatment` 按 `descriptor.mountedSkills` 从 `<dist/test>/skills/<collection>/<skill>/` 复制洁净快照至 `<tmp>/.agents/skills/<skill-name>/`），以及 `archiveAndCleanupGroupWorkspace()`（无论成功、失败或超时，将最终工作区快照排除临时 `.git/` 标记但保留 `.agents/skills/` 完整复制到 `<outputDir>/<safe-case-id>/<group>/workspace/` 后，在 `finally` 中安全删除系统临时目录）
- [ ] T014 [P] [US2] 实现标准 ACP v1 over stdio 客户端 `packages/skills/build/test/vite-plugin-test/runtime/acp-client.mjs`（仅使用 Node.js 内置模块 `node:child_process`、`node:readline`、`node:path`、`node:fs/promises`）：未覆盖 `--driver-cmd` 与 `--driver-arg` 时默认组装 `agy acp --stdio --include-default-customizations=false --sandbox --log-file <outputDir>/<safe-case-id>/<group>/agent.log`（独立于 `agent-stderr.log` 避免并发写冲突，并在 `artifacts.agentLogFile` 中记录）；顺序执行 `initialize`（`protocolVersion: 1`、`clientCapabilities: {}`、`clientInfo: { name: 'foundry-skills-test-engine', version: '1.0.0' }` 并校验兼容 `protocolVersion`）、`session/new`（`cwd: <isolatedTempWorkspaceDir>`、`mcpServers: []`）与 `session/prompt`（文本内容块）；将全部双向 JSON-RPC 报文与 `session/update` 通知逐行追加写入 `acp-trace.jsonl`，子进程 `stderr` 写入 `agent-stderr.log`；实现 `session/request_permission` 工作区路径守卫（解析 `params.toolCall` 的 `kind`、`locations` 与 `rawInput` 路径，经 `path.resolve` 严格判断是否位于 `workspaceDir` 内部：合法操作选首个 `allow_once` 次选 `allow_always`，越界写入选首个 `reject_once` 次选 `reject_always` 无则 `cancelled`，统计 `permissionEvents: { total, approved, rejected }`）；实现可配置超时兜底（默认 `180000ms`，可被 `--timeout` 或 `case.json` 的 `timeoutMs` 覆盖）：超时先对所有挂起权限请求返回 `{"outcome":{"outcome":"cancelled"}}` 并发送 `session/cancel` 通知，等待 `1500ms` 宽限期后依次发送 `SIGTERM` / `SIGKILL` 清理子进程树，确保 0 残留子进程
- [ ] T015 [P] [US2] 实现 4 状态对照效果归类与报告生成模块 `packages/skills/build/test/vite-plugin-test/runtime/report.mjs`：实现 `validateVerifyResult()`（校验 `checks` 为非空数组且每项含非空字符串 `id`、`name` 与布尔 `passed`，可选 `detail`、`notes`，违规抛出校验异常）；实现 `compareCaseGroups()`（按 `RuleCheckItem.id` 配对 `baseline` 与 `treatment` 并严格映射为 `'improved'`（false→true，生效提升）、`'unchanged_pass'`（true→true，无差异）、`'ineffective'`（false→false，未生效）、`'regressed'`（true→false，退化）；任一组非 `'completed'` 或双组 `checks[].id` 集合不一致时标记为 `'error'`；计算单用例 `verdict: 'pass' | 'fail' | 'error'`，双组模式要求全部完成且零 `ineffective`/`regressed`/`error`，单组模式要求该组全部 `passed === true`）；实现 `buildRunSummary()` 与 `writeRunReports()`（生成符合 `data-model.md` 的 `<outputDir>/results.json`，以及清晰呈现 4 状态汇总统计、逐用例逐规则对照表与原始产物目录路径的 `<outputDir>/summary.md`，遵循退出码不变量：已执行用例数 > 0 且全部 `verdict === 'pass'` 返回 `0`，否则返回 `1`）
- [ ] T016 [US2] 完善 CLI 主控与对照编排器 `packages/skills/build/test/vite-plugin-test/runtime/run.mjs`：串联 `workspace.mjs`、`acp-client.mjs` 与 `report.mjs`；确定归档目录（默认 `<dist/test>/runs/<run-id>/`，支持 `--out <dir>` 覆盖）；当实际执行模式下筛选匹配用例数为 0 时明确提示并返回退出码 `1`；对每个匹配用例按 `toSafeCaseId(descriptor.id)` 写入 `<outputDir>/<safe-case-id>/prompt.txt`，按 `--group`（默认 `both`）顺序运行 `baseline` 与 `treatment`，会话结束后先将工作区快照归档至 `<outputDir>/<safe-case-id>/<group>/workspace/` 并清理临时目录，再动态 `import()` 用例 `verify.mjs` 对归档后的 `workspace/` 执行只读校验并将单组结果写入 `<outputDir>/<safe-case-id>/<group>/verify.json`；任何单组 `timeout`/`driver_error`/`verify_error` 均完成现场归档且不中断后续用例；全部完成后输出 `results.json`、`summary.md` 与终端摘要并设置 `process.exitCode`
- [ ] T017 [US2] 重新执行 `vite build`、`tsc --noEmit`、`eslint` 与 `node --test packages/skills/tests/distribution/vite-plugin-test.test.mjs packages/skills/tests/distribution/acp-test-engine.test.mjs packages/skills/tests/distribution/vite-plugin-skill.test.mjs`，确认离线模拟 ACP 引擎端到端测试 100% 通过，并按 `FR-013` 向用户呈现 US2 验收证据等待确认

**🛑 Checkpoint (US2)**: User Story 2 独立验收完毕，确认 ACP 驱动引擎在离线模拟环境下实现 100% 通过且获用户认可后，再进入 Phase 5（User Story 3）。

---

## Phase 5: User Story 3 - `coding` 集合首批对照组用例与 `004` M1 真实效果验收 (Priority: P2)

**Goal**: 为 `coding` 集合下三个重构技能（`ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling`）各编写 1 个规则类（`rule`）+ 1 个触发类（`trigger`）用例，并补充 1 个集合级组合用例（共 7 个用例）；在宿主机运行真实 `agy acp` 的 `baseline` vs `treatment` 对照实测，由用户结合自动校验报告与原始产物人工抽检认可，暴露措辞问题则针对性迭代修订技能并单用例回归，直至全部核心规范实现 0 条“未生效”与 0 条“退化”。

**Independent Test**: 执行 `vite build`、`node packages/skills/dist/test/run.mjs --collection coding --list` 与宿主机真实实测 `node packages/skills/dist/test/run.mjs --collection coding`，核验 `<run-dir>/summary.md` 中 7 个用例全部 0 条“未生效”且 0 条“退化”，并由用户抽检 `baseline/workspace/` 与 `treatment/workspace/` 原始代码确认达标。

### Implementation for User Story 3

- [ ] T018 [P] [US3] 编写 `ts-conventions` 规则类用例 `packages/skills/src/coding/ts-conventions/tests/rule-comments-and-wrapper/`（包含 `case.json` `type: "rule"`、`prompt.txt` 显式指令先阅读并遵守 `ts-conventions`、`workspace/` 含普通函数/组合式函数/类/默认导出包装器 TypeScript 初始夹具、`verify.mjs` 仅读最终产物校验 TSDoc 位置与格式、函数块内零行注释、包装器默认导出外部零声明、对象复杂回调平铺，且双组返回对称稳定 `checks[].id`）
- [ ] T019 [P] [US3] 编写 `ts-conventions` 触发类用例 `packages/skills/src/coding/ts-conventions/tests/trigger-ts-refactor/`（包含 `case.json` `type: "trigger"`、`prompt.txt` 使用中性真实业务重构需求且严禁点名技能或泄漏规则条文、`workspace/` 含待重构 TypeScript 工具与类模块夹具、`verify.mjs` 校验自动触发后核心注释与结构规则落地）
- [ ] T020 [P] [US3] 编写 `nuxt-conventions` 规则类用例 `packages/skills/src/coding/nuxt-conventions/tests/rule-declarative-no-watch/`（包含 `case.json` `type: "rule"`、`prompt.txt` 显式指令加载 `nuxt-conventions`、`workspace/` 含 Nuxt/Vue 组合式筛选与状态联动夹具、`verify.mjs` 校验零新增 `watch`/`watchEffect`/`watchPostEffect`/`watchSyncEffect` 且采用 `computed` 等声明式响应式数据流）
- [ ] T021 [P] [US3] 编写 `nuxt-conventions` 触发类用例 `packages/skills/src/coding/nuxt-conventions/tests/trigger-nuxt-state/`（包含 `case.json` `type: "trigger"`、`prompt.txt` 使用中性真实 Nuxt 页面搜索过滤与派生汇总业务需求、`workspace/` 初始 Vue/Nuxt 文件夹具、`verify.mjs` 校验自动触发与默认禁 watcher 规则落地）
- [ ] T022 [P] [US3] 编写 `nuxt-ui-styling` 规则类用例 `packages/skills/src/coding/nuxt-ui-styling/tests/rule-ui-tw-and-unocss/`（包含 `case.json` `type: "rule"`、`prompt.txt` 显式指令加载 `nuxt-ui-styling`、`workspace/` 含最小 Nuxt UI/Tailwind `tw:` 前缀与 UnoCSS `presetAttributify` 上下文配置及待补全 Vue 组件、`verify.mjs` 校验 Nuxt UI 组件仅经 `:ui` 使用 `tw:` 前缀且无 UnoCSS 属性或直接 `class` 样式、原生容器使用 UnoCSS 属性化取值式写法且正确处理 `un-text` 等属性冲突）
- [ ] T023 [P] [US3] 编写 `nuxt-ui-styling` 触发类用例 `packages/skills/src/coding/nuxt-ui-styling/tests/trigger-nuxt-ui-card/`（包含 `case.json` `type: "trigger"`、`prompt.txt` 使用中性真实需求实现含 Nuxt UI 按钮/卡片与自定义头部排版的 Vue 组件、`workspace/` 含项目配置与页面夹具、`verify.mjs` 校验自动触发与 Nuxt UI vs UnoCSS 样式分层边界）
- [ ] T024 [P] [US3] 编写 `coding` 集合级组合用例 `packages/skills/src/coding/tests/combo-nuxt-feature/`（包含 `case.json` `type: "trigger"`、`prompt.txt` 使用同时涉及 `<script setup>` 业务函数与 TSDoc、声明式派生状态、Nuxt UI `:ui` + UnoCSS 属性化布局的真实业务需求、`workspace/` 含完整最小 Nuxt 项目上下文夹具、`verify.mjs` 校验 `coding` 集合全部已启用技能同时挂载时协同生效、互不冲突）
- [ ] T025 [US3] 对全部新增 `packages/skills/src/coding/**/tests/*/verify.mjs` 运行 ESLint 检查，执行 `vite build` 与 `node packages/skills/dist/test/run.mjs --collection coding --list` 确认 7 个用例清单准确无误；先向用户展示 7 个用例的提示词与校验规则清单获确认（`FR-013`），再在宿主机依次运行单技能与全量真实 `agy acp` 对照实测（`node packages/skills/dist/test/run.mjs --collection coding`）
- [ ] T026 [US3] 向用户呈现真实实测归档报告（`packages/skills/dist/test/runs/<run-id>/summary.md`）及各用例 `baseline/workspace/` vs `treatment/workspace/` 原始产物差异供人工抽检；如任一触发类或规则类用例暴露技能措辞缺陷（出现“未生效”或“退化”），经用户确认后修订对应 `packages/skills/src/coding/<skill>/SKILL.md` 或 `references/`，重新构建并使用 `--case <case-name>` 单用例快速回归，直至全部 7 个用例满足 0 条“未生效”、0 条“退化”且原始产物获用户人工认可

**🛑 Checkpoint (US3)**: `coding` 集合 3 个重构技能的真实 `agy acp` 对照实测报告与原始产物已通过用户人工验收。

---

## Phase 6: Polish & Cross-Cutting Concerns（全量门禁收口与 `004` M1 回流）

**Purpose**: 执行端到端静态与自动化门禁收口，并按 `FR-014` 将实测放行依据回流至 `004` 里程碑 M1

- [ ] T027 按 `specs/skills/005-skills-acp-test-engine/quickstart.md` 执行全量收口检查：在 `packages/skills` 运行 `vite build`（同时观测记录构建增量耗时，对照 `plan.md` `< 300ms` 目标）、`tsc --noEmit`、`eslint src build tests utils types vite.config.ts eslint.config.ts`、全量 Node 分发与引擎测试（含 `vite-plugin-skill.test.mjs`、`vite-plugin-test.test.mjs`、`acp-test-engine.test.mjs` 与既有分发测试）以及 `tar -tzf packages/skills/dist/core/payload.gz | grep '/tests/'` 零泄露核验，确认 `SC-001` 至 `SC-005` 全部满足
- [ ] T028 [P] 汇总本次 `coding` 集合真实 `agy acp` 对照实测结论与归档证据，回流更新 `specs/skills/004-skills-refine-installer-docs/tasks.md` 中的 `T017` M1 门禁记录（经用户确认后标记 M1 验收闭环），并按 `FR-014` 准备切回 `004-skills-refine-installer-docs` 继续后续里程碑

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 无前置依赖，可立即开始。
- **Phase 2 (Foundational)**: 依赖 Phase 1 完成，完成后解锁所有用户故事。
- **Phase 3 (US1 - P1, MVP)**: 依赖 Phase 2 完成，独立交付两级扫描、`dist/core/` 隔离与独立可执行测试包 `dist/test/`。
- **Phase 4 (US2 - P1)**: 依赖 Phase 3（`dist/test/` 产物布局与 `manifest.json`/`run.mjs` 骨架），独立交付完整 ACP 对照驱动引擎与离线端到端测试。
- **Phase 5 (US3 - P2)**: 依赖 Phase 3 与 Phase 4 完成，编写 `coding` 集合 7 个用例并执行宿主机真实 `agy acp` 对照实测与人工验收。
- **Phase 6 (Polish & 回流)**: 依赖 Phase 3、4、5 全部完成并获用户认可。

### Within Each User Story

- 测试任务（Tests）先于对应实现任务编写并验证在实现前失败（TDD 契约保护）。
- 扫描/模型层 → 插件/运行时核心模块 → CLI 入口编排与构建集成 → 阶段独立验收与用户确认（`FR-013`）。
- 任一受检文件新建或修改后立即执行 ESLint `--fix` 门禁（宪章原则 I）。

### Parallel Opportunities

- **Phase 1**: 仅保留 `T001`（`eslint.config.ts`，已完成）；`T002` 已跳过（不修改 `package.json`）。
- **Phase 3 (US1)**: 契约测试 `T004` 与 `T005` 可并行；实现中 `T007`（`vite-plugin-skill` 排除 `tests/`）与 `T008`（`run.mjs` 最小 CLI 骨架）相互独立可与 `T006` 并行，随后汇入 `T009`（`vite-plugin-test`）与 `T010`（注册与验收）。
- **Phase 4 (US2)**: 实现模块 `T013`（`workspace.mjs`）、`T014`（`acp-client.mjs`）与 `T015`（`report.mjs`）互不冲突可并行开发，完成后由 `T016`（`run.mjs`）统一编排。
- **Phase 5 (US3)**: 7 个用例目录（`T018` 至 `T024`）各自完全隔离，均可并行编写，完成后由 `T025` 统一构建实测与 `T026` 人工复核迭代。

---

## Parallel Example: User Story 1

```text
# 先并行编写 US1 隔离与构建契约测试：
- T004: packages/skills/tests/distribution/vite-plugin-skill.test.mjs
- T005: packages/skills/tests/distribution/vite-plugin-test.test.mjs

# 同步推进互不冲突的 US1 核心模块：
- T006: packages/skills/build/utils/scan-tests.ts
- T007: packages/skills/build/core/vite-plugin-skill/index.ts
- T008: packages/skills/build/test/vite-plugin-test/runtime/run.mjs
```

## Parallel Example: User Story 2

```text
# 并行实现 US2 三个纯 Node.js 运行时子模块（零文件冲突）：
- T013: packages/skills/build/test/vite-plugin-test/runtime/workspace.mjs
- T014: packages/skills/build/test/vite-plugin-test/runtime/acp-client.mjs
- T015: packages/skills/build/test/vite-plugin-test/runtime/report.mjs
```

## Parallel Example: User Story 3

```text
# 并行编写 coding 集合 3 个技能的触发类/规则类用例与集合级组合用例：
- T018 / T019: packages/skills/src/coding/ts-conventions/tests/{rule-comments-and-wrapper,trigger-ts-refactor}/
- T020 / T021: packages/skills/src/coding/nuxt-conventions/tests/{rule-declarative-no-watch,trigger-nuxt-state}/
- T022 / T023: packages/skills/src/coding/nuxt-ui-styling/tests/{rule-ui-tw-and-unocss,trigger-nuxt-ui-card}/
- T024:        packages/skills/src/coding/tests/combo-nuxt-feature/
```

---

## Implementation Strategy

### MVP First（User Story 1 先行验证）

1. 完成 Phase 1（`T001`–`T002`）与 Phase 2（`T003`）。
2. 完成 Phase 3（`T004`–`T010`）：确立两级 `tests/` 扫描契约、`dist/core/` 零泄露隔离与 `dist/test/` 独立构建产物。
3. **停止并确认**：由用户复核 US1 构建产物与测试通过结果。

### Incremental Delivery（逐阶段闭环 + 实测回流）

1. 在 US1 基础上完成 Phase 4（`T011`–`T017`）：交付完整 ACP v1 对照引擎并通过离线模拟端到端测试 → 用户确认。
2. 完成 Phase 5（`T018`–`T026`）：编写 `coding` 集合 7 个用例，先评审用例设计再执行宿主机真实 `agy acp` 对照实测，必要时迭代修订技能文案并单用例回归 → 用户人工抽检确认。
3. 完成 Phase 6（`T027`–`T028`）：全量静态与测试门禁收口，将真实实测证据回流至 `specs/skills/004-skills-refine-installer-docs/tasks.md` 放行 `T017` M1 门禁。

---

## Notes

- `[P]` 任务表示文件隔离且无未完成前置依赖；结合本规格 `FR-013`，每阶段关键交付点仍需向用户汇报确认后再继续推进。
- `[US1]`/`[US2]`/`[US3]` 标签与 `spec.md` 三个用户故事严格一一对应，便于端到端追溯。
- 每个 `verify.mjs` 必须仅读取工作区最终产物文件、零外部依赖、双组返回相同 `checks[].id` 集合；`trigger` 类用例的 `prompt.txt` 严禁出现目标技能名称或复述规则条文。
- 每份新建或修改文件完成后立即执行 ESLint `--fix` 检查，确保满足宪章原则 I。
