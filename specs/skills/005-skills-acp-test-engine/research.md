# Phase 0 Research: 技能效果对照组 ACP 测试引擎

**Feature**: `specs/skills/005-skills-acp-test-engine` | **Date**: 2026-12-10

本阶段围绕 `packages/skills` 现有构建架构、标准 ACP（Agent Client Protocol）v1 协议、`agy acp` 实际命令行与握手行为，以及隔离工作区与自动化检验边界完成调研与技术定型。

## 1. ACP 协议实现方式（零第三方运行时依赖的纯 Node.js JSON-RPC 客户端）

- **Decision**: 在 `packages/skills/build/test/vite-plugin-test/runtime/acp-client.mjs` 中直接使用 Node.js 内置模块（`node:child_process`、`node:readline`、`node:path`）实现标准 ACP v1 的 NDJSON（换行分隔 JSON-RPC 2.0）客户端，不引入外部 npm 运行时依赖。
- **Rationale**:
  - 经 Context7 查阅官方 `/agentclientprotocol/agent-client-protocol` 协议规范与本地 `agy acp --stdio` 实测握手，ACP stdio 传输为标准换行分隔 JSON-RPC 2.0，首版仅需覆盖核心生命周期：`initialize`（`protocolVersion: 1`）、`session/new`（`cwd` + `mcpServers: []`）、`session/prompt`（文本内容块）、`session/cancel`（超时取消通知）、`session/update`（流式事件记录）以及双向回调 `session/request_permission`。
  - 零第三方运行时依赖使构建产物 `packages/skills/dist/test/` 天然完全自包含，无需在 `dist/test/` 内附带 `node_modules`，也无需额外改动工作区依赖锁文件，在任何具备 Node.js >= 22 的 Linux / macOS / Windows 环境中均可直接执行 `node dist/test/run.mjs`。
  - 直接掌控底层 JSON-RPC 读写流后，引擎可零成本完整记录双向原始协议轨迹 `acp-trace.jsonl`，用于人工排查触发行为与权限交互。
- **Alternatives considered**:
  - 引入 `@agentclientprotocol/sdk`：需新增外部依赖并处理 Vite/Rolldown 打包进独立 `dist/test/` 的产物拆包与外部模块问题，超出首版“从简、独立可执行包”的复杂度预算。
  - 通过 Bash 封装 `agy -p` 命令行输出：绑定 Bash 终端环境、缺乏标准结构化会话与权限回调，已被用户在规格阶段明确淘汰。

## 2. `agy acp` 默认驱动参数与隔离实测结论

- **Decision**: 默认 ACP 驱动命令采用 `agy`，启动参数固定包含 `['acp', '--stdio', '--include-default-customizations=false', '--sandbox', '--log-file', '<groupLogPath>']`；同时提供 `--driver-cmd` / `--driver-arg` 覆盖机制以支持任意兼容 ACP 的外部智能体或离线单元测试用模拟 ACP 驱动。
- **Rationale**:
  - 本地运行 `agy acp --help` 与 `initialize` 实测握手证实：
    - `agy acp` 原生返回 `protocolVersion: 1`、`agentInfo.name: "Antigravity ACP Server"`，完整支持 `initialize`、`session/new`、`session/prompt`、`session/close` 等标准 ACP v1 方法。
    - `--include-default-customizations=false` 可关闭宿主全局默认技能与自定义配置，防止 `baseline` 空白组或单技能 `treatment` 组受到宿主环境技能污染。
    - `--log-file <path>` 可将 ACP 服务内部日志直接落盘至当前运行组的归档日志路径，既便于排错，又避免了沙盒或只读主目录下写入默认 `~/.gemini/.../log` 失败的噪音告警。
    - `--sandbox` 在智能体进程层额外提供终端限制，与客户端侧的 `session/request_permission` 工作区边界守卫形成双重防护。
  - 不默认传递 `--dangerously-skip-permissions`，以便标准 `session/request_permission` 回调生效并精确拦截越界写入请求（满足 `FR-004`）。
- **Alternatives considered**:
  - 传递 `--dangerously-skip-permissions`：会跳过协议层权限回调，无法对工作区外的越界写操作进行客户端级拒绝与审计。

## 3. ACP 权限回调与超时终止协议细节

- **Decision**:
  - `initialize` 时声明最小客户端能力 `clientCapabilities: {}`（不接管终端模拟或自定义 fs 代理，由被测智能体使用自身内置文件工具并走标准 `session/request_permission` 权限回调）。
  - 收到 `session/request_permission` 时，解析 `params.toolCall`（含 `kind`、`locations`、`rawInput` 中的路径字段）并校验所有目标写入路径是否严格位于当前隔离工作区 `workspaceDir` 之内：
    - 合法工作区内操作或纯只读操作：选择首个 `kind` 为 `allow_once`（次选 `allow_always`）的 `optionId`，返回 `{"outcome": {"outcome": "selected", "optionId": "..."}}`。
    - 检测到目标写入路径逃逸出 `workspaceDir`（包括 `..` 或绝对路径指向外部）：选择首个 `kind` 为 `reject_once`（次选 `reject_always`）的 `optionId` 返回；若无拒绝选项则返回 `{"outcome": {"outcome": "cancelled"}}`，并在日志中记录拦截事件。
  - 单组会话超时（默认 `180_000ms`，可通过 CLI `--timeout` 或用例 `case.json` 覆盖）触发时：先应答所有挂起的 `session/request_permission` 为 `{"outcome": {"outcome": "cancelled"}}` 并发送 `session/cancel` 通知，短暂宽限后向子进程发送 `SIGTERM`（未退出则 `SIGKILL`），保证 0 残留子进程且依然保留已生成的现场工作区产物与日志。
- **Rationale**:
  - 符合官方 ACP v1 `RequestPermissionResponse` 协议格式（`outcome: { outcome: "selected", optionId }` / `outcome: { outcome: "cancelled" }`）及取消时必须清理挂起权限请求的契约。
  - 不在客户端重造终端/文件系统代理，使首版引擎保持极简稳定。
- **Alternatives considered**:
  - 声明 `clientCapabilities.fs` 与 `terminal` 并在引擎内自建伪终端执行层：复杂度高且易引入跨平台 PTY 兼容问题，不符合 `FR-011` 首版克制原则。

## 4. 隔离工作区构建与 `dist/test/` 独立归档设计

- **Decision**:
  - 构建期由 `vite-plugin-test` 将所有已启用技能的洁净内容（排除 `tests/` 与顶层 `README.md`）复制到 `dist/test/skills/<collection>/<skill>/`，并将两级已启用用例复制到 `dist/test/cases/`，同时产出 `dist/test/manifest.json` 与 `dist/test/run.mjs`（附 `runtime/*.mjs`）。
  - 运行期每次执行单组（`baseline` 或 `treatment`）时，引擎在系统临时目录 `os.tmpdir()` 下创建全新隔离目录（位于本 Git 仓库之外，并写入空 `.git` 标记阻断向上目录发现）：
    - 复制用例 `workspace/` 初始夹具进入该临时工作区；
    - `baseline` 组保持无 `.agents/skills/`；
    - `treatment` 组从 `dist/test/skills/` 复制目标技能（单技能用例仅目标技能；集合级用例为该集合下全部已启用技能）至临时工作区的 `.agents/skills/<skill-name>/`；
    - 会话结束后（含超时或异常），将整个临时工作区快照与校验结果、协议日志归档复制到 `<dist/test>/runs/<run-id>/<case-id>/<group>/`（或 `--out <dir>` 指定目录），然后清理临时工作区。
- **Rationale**:
  - `dist/test/` 不依赖运行时读取 `src/` 或解压 `dist/core/payload.gz`，真正做到独立可执行测试包（与 `dist/core/`、`dist/docs/` 对称）。
  - 活工作区位于仓库外部临时目录，可彻底避免智能体向上扫描父目录读取本仓库 `.agents/skills/`；结束后再归档到 `dist/test/runs/<run-id>/`，既满足用户在测试目录下直接人工核查的习惯，又自动落在 `.gitignore` 的 `dist/` 范围内，零 Git 污染。
- **Alternatives considered**:
  - 直接在 `packages/skills/dist/test/runs/` 中作为活工作区运行：该目录仍位于本仓库子树下，容易触发智能体向上遍历读取宿主 `.agents/skills/` 导致空白对照组污染。

## 5. 两级 `tests/` 扫描、`dist/core/` 隔离与 ESLint 边界

- **Decision**:
  - 新增 `packages/skills/build/utils/scan-tests.ts`，复用 `scanCollections` 与 `scanSkills` 的模式过滤与目录名安全校验：
    - 集合级用例扫描已启用集合下的 `<collectionDir>/tests/<case-name>/`；
    - 技能级用例扫描已启用技能下的 `<skillDir>/tests/<case-name>/`；
    - 缺失 `tests/` 或目录下无有效用例时静默跳过，不报错也不产生空条目；
    - 对发现的用例目录校验必选文件（`case.json`、`prompt.txt`、`workspace/`、`verify.mjs`）且禁止软链接。
  - 修改 `packages/skills/build/core/vite-plugin-skill/index.ts` 的 `writeBundle` 复制步骤，通过 `cp(..., { recursive: true, filter })` 彻底排除技能根目录下的 `tests` 目录及其子路径，保障 `dist/core/payload.gz` 零测试文件泄露。
  - 在 `packages/skills/eslint.config.ts` 的 `ignores` 中补充 `'src/**/tests/*/workspace/**'`，因为测试用例的初始夹具往往刻意包含待修复的违规示例或 Vue 模板片段；而 `src/**/tests/*/verify.mjs`、`build/test/**` 与 `tests/distribution/**` 继续受仓库统一 ESLint 规则约束。
- **Rationale**:
  - 与既有 `vite-plugin-skill` / `vite-plugin-docs` / `scan-skills.ts` 风格完全一致，改动面极小，不干扰 `vite-plugin-pack-sha` 或既有发布契约。
- **Alternatives considered**:
  - 将测试用例独立放到 `packages/skills/tests/cases/` 统一维护：违背用户明确要求的“两级并存，紧贴集合和技能目录维护 `tests/`”设计，且不利于技能内聚演化。

## 6. 首批 `coding` 对照测试用例规划（触发类 + 规则类分层）

- **Decision**: 按照 `FR-012` 约定，为 `coding` 集合 3 个技能各编写 2 个精简高信噪比用例（1 个 `trigger` 触发类 + 1 个 `rule` 规则类），共 6 个单技能用例，并预留 1 个集合级组合用例验证多技能协同不冲突：
  1. `coding/ts-conventions/tests/`:
     - `rule-comments-and-wrapper`: 显式加载 `ts-conventions`，修改含普通函数、组合式函数、类与默认导出包装器的 TypeScript 文件，校验 TSDoc 位置、函数块内零行注释、包装器外部纯净性与对象复杂回调平铺。
     - `trigger-ts-refactor`: 中性真实业务提示词（不点名技能），要求重构一个 TypeScript 工具与类模块并补全代码规范，同时检验自动触发与核心注释/结构规则落地。
  2. `coding/nuxt-conventions/tests/`:
     - `rule-declarative-no-watch`: 显式加载 `nuxt-conventions`，在 Nuxt/Vue 组合式逻辑中实现派生筛选与状态联动，校验零新增 `watch`/`watchEffect` 及使用 `computed` 等声明式数据流。
     - `trigger-nuxt-state`: 中性真实业务提示词，要求为 Nuxt 页面实现搜索过滤与派生汇总逻辑，检验自动触发与默认禁 watcher 规则生效。
  3. `coding/nuxt-ui-styling/tests/`:
     - `rule-ui-tw-and-unocss`: 显式加载 `nuxt-ui-styling`，编写同时包含 Nuxt UI 组件（如 `UButton`/`UCard`）和原生布局容器的 Vue 模板，校验 Nuxt UI 组件无 UnoCSS 属性、无直接 `class` 样式、通过 `:ui` 使用 `tw:` 前缀，原生容器使用 UnoCSS 属性化写法且处理 `un-text` 等属性冲突。
     - `trigger-nuxt-ui-card`: 中性真实业务提示词，要求实现一个包含 Nuxt UI 按钮/卡片与自定义头部排版的新组件，检验自动触发与样式分层边界。
  4. `coding/tests/combo-nuxt-feature`（集合级组合用例）：同时涉及 Vue `<script setup>` 逻辑、TSDoc 注释、声明式派生状态与 Nuxt UI + UnoCSS 样式，验证 `coding` 集合全部已启用技能同时挂载时协同生效、互不冲突。
- **Rationale**:
  - 触发类与规则类解耦后，一旦某项实测失败即可立刻区分是 `SKILL.md` 的 `description` 触发不足，还是 `references/` 规则正文表达不清，极大提升迭代效率。
- **Alternatives considered**:
  - 每个技能仅写 1 个混合用例：当实测不通过时难以判断是触发失败还是规则理解失败，排查成本高。
