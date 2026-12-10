# Tasks: 主线技能按环境构建与发布

**输入** [归档整理提示词](requirements/prompts/2026-11-25-skills-release-pipeline.md) · [原始讨论来源状态](implementation/T022.md#历史来源与已知边界) · [规格](spec.md) · [实施计划](plan.md) · [六个里程碑](mvu.md)

US1 为按环境构建，US2 为版本及发布，US3 为安装，US4 为代码评审和清理，US5 为分阶段接入。任务按原功能点与实施依赖编排。同一任务在相关里程碑中共享。工程开始前按项目约定保存并确认该 Task 的实施方案。实际测试、S3 回读与公网安装结果按 [验收指南](quickstart.md) 分别留证。

## 准备与前置验证

按待验提交建立干净输入，执行 [工具与基线检查](quickstart.md#1-本地工具和基线) 并将结果纳入 T001。其它功能正在开发的 profile 源码以所属工作的实际提交为准，组装候选时核对被测 SHA 和来源文件清单。T006、T011、T013 分别承担构建时序、安装包校验和发布边界的技术前置，后续实现沿各自通过的验证骨架推进。

## Job 底座

- [x] T023 [US2] 按 FR-015 在 `.github/workflows/` 创建 `skills-job-test.yml`、`skills-job-build.yml`、`skills-job-prepare-release.yml` 和 `skills-job-upload.yml`。首轮验收四个文件各自的可复用调用声明和基础 job 结构。业务 step 和相应测试按后续任务逐文件完成，事件流水线在四个 job 完成后由 T017 设计。 [实施顺序确认](spec.md#session-2026-11-30) · [实施方案与验收](implementation/T023.md)

## 构建插件评审与优化

- [x] T001 [US4] 在仓库代码风格文档记录用户手写风格、可定位源码和当前规则，在 T001 实施记录保存构建及回归基线。 [代码风格](coding-style.md) · [T001 实施记录与复跑基线](implementation/T001.md)
- [x] T002 [US4] 在 T001 后全量评审 packages/skills/build/plugins 及其构建、安装和测试调用链，将问题、调用影响、实际证据和处置归属存入本 Spec 的 analysis/build-plugin-review.md。 [实施方案](implementation/T002.md) · [评审与复跑证据](analysis/build-plugin-review.md)

最新代码的集中评审与优化安排在 [T003](#专项改动后的构建评审与优化)，已完成的 T002 保留为对照。

## 旧脚本引用核查与清理

- [x] T004 [P] [US4] 逐文件审阅 packages/skills/script，核对直接和动态引用、构建入口、安装、工作流、测试与历史迁移，将真实消费者、失效路径、夹具和用途未定项写入本 Spec 的 analysis/legacy-script-review.md。 [实施方案](implementation/T004.md) · [逐文件核查与复跑](analysis/legacy-script-review.md)
- [x] T005 [US4] 在 T001 和 T004 后，仅清理 packages/skills/script 内已证实无消费者的旧代码，用受影响的调用及回归核对删除结果，在 analysis/legacy-script-review.md 逐项记录保留理由。按 2026-12-07 的维护者决定改为整体删除该目录，原保留依据保留为核查当时的事实。 [清理结果与回归](analysis/legacy-script-review.md#t005-清理执行)

## 环境机制

T007 保留实施当时的任务与证据；当前构建入口和集合矩阵按 [T008 验收口径](implementation/T008.md)，不再要求 T007 当时的三个独立构建脚本。

- [x] T006 [US1] 在 T001 和 T002 后，用隔离 Vite 构建验证配置回调和插件上下文能取得实际 `mode`：默认 build 为 `production`，显式 development、release、production 分别保持原值；在同一进程连续构建时不得串用上次 mode。记录命令、观察值和失败边界，形成 T007 的 mode 传递验证依据；不改工作流或直接调用 Vite 的脚本。 [实施方案与实测](implementation/T006.md)
- [x] T007 [US1] 在 T006 验证通过后，为集合配置增加布尔值或按 Vite mode 求值的 `enabled`，由共享扫描函数接收并校验当次 mode，先过滤集合再扫描技能；显式 `enabled` 优先，缺省时兼容旧 `publish`。移除扫描调用方各自传入的 `publishOnly` 环境判断，避免与统一 mode 来源冲突。在 packages/skills/package.json 增加 `build:development`、`build:release`、`build:prod`，令既有 `build` 保持 Vite 默认 production。更新集合配置与分发回归，确认环境选择及 `build`/`build:prod` 一致；暂不改工作流、scripts/dev/mount-speckit.sh 和其他直接调用 Vite 的脚本。 [实施方案与实测](implementation/T007.md)
- [x] T008 [US1] 在 T007 后复验技能复制、集合插件、隐匿及包内挂载产物均采用同次选择。通过同一 `build` 覆盖默认 `production` 和显式 `--mode production`、`development`、`release`，按当前配置保留 `profile`，用隔离夹具验证禁用集合及技能级禁用项，并确认 `release` 保留测试发布材料。用隔离 Vite 构建验证 `outDir`、`write: false`，并验证默认容器导出及归档。不修改或执行临时脚本 `scripts/dev/mount-speckit.sh`，不改工作流；生产发布要求仍由 T019 验收。 [验收方案与实测](implementation/T008.md) · [复验证据](implementation/T008.md#2026-11-27-续接验收) · [范围确认](requirements/raw/2026-11-26-temporary-mount-script-scope.md)

## 临时版本管理

构建 job 验收后，定版读取同次 `dist/` 并输出版本记录。 [T010 定版 job](#定版-job)

- [x] T009 [US2] 在 T001、T002 和 T008 后更新 packages/skills/build/plugins/vite-plugin-version/index.ts，每次构建开始时取一次当前 UTC 毫秒时间并写进 VERSION。验证两字段、固定测试时钟的同源构建字节一致，以及从隔离归档读取的时间戳与候选标识对齐。按 [数据模型](data-model.md) 核对包版本来自 package.json，UTC 毫秒时间戳采用固定宽度 YYYYMMDDTHHmmssSSSZ。 [实施方案与验收](implementation/T009.md)
- [x] T011 [US3] 在 T001、T002 后用 packages/skills/tests/distribution/hidden-contract.test.mjs 的真实归档和隔离 HTTPS 夹具验证包内 VERSION 读取、归档成员检查及项目写入边界，保留通过的测试骨架。 [验证方案与结果](implementation/T011.md)
- [x] T012 [US3] 在 T009 和 T011 后接通按 Vite 模式生成的安装入口及同次下载根交接。以实际入口复验默认首条和显式版本的 HTTPS 安装、摘要不匹配时项目零写入和包内引擎选项。同步安装契约及 packages/skills/README.md 的调用说明。 [收尾验收](implementation/T012.md#收尾验收)

T009 和 T011 的包内 `VERSION` 取证对应原归档布局。当前发布标识取自构建输出的 `core/VERSION.JSON`。T012 沿用 T011 的归档成员和项目写入边界验证，用当前归档及版本记录按安装契约复验。 [构建复验](implementation/T024.md#2026-12-01-构建版本文件复验) · [安装契约](contracts/install.md#安装前置与结果)

## 专项改动后的构建评审与优化

- [x] T003 [US4] 在 T002、T009 和 T012 完成后、T017 正式候选验收前，先评审本轮评审开始前的最新 `packages/skills/build/plugins` 及相关调用链，记录评审快照和纳入的相关未提交改动。对照 T002 历史结果确认仍成立的问题和新发现，再实施确认范围内的优化。专项问题保留原任务归属，用正常入口和分发回归核对处理结果。 [评审输入确认](requirements/raw/2026-11-26-review-current-code.md) · [评审快照与范围](implementation/T003.md)

## R2 目录结构修改

### 构建 job

- [x] T024 [US2] 在 T023 后逐个补齐 `.github/workflows/skills-job-build.yml` 的业务 step。用 mise 准备环境，执行 `build --mode release`，由原构建插件直接写入 `dist/core/` 和 `dist/docs/`，由 `vite-plugin-pack-sha` 从 `core/payload/` 生成 `core/payload.gz` 并将归档摘要写入同次 `core/VERSION.JSON`。将 `dist/` 作为 `skills-build-dist` Artifact 交接给定版和上传。验收干净检出的实际构建与上传配置，检出步骤提供实际源码版本。 [构建方案](implementation/T024.md) · [独立构建验证结果](implementation/T024.md#独立构建验证结果)

### 定版 job

- [x] T010 [US2] 在 T009、T023 和 T024 完成后，于 `.github/workflows/skills-job-prepare-release.yml` 按业务操作逐个补齐定版 step。下载同次 `skills-build-dist`，读取 `core/VERSION.JSON` 的发布时间戳和 SHA-256，再填入归档字节长度和目标 HTTPS 下载地址。以 `versionJson` 输出包含 `version`、`url`、`bytes` 和 `sha256` 的版本记录。用 `dist/` 夹具核对输出及同次构建制品的原字节。 [候选和版本记录](data-model.md#发布候选) · [当前方案](implementation/T010.md#当前方案) · [只读交接复验](implementation/T010.md#本地只读交接复验) · [历史验收](implementation/T010.md#独立定版验证结果)

### 隔离发布与平台前置

- [x] T013 [US2] 受控 S3 响应已覆盖对象明确缺失、条件冲突和超时的可观察信号（10 项，零重试）。真实 R2 由测试环境流水线的三次运行补证：无表建表、读取带引号 ETag、`If-Match` 置顶保留历史、归档条件创建与三对象顺序写入均成功；`NoSuchBucket`、`AccessDenied`、`412`、`409` 与超时未在真实桶复现，按「非成功即终止」处理。当时平台队列按 `github.ref` 分组，相关历史验收及制品交接边界见 T017；当前生产队列按 T019 新方案调整。 [真实证据](implementation/T013.md#真实-r2-证据) · [本地实测](analysis/s3-upload-preflight.md)
- [x] T014 [US2] 在 T010 完成且 T013 的适用前置通过后，逐个补齐 `.github/workflows/skills-job-upload.yml` 的业务 step。下载同次 `skills-build-dist`，接收定版的 [`versionJson` 记录](data-model.md#发布候选)。判断线上 `release.json` 是否存在，明确缺表时创建本地空表，已有表时下载并保留同次 GET 的源 ETag。两个分支都交接本地文件路径，供后续把本次条目置顶，保留历史原值和顺序。查询、下载或合并失败时终止。将归档、入口和版本表按目标对象键在本地组装。用最后一个「上传到 R2」step 依次 PUT 固定归档、根入口和版本表。在隔离对象存储验证请求顺序、三份文件原字节、条件冲突、失败终止与零重试。上传步骤已通过本地隔离对象存储验收。真实测试桶由后续平台验收验证。 [写入与核验顺序](contracts/build-and-publish.md#r2-写入与核验顺序) · [实施记录](implementation/T014.md)

### 隔离发布回归

- [x] T015 [US2] 在 T010 和 T014 完成后，于 `packages/skills/tests/distribution` 直接用实际定版和上传步骤及隔离对象存储复验首发、补发、并发条件冲突、归档身份和中途写失败，记录同目标旧历史保留及三对象可读证据，供后续测试门禁使用（T016 已于 2026-12-08 撤销）。旧工作流测试只移植仍有效的断言。 [隔离连续发布实测](implementation/T015.md#本地验收)

## 测试流水线（已按 2026-12-08 决定撤销）

- [x] T016 [US2] 已撤销：`test:release` 聚合脚本及其调用的三组用例在 2026-12-08 按用户决定删除，测试内容待重新设计。历史验收记录保留为发生时事实。 [决定记录](implementation/T017.md#2026-12-08-移除测试门禁)
- [x] T025 [US2] 已撤销：`.github/actions/skill/test/action.yml` 随测试门禁一并删除，发布入口不再交接 `skills-release-lock`。 [决定记录](implementation/T017.md#2026-12-08-移除测试门禁)

## 测试环境流水线接入

- [x] T017 [US2] 已按 FR-015 接通 `.github/workflows/skills-pipeline-release.yml` 的构建 → 定版 → 上传（测试 job 已按 2026-12-08 决定移除）。提交 `f30c6e5` 推送后由 [run 47971842450](https://github.com/Ena-Heleneto/agent-foundry/actions/runs/47971842450) 全绿验收三 job 链路与 `release` 环境绑定（3 条 deployment）；`queue: max` 排队与删除/重试跳过未单独造事件实测。旧四 job 首跑 `47794564261` 保留为历史证据，正式候选评审证据由 T003 提供。 [三 job 实跑与验收](implementation/T017.md#2026-12-08-三-job-实跑与测试桶公网验收t017--t018--t020) · [发布契约](contracts/build-and-publish.md#入口配置与制品交接)

## 环境接入与验收

本阶段接续 R2 目录结构修改里程碑。公网安装和生产接入有各自的前置。

- [x] T018 [US5] 按维护者确认不配置本机认证 S3，已于 2026-12-08 对 `run 47971842450` 写入测试桶的对象完成公网 `curl` 核对：`release.json` 首条为 `20261208T023432498Z`（指向 `https://r2.release.heleneto.online`，历史 4 条保留），归档实测 `79563` 字节与 SHA-256 一致，公网 `install.sh` 与本地 `release` 构建逐字节一致，三对象均返回 `cf-cache-status: DYNAMIC`。 [验收证据](implementation/T017.md#2026-12-08-三-job-实跑与测试桶公网验收t017--t018--t020) · [原认证 S3 步骤](quickstart.md#4-从测试桶回读同次对象)
- [x] T019 [US5] 已于 2026-12-10 验收 main push 生产发布。PR #14 合并提交 `ce43af7` 的 [run 48303028525](https://github.com/Ena-Heleneto/agent-foundry/actions/runs/48303028525) 首次运行中，`build → prepare-release → upload` 全部成功；production 模式、三条 production/main deployment、同次 SHA、日志与 Artifact 均已核对。Main Ruleset 已移除旧 `skills-production-ready` 必需检查。版本 `20261209T123516828Z` 的生产公网三对象均 HTTP 200，归档长度与 SHA-256、安装入口原字节和版本表首条与同次候选一致，两个集合三项技能符合该次配置；公网默认及显式该版本的 `--no-mount` 安装通过。历史首跑失败保留；失败不撤销已有合并或回滚已写对象，按 ref 排队及无桶回退约定不变。本次未触发发布或修改远端配置，独立待验项见下文。 [生产验收证据](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过) · [历史首跑](implementation/T019.md#2026-12-09-生产首跑验收未通过) · [工作流](../../../.github/workflows/skills-pipeline-release.yml)
- [x] T020 [US5] 按维护者确认跳过测试环境历史认证 S3 地址兼容迁移。2026-12-08 已核对测试桶公网 `install.sh` 逐字节一致与三对象 `cf-cache-status: DYNAMIC`，并在隔离目录通过公网 `install.sh --no-mount` 完成默认最新安装（`20261208T023432498Z`，8 个启用技能落盘）及显式公网版本安装（`20261207T095516328Z`）；另已在隔离 Spec Kit 项目中用真实 `specify 1.4.1.dev0` 实测本地 `dist/core/payload/engine/install.sh` 挂载 4 个扩展通过，公网 `install.sh` 端到端自动挂载与 `--hidden` 仍未实测。 [验收证据](implementation/T017.md#2026-12-08-三-job-实跑与测试桶公网验收t017--t018--t020) · [完整核对流程](quickstart.md#5-公网验证与生产接入)
- [x] T021 [US5] 按 2026-12-09 用户确认，在 `packages/skills` 的文档构建中生成临时安装与使用指南，交付为 `dist/docs/index.md`，由 `apps/docs` 从依赖包引用渲染。核对安装命令与同次构建的下载根、版本及参数说明、技能使用方式和必要前置。2026-12-10 已依据 T019 新证据更新指南源码，说明生产发布、回读和 `--no-mount` 安装已验收，保留公网自动挂载及隐匿待验边界。 [实施与验收](implementation/T021.md)

## 结案前清理

- [x] T022 在本期实施及适用验证后、整体结案前，核对 packages/skills、.github/workflows 和本 Spec 中的临时探针、失效代码与过程文档。记录位置、用途依据、清理或保留结果及引用回归。保护有效版本管理逻辑、验证骨架、历史事实及证据。本轮未发现可安全删除源码，已修正当前视图与包描述，保护探针、历史及验证骨架。用户随后确认以当前 `github.ref` 分组代码为基准，已同步现行规格，不再列并发分组修复项。 [核查与验证](implementation/T022.md)

## 用户故事与独立验收

主任务用用户故事标记定位，表中的共享前置由原任务提供。各故事验收按规格独立取证。

| 用户故事             | 主任务                                                                                                                  | 独立验收信号                                                                                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US1 按环境交付       | [T006 至 T008](#环境机制)                                                                                               | 读取真实产物，默认 `build` 与显式 `--mode production` 选择一致；`development`、`release` 按声明选择，四类消费者一致。                                     |
| US2 连续发布         | [T023](#job-底座)、[T009](#临时版本管理)、[T024、T010、T013、T014、T015](#r2-目录结构修改)、[T017](#测试环境流水线接入) | 从无索引起在隔离目标连续发布两次，首条指向后次，首发仍可取回。故障时同次零重试和未完成版本零登记。测试门禁已撤销，放行不再依赖测试结果。                  |
| US3 固定入口安装     | [T011、T012](#临时版本管理)                                                                                             | 用两份真实归档核对默认首条和显式版本的实际下载、安装文件。归档 SHA-256 与所选记录不匹配时，项目写入为零。                                                 |
| US4 插件评审与旧脚本 | [T001、T002](#构建插件评审与优化)、[T003](#专项改动后的构建评审与优化)、[T004、T005](#旧脚本引用核查与清理)             | 从源码复核风格、逐项评审、直接和动态引用及处置记录，带有效消费者的文件零误删。                                                                            |
| US5 分阶段接入       | [T018 至 T021](#环境接入与验收)                                                                                         | 同次测试桶归档、入口和索引首条读回与候选一致。PR 合并后由 main push 发布生产，由三个业务 job 的实际结果记录发布状态；回读同次生产对象，公网安装独立验证。 |

## 依赖与推荐顺序

T001 先固定风格和回归基线。T002 与 T004 的调用调查可并行，各自写评审记录。T008 的环境产物及 T009 的版本插件已验收，T012 安装入口完成后做 T003 集中评审，用评审开始时的最新代码验证整体构建行为，为正式发布候选验收提供前置。

T023 交付四个 job 底座，T024 与 T010 已验收独立构建和定版输出，T014 与 T015 已验收隔离上传和连续发布。T016、T025 已于 2026-12-08 撤销，原发布入口保留构建、定版和上传。当前入口为三个业务 job，发布结果汇总 Action/job 已移除；恢复后的生产入口由 T019 的 `run 48303028525` 独立验收。

T017 的实际 GitHub 运行通过后，T018 独立回读该次测试桶对象，T019 与 T020 在 T018 后分别完成生产接入和适用公网安装验收。T022 清理核查及按 ref 分组决定继续适用。PR #13 首跑失败事实不变；PR #14 合并后的新运行、生产三对象回读和安装证据归入 T019，旧运行重试不作为新发布。T021 与规格当前视图依据这次生产验收更新，公网未覆盖能力继续独立报告。

[用户故事和里程碑依赖图](analysis/spec-analysis/README.md#里程碑流转) 展示共享前置、隔离发布的制品交接，以及测试环境验收后的两个分支。

## 并行安排

- US4 起步时 T001 与 T004 可并行调查，分别记录用户手写风格和旧脚本调用。T005 依赖两者的结果。
- US1 与 US3 在 T001、T002 完成后可以分别推进 T006 的 Vite 夹具和 T011 的归档夹具。安装入口改动仍等候选身份和安装前置通过。
- US2 可先做 T023，同时推进独立的 T011 安装夹具。T023 后，T013 的对象存储前置可独立于定版和集中评审推进。业务 step 按上文顺序逐个 job 文件完成。
- US5 在 T018 通过后，T019 生产入口准备与 T020 公网验证可按各自前置独立推进，共享同次测试桶证据。

## 交付顺序

US1 环境机制、隔离发布、版本构建以及测试环境三 job 流水线与公网验收（T017、T018、T020）均已完成，测试门禁已撤销。T021 文档包指南与站点渲染、现有失败中断核对及 T022 清理核查已完成。T019 已通过新 main push 生产运行、同次三对象回读和公网 `--no-mount` 安装验收，本期主任务完成。

## 结案记录

2026-12-10，按用户明确确认，本 Spec 正式结案。本期任务均已完成或按决定撤销，T019 生产运行、同次三对象回读和适用公网安装验收已留证，规格当前视图与安装指南已同步。历史失败、已撤销任务及未覆盖边界保持原记录。 [生产验收证据](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过) · [规格状态](spec.md)

下列独立待验与后续工作不再作为本期结案前置，后续实施范围另行确认；结案不将其记为已通过，也不恢复已撤销的测试门禁。

## 独立待验与后续工作

- 公网入口端到端 Spec Kit 自动挂载与 `--hidden` 尚未实测；本地引擎挂载和生产 `--no-mount` 安装不替代这些证据。
- 并发排队、删除分支及标签等平台边界事件尚未专门实跑；已有本地规则回归和旧运行实际重试跳过现象，不据此标记完整边界验收通过。
- 发布测试体系重设计留待后续确认范围。T016、T025 保持撤销，不恢复自动门禁或新增独立故障注入流程。

上述边界随 [T019 最新记录](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过) 保留，不改写本次生产验收结果或历史证据。
