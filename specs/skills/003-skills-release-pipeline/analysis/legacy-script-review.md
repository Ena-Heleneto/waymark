# T004 旧脚本引用核查

2026-11-25。核查 `1bcc1bd35c0447e888c87180ccad149b0eb9f7fd` 及同版工作区的 `packages/skills/script`。目录共 15 项，包含 10 份可执行源码、4 份配套说明和 1 个空占位文件。当前主线发布包不依赖旧脚本。旧 Node 入口经显式测试覆盖仍有真实调用，其他旧验证脚本还有内部依赖、可覆盖的测试路径和历史证据。当前建议保留 `old/` 的 14 项，T005 可先复核 `curl/.gitkeep` 的清理。 [实施方案](../implementation/T004.md) · [清理任务](../tasks.md#旧脚本引用核查与清理)

## 当前发布与历史迁移

- `1a72446` 从原工作区迁入旧 Node、安装、挂载和登记目录。`git show --name-status --find-renames f7cca6f -- packages/skills/script` 确认 14 项均以 `R100` 移到 `script/old`，另新增 `script/curl/.gitkeep`。`HEAD` 与 `f7cca6f` 的目录树对象均为 `1607760e446327a62ef148e0940d83091a2cb6f3`。迁移清单的路径属于迁入时刻，仍可用对应提交复查。 [迁入清单](../../../../migration-manifest.json#L625) · [历史构建归档说明](../../001-skills-distribution/archive/2026-11-10-build-pipeline-replan/README.md)
- 主线 Vite 关闭 `publicDir`，直接注册技能、curl、版本和引擎插件。其中 curl 从 `build/plugins/vite-plugin-curl/install.source.sh` 生成 `dist/curl/install.sh`。引擎从全局子插件和集合插件生成 `dist/engine/`。包 `files` 仅列 `dist`，无 `bin`、`main` 或 `exports` 给旧入口。根构建经 Turbo 调用包构建，Dockerfile 将全仓放进中间构建阶段，最终导出 `dist`。CI 直接构建 release 并归档本次 `dist`。本轮从 `git archive` 源码成功构建及本地 `pnpm pack`，20 个包成员中没有 `package/script/` 或 `package/dist/script/`。 [包清单](../../../../packages/skills/package.json) · [Vite 入口](../../../../packages/skills/vite.config.ts) · [构建任务](../../../../turbo.json) · [Dockerfile](../../../../packages/skills/deploy/Dockerfile) · [发布工作流](../../../../.github/workflows/skills-deploy-common.yml#L51)
- 现行安装入口运行解包后的 `engine/install.sh`。引擎仍兼容同包根路径 `script/hidden-install.sh`，在新版隐匿脚本缺失时使用。回归用当前模板生成这个旧路径的归档成员，仓库 `script/old` 内没有该文件。当前 `scripts/dev/mount-speckit.sh` 从 Vite 内存构建取得 `engine/script/speckit-mount.sh`。旧版本曾直接引用登记脚本，转换可从 `git log --follow -- scripts/dev/mount-speckit.sh` 与 `f7cca6f^` 的历史文件核对。 [引擎兼容](../../../../packages/skills/build/plugins/vite-plugin-engine/install.source.sh#L27) · [归档回归](../../../../packages/skills/tests/distribution/hidden-contract.test.mjs#L416) · [现行开发挂载](../../../../scripts/dev/mount-speckit.sh#L67)
- 紧急版构建从自己的包根投影并校验 `script/`。当前主线和紧急版的 4 对 PowerShell 脚本逐字节相同，实际来源根仍独立。MCP 与上下文估算以各自的源码或 `dist/manifest.json` 为输入。根技能链接命令使用紧急版 `src`，开发链接脚本默认输入是主线 `src`。受管 `.specify` 脚本、扩展和工作流中没有定位到旧脚本入口。 [紧急版脚本导出](../../../../packages/skills-distribution-urgent/build/distribution/export.ts#L244) · [根命令](../../../../package.json#L16) · [开发链接](../../../../scripts/dev/actions/link-skills/link-skills.sh#L18) · [MCP 入口](../../../../apps/mcp/src/foundry_skills_mcp/registry.py#L19) · [估算脚本](../../../../scripts/dev/actions/estimate-context/estimate-context.mjs#L24)
- 集合类型保留 `script` 选项且缺省关闭，当前引擎使用 `plugin === true` 搜索 `src/<集合>/plugin`。检查中没有发现该选项为现行构建引入 `script/old` 或 `script/curl`。源码仍可能作为 lint、构建上下文或缓存输入，这些入口与实际运行调用分别核对。 [集合类型及默认值](../../../../packages/skills/utils/define-collection-handle.ts#L27) · [引擎的目录发现](../../../../packages/skills/build/plugins/vite-plugin-engine/index.ts#L20)

## 逐文件处置依据

下表的「显式测试」指测试脚本能够指定实际旧文件，验证结果限于本轮复跑的场景。历史说明和源码字节是当前可复查的兼容证据。仓库之外的手工调用及已安装副本用途未核实。

| 文件                                                                                                                          | 消费路径及 T005 建议                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [old/index.mjs](../../../../packages/skills/script/old/index.mjs)                                                             | 旧 Node 入口按自身目录选择 Bash 或 PowerShell。`test-entry.mjs` 默认从 `script/index.mjs` 读取，路径已失效。显式设置 `FOUNDRY_ENTRY_SCRIPT_DIR` 为 `script/old` 后，8 项调度测试实跑通过。保留旧入口与平台分派组。                            |
| [old/install-skills/install-skills.sh](../../../../packages/skills/script/old/install-skills/install-skills.sh)               | 旧 Node 入口在 Linux 选择此脚本。`mvu-b.mjs` 支持 `FOUNDRY_MVU_B_SCRIPT_DIR` 指向 `script/old`，递归复制 `install-skills/` 后启动这个 Bash。默认根仍是移位前的 `script`。保留以复查旧安装及其依赖。                                           |
| [old/install-skills/install-skills.ps1](../../../../packages/skills/script/old/install-skills/install-skills.ps1)             | 旧 Node 入口有 Win32 分派，脚本只接受官方预检，普通安装明确失败。实际 PowerShell 运行未验。随旧入口保留，平台映射测试只支持可达性结论。                                                                                                       |
| [old/install-skills/read-agents.mjs](../../../../packages/skills/script/old/install-skills/read-agents.mjs)                   | Bash 普通安装和预检按自身目录执行此 helper，PowerShell 预检用 `$PSScriptRoot` 调用。`online-agents.test.mjs` 仍有三处涉及旧默认位置的检查或导入。保留为两平台的内部依赖。                                                                     |
| [old/install-skills/README.md](../../../../packages/skills/script/old/install-skills/README.md)                               | 记录旧清单、Linux 最小安装、平台边界和验证方式。MVU-B 和旧构建夹具随目录复制它。当前旧安装组保留期间一起保留。                                                                                                                                |
| [old/mount-entry/mount-entry.sh](../../../../packages/skills/script/old/mount-entry/mount-entry.sh)                           | `mvu-c.mjs` 能通过 `FOUNDRY_MVU_C_SCRIPT_DIR` 选择此目录作为本地来源，拷贝到候选并核验两平台文件后运行 Bash。当前默认来源已失效，整套复验另需旧内容与固定工具。两平台作为同版核验组保留。                                                     |
| [old/mount-entry/mount-entry.ps1](../../../../packages/skills/script/old/mount-entry/mount-entry.ps1)                         | 和 Bash 一起被旧挂载核验检查文件身份，`FOUNDRY_MVU_C_SHELL=pwsh` 可选择执行它。本轮未运行 PowerShell。和 Bash 成组保留。                                                                                                                      |
| [old/mount-entry/README.md](../../../../packages/skills/script/old/mount-entry/README.md)                                     | Spec 001 的快速入门第 564 行链接到该说明作为旧集合复验入口，文件解释同版脚本、环境覆盖和未接入原生挂载的边界。保留该活链接及其材料。                                                                                                          |
| [old/register-commands/register-commands.sh](../../../../packages/skills/script/old/register-commands/register-commands.sh)   | 既是旧 Increment 登记脚本，也是旧 hooks Bash 第 4 行 `source` 的共享实现。`test-register-commands.mjs` 直接运行时可传本目录，也可传交付副本。普通 Bash 测试是替身 CLI，T067 官方集成的路径另有断链。与 hooks Bash 配对保留。                  |
| [old/register-commands/register-commands.ps1](../../../../packages/skills/script/old/register-commands/register-commands.ps1) | 旧四模式入口。`test-register-commands.mjs` 可在同一显式目录选择 `pwsh` 分支。当前缺 `pwsh`，此副本与紧急版对应文件一致。保留供旧接口核对。                                                                                                    |
| [old/register-commands/README.md](../../../../packages/skills/script/old/register-commands/README.md)                         | 四模式与旧开发安装的说明，部分示例仍用迁移前路径。现行工作流用生成的挂载脚本。旧登记组仍保留时留作历史接口证据。                                                                                                                              |
| [old/register-hooks/register-hooks.sh](../../../../packages/skills/script/old/register-hooks/register-hooks.sh)               | 显式指定旧目录后，`test-register-hooks.mjs` 普通 Bash 用例可以调用它。它真实加载相邻 commands Bash 的 `fr_register hooks`。根开发包装器仍指向迁移前位置。本轮对旧脚本运行帮助成功，证明同目录依赖可加载。与 commands Bash 配对保留。          |
| [old/register-hooks/register-hooks.ps1](../../../../packages/skills/script/old/register-hooks/register-hooks.ps1)             | 根开发 PowerShell 包装器仍指旧的不存在位置。当前测试未为这个 PowerShell 文件接入有效运行路径，历史七项 hooks 接口仍有源文件及文档。仅凭断链和字节重复不足以确认可删。待确认旧手工入口及其历史复验需求。                                       |
| [old/register-hooks/README.md](../../../../packages/skills/script/old/register-hooks/README.md)                               | 记录逐技能 JSON 和七项 hooks 的旧接口。现行替代挂载与旧 Bash 的各自配置应分别查阅。保留历史契约依据，随旧登记组处置。                                                                                                                         |
| [curl/.gitkeep](../../../../packages/skills/script/curl/.gitkeep)                                                             | 空文件，曾为原讨论中的 `script/curl/hidden-install.sh` 保留目录。后续正式脚本来自 `build/plugins`，当下没有基于该占位路径的加载、产物或断言。旧构建夹具的递归复制及旧脚本快照会顺带包含它。可由 T005 在确认现行构建、包成员和有效引用后删除。 |

历史位置及原边界可按下列材料复查。 [原 curl 目录讨论](../../001-skills-distribution/requirements/raw/2026-11-16-curl-script-archive.md#L31) · [后续交付范围](../../001-skills-distribution/requirements/raw/2026-11-18-unified-script-directory.md) · [旧挂载快查](../../001-skills-distribution/quickstart.md#L564) · [旧平台后续参考](../../001-skills-distribution/tasks.md#t019)

## 调用断链与测试边界

- **源码移位后的默认入口。** `test-entry.mjs` 读取 `script/index.mjs`，`mvu-b.mjs` 读取 `script/install-skills`，`mvu-c.mjs` 读取 `script/mount-entry`。三项分别允许 `FOUNDRY_ENTRY_SCRIPT_DIR`、`FOUNDRY_MVU_B_SCRIPT_DIR` 和 `FOUNDRY_MVU_C_SCRIPT_DIR` 覆盖。读者测试固定读取 `script/install-skills/read-agents.mjs`，没有这类覆盖。MVU-C 的路径覆盖只恢复脚本来源，试验还读取旧 `src/skills` 和固定官方包。 [Node 入口测试](../../../../packages/skills/tests/distribution/test-entry.mjs#L14) · [MVU-B 来源覆盖](../../../../packages/skills/tests/distribution/mvu-b.mjs#L58) · [MVU-C 来源覆盖](../../../../packages/skills/tests/distribution/mvu-c.mjs#L143) · [读者测试](../../../../packages/skills/tests/distribution/online-agents.test.mjs#L10)
- **遗留登记包装器。** 根 Bash 和 PowerShell 包装器分别硬编码 `packages/skills/script/register-hooks/register-hooks.sh` 和 `.ps1`。参数转发不改变委托位置。开发测试转发器会加载 `tests/test-register-hooks.mjs`，该测试和 `test-register-commands.mjs` 的普通分支可经直接调用的目录参数选定旧模块。T067 共用集成夹具则硬编码 `script/register-*`，工具变量只能提供前置。历史 T067 已验官方隔离登记，当前路径断链应按同一版本入口取证。 [Bash 包装器](../../../../scripts/dev/actions/register-hooks/register-hooks.sh#L6) · [PowerShell 包装器](../../../../scripts/dev/actions/register-hooks/register-hooks.ps1#L4) · [hooks 目录参数](../../../../packages/skills/tests/test-register-hooks.mjs#L294) · [commands 目录参数](../../../../packages/skills/tests/test-register-commands.mjs#L16) · [集成夹具](../../../../packages/skills/tests/distribution/helpers/registration-bash-fixture.mjs#L15) · [历史 T067 实测](../../20261029-speckit-workflow-foundation/analysis/acceptance/bash-registration.md)
- **旧构建和 Python 夹具。** `build-fixture.mjs` 递归复制 `script` 整树。旧构建测试曾逐字节核对 `dist/script` 并把文件列入旧发布清单，当前交付形状已不同。`test_full_remount.py` 在测试目录下的 `fixtures/foundry-dev` 读历史包装器，并自行创建登记替身。本轮通过说明历史测试的转发逻辑仍可复现。现行 `test_register_commands.py` 从真实 Vite 配置生成统一引擎，在临时项目使用 CLI 记录器；该测试通过覆盖现行挂载入口的行为。 [旧夹具复制](../../../../packages/skills/tests/distribution/helpers/build-fixture.mjs#L125) · [旧构建快照检查](../../../../packages/skills/tests/distribution/build-pipeline.test.mjs#L31) · [历史转发测试](../../../../packages/skills/tests/test_full_remount.py#L9) · [现行挂载测试](../../../../packages/skills/tests/test_register_commands.py#L46)

## 本轮验证

隔离源码来自 `git archive HEAD`。Node.js 26.8.1、pnpm 12.8.1 和 Vite 8.3.8。冻结安装复用本地依赖缓存。本地锁文件 SHA-256 为 `74b08c1ad4b87987d643d34282e13e1585ec728468d3b60139abbd0d686a07ea`，与 T002 相同。

| 命令或场景                                                                                                                                               | 结果                                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 构建共享预设、`pnpm --filter @foundry/skills run build --mode release`、`pnpm --filter @foundry/skills pack --pack-destination <隔离目录>` 后 `tar -tzf` | 均通过。四份现行交付脚本为 `curl/install.sh`、`engine/install.sh`、`engine/script/hidden-install.sh` 与 `engine/script/speckit-mount.sh`，20 个 npm 包成员均在现行范围。                                                      |
| 对 `test-entry.mjs` 正向选中调度、子进程报错、缺 shell、帮助、平台映射、两种取消信号与前台进程停止八项                                                   | 默认根 8 项失败，退出 1。设置 `FOUNDRY_ENTRY_SCRIPT_DIR=<快照>/packages/skills/script/old` 后 8 项全通过，退出 0。两次均为定向运行。                                                                                          |
| 首次尝试排除最后一项旧安装，但测试筛选仍包含它                                                                                                           | 显式旧根结果为 8 通过、1 失败。额外运行的是临时项目的旧安装用例，访问了旧依赖和官方 Agent 包读取入口。解析器报告「官方 Agent 配置布局已变化」，安装报告 `reasonCode=upstream`、目标未写入。随后改用明确的正向选择器复跑八项。 |
| `node --test packages/skills/tests/distribution/online-agents.test.mjs`、`bash scripts/dev/actions/register-hooks/register-hooks.sh --help`              | 读者测试三项均因旧根文件缺失失败，退出 1。Bash 包装器在委托阶段报 `No such file or directory`，退出 127。                                                                                                                     |
| 四个旧 Bash 执行 `bash -n` 并直接执行 `--help`，两个 MJS 执行 `node --check`，向读取器注入返回失败的本地 `request`                                       | 均通过。帮助覆盖可加载性与 hooks 的共享 Bash 依赖，本地注入确认原始错误透出。                                                                                                                                                 |
| `python -B packages/skills/tests/test_full_remount.py`、`python -B packages/skills/tests/test_register_commands.py`                                      | 历史包装器夹具 2 项通过，当前生成引擎测试 4 项通过，两个命令均退出 0。                                                                                                                                                        |

PowerShell、旧 MVU-B/C 完整试验、T067 官方登记和实际 Docker 构建未执行。没有运行真实发布或修改已安装项目。处置以仓库内可复验来源为界，旧脚本和历史材料由 T005 按实际证据复核。 [T002 兼容回归与边界](build-plugin-review.md#测试入口及可复用证据)

## T005 清理执行

2026-12-07，用户在本报告的核查结论之后要求整体删除 `packages/skills/script`，不再保留 `old/` 的 14 项。执行前按现行构建、包成员、工作流与分发回归复核：该目录当前不参与构建、不进 npm 包、不被 CI 引用；引用它的只剩若干在 `1a72446` 迁移后即已失效的历史入口。删除后构建、类型检查、9 组分发回归与 release 构建均通过。上方 T004 的逐项保留依据保留为核查当时的事实，本轮的处置以维护者决定为准。

### 清理结果

| 项                                                                          | 处置   | 依据                                                                                       |
| --------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| `script/curl/.gitkeep`                                                      | 已删除 | 空占位文件，正式隐匿脚本由 `build/core` 的子插件从模板生成，没有基于该路径的加载或断言。   |
| `old/` 的 14 项（旧 Node 入口、安装、挂载、命令与 hook 登记及配套说明）      | 已删除 | 维护者决定整体移除；文件内容仍可在 `1a72446`、`f7cca6f` 等历史提交中复查。                |

### 删除后失效的历史入口

这些入口在 `1a72446` 把脚本迁入 `old/` 之后就已经指向不存在的路径，本轮按维护者要求随目录一并移除。它们都不在 `test:release`、分发回归或 GitHub 门禁的调用列表中。

| 已移除文件                                                                                  | 原指向                                              | 依据                                                                       |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------- |
| `tests/distribution/test-entry.mjs`                                                         | 默认 `packages/skills/script`                       | 仅为旧入口调度测试；T004 曾用 `FOUNDRY_ENTRY_SCRIPT_DIR` 指向 `script/old`。 |
| `tests/distribution/online-agents.test.mjs`、`tests/distribution/agent-paths.test.mjs`      | 旧根的 `read-agents.mjs`                            | 后者只转发导入前者，删除后成为空壳。                                       |
| `tests/test-register-commands.mjs`、`tests/test-register-hooks.mjs`                         | `script/register-commands`、`script/register-hooks` | 默认路径自迁移后即不存在。                                                 |
| `tests/distribution/helpers/registration-bash-fixture.mjs`、`registration-fixture.mjs`、`registration-migration.mjs` | 上述两个命令与 hook 测试专用 | 逐项核对引用者，三者只被已删除的测试和彼此之间引用。                       |
| `scripts/dev/actions/register-hooks/`（Bash、PowerShell、README 与测试转发脚本）             | `packages/skills/script/register-hooks`             | 包装器委托到不存在的路径，删除前后都无法执行。                             |

`tests/fixtures/foundry-dev` 与 `tests/fixtures/specify` 属于仍在使用中的夹具，未纳入清理。`tests/distribution/build-pipeline.test.mjs`、`collections.test.mjs`、`create-directories.test.mjs` 仍按旧 `dist/script` 布局断言，在临时恢复 `packages/skills/script` 前后失败项数完全相同（25、19、1），属既有历史测试与当前构建布局不符，本轮不改动。

### 本轮验证

| 命令                                                                                    | 结果                                                                                                   |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm --filter @foundry/skills run check-types`                                         | 通过。                                                                                                 |
| `pnpm --filter @foundry/skills exec eslint .`                                           | 178 项错误，全部位于 `experiments/refinement-requirement-discussion` 历史归档，与 T003 基线相同，无新增。 |
| `pnpm --filter @foundry/skills run build`、`exec vite build --mode release`             | 均成功，`dist/core` 与 `dist/docs` 齐备。                                                              |
| 9 组分发回归（`vite-plugin-skill`、`vite-plugin-engine`、`speckit-mount`、`hidden-contract`、`vite-plugin-version`、`collection-mode`、`vite-mode`、`runner-archive`、`pipeline-workflow`） | 107 项通过，0 失败。                                                                                   |
| `python -B -m unittest tests.test_full_remount tests.test_mvu_documents`                 | 8 项通过；两例自行生成桩文件或读取留存夹具，不依赖已删除的 `script/`。                                 |
| `python -B -m unittest tests.test_register_commands`                                    | 仍因 `VITE_SKILLS_DOWNLOAD_BASE_URL` 缺失失败，属 T003 记录的 N1 现状，与本次删除无关。               |

本轮共移除 27 个文件：`packages/skills/script` 的 15 项、8 个失效测试或测试转发脚本、3 个专用助手和 `scripts/dev/actions/register-hooks` 的 4 个文件。删除结果按当前入口复核，未运行真实发布、安装或外部对象存储操作。 [T004 逐文件核查](#逐文件处置依据) · [里程碑](../mvu.md#旧脚本引用核查与清理)
