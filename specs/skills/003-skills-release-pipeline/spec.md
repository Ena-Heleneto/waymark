# Feature Specification: 主线技能按环境构建与发布

**Feature Branch** `feature/init`

**Created** 2026-11-25

**Status** 已结案（2026-12-10）

**Input** [归档整理提示词](requirements/prompts/2026-11-25-skills-release-pipeline.md)、[已确认的 R2 发布布局](../002-conversation-to-skill/requirements/raw/2026-11-24-r2-release-layout.md)。原始讨论曾引用仓库根 `temp/b/1.md` 与 `temp/b/2.md`，当前工作树未保留这两个文件；整理提示词不等同于原始全文。 [来源状态](implementation/T022.md#历史来源与已知边界)

主线技能维护者需要按环境交付符合预期的集合，并用同一份已验证的候选完成发布。安装者可从固定入口安装当前默认版本，或按版本标识精确选择已发布的历史归档。先在 `release` 测试环境建立验收证据，再接入生产。

## Clarifications

### Session 2026-11-25

- Q: 接入生产发布入口前，是否必须先通过测试桶公网入口的实际下载安装验收？ → A: 三组测试门禁和测试桶对象回读全部通过后即可接入生产。测试桶公网安装在地址补齐后独立验收。

- Q: 安装新发布的时间戳版本时，安装器必须通过哪些检查才能写入项目？ → A: 新版本对象记录归档的 SHA-256 和字节长度。安装器必须验证归档摘要、长度及包内 `VERSION` 时间戳，三项均通过后才能写入项目。

- Q: 构建和打包已完成，但上传中途失败时，重跑应继续发布原候选，还是发起一次新发布？ → A: 算部署失败，不重试。

- Q: 本地直接执行 `pnpm build` 且未指定环境时，应该使用开发环境还是生产环境的集合配置？ → A: 使用默认配置。本地普通构建沿用入口现有默认值，生产发布显式使用 `prod`。（2026-11-26 后续确认修正了默认环境解释，见下节。）

### Session 2026-11-26

- [环境标识使用全拼](requirements/raw/2026-11-26-environment-naming.md)、[默认环境确认](requirements/raw/2026-11-26-default-production-environment.md)与[Vite mode 决策](requirements/raw/2026-11-26-vite-built-in-mode.md)：使用 Vite 当次 `mode` 作为集合环境，不新增自定义环境变量。支持 `development`、`release`、`production`。插件从 Vite 构建环境取得 mode，交给扫描函数；`vite.config.ts` 不代传 mode。先实现包内环境区分，暂不改工作流和直接调用 Vite 的脚本。
- [T008 验收口径确认](requirements/raw/2026-11-26-sync-build-acceptance.md)：技能包只保留 `build`，不传 `--mode` 即使用 Vite 默认 `production`，需要显式选择时传 `--mode <环境>`。当前 `profile` 在三个模式均启用，用独立夹具验收禁用集合。默认生产模式构建不等于正式生产发布；T019 的候选范围、完整发布材料及部署门禁不变。

- [临时脚本范围确认](requirements/raw/2026-11-26-temporary-mount-script-scope.md)：`scripts/dev/mount-speckit.sh` 是临时手动入口，不纳入本期开发或验收。技能包自身生成的挂载材料及其集合选择仍须验证。
- [构建评审输入确认](requirements/raw/2026-11-26-review-current-code.md)：评审以开始评审前的最新代码为准，纳入当时已有的相关手动修改；旧评审仅作为对应快照的历史证据。

### Session 2026-11-27

- 版本插件在每次构建开始时读取一次当前 UTC 时间并写入 `VERSION`。候选发布标识取自归档中的该字段，同源字节比对使用隔离的固定测试时钟。 [时间戳来源确认](requirements/raw/2026-11-27-release-timestamp-source.md)
- 版本表由发布流水线中的独立作业准备。下载步骤只交接下载结果和文件。后续步骤在下载成功时另存更新后的版本表，明确缺失时新建。 [流水线内准备版本表](requirements/raw/2026-11-27-release-table-workflow.md)

### Session 2026-11-29

- 发布流水线采用「测试 → 构建 → 定版 → 上传」四段结构。每段由独立的可复用 job 文件承载，文件名使用 `skills-job-*.yml`。
- 事件入口由独立的流水线文件承载，文件名使用 `skills-pipeline-*.yml`。不同事件的流水线按需调用 job 并声明依赖顺序。
- 本轮确认流水线结构和文件命名。各 job 内部的 step 待实现底座就绪后再设计。
- Q: 首轮流水线底座覆盖哪些入口，何时开展测试？ → A: 首轮仅拆分 job 文件并编排测试环境入口。job 拆分阶段不单独测试，相关测试在后续 step 环节开展。（首轮范围见下节的最新确认。） [用户原话与确认](requirements/raw/2026-11-29-release-pipeline-jobs.md)

### Session 2026-11-30

- 首轮范围调整为创建四个独立 job 文件并补齐各自的基础逻辑。随后逐文件完成业务，每项业务操作对应一个 step，相关测试随各 job 的 step 实施。四个 job 都完成后再设计事件流水线。本次确认用于调整规划和任务。 [实施顺序原文](requirements/raw/2026-11-30-release-job-implementation-order.md)

- `payload.gz` 只包含展开的 `core/payload/` 内容。定版从外层 `core/VERSION` 读取发布版本并生成版本记录，安装时按所选版本的固定归档地址、字节长度和 SHA-256 核验。

### Session 2026-12-01

- 构建版本文件改为 `core/VERSION.JSON`。打包插件生成 `core/payload.gz` 后，将归档原始字节的 SHA-256 写入同次版本文件的 `sha256` 字段。定版只读这份构建版本文件，直接沿用其中的发布时间戳和摘要。 [用户原话](requirements/raw/2026-12-01-build-version-json.md)
- 定版只读取同次构建制品，并通过 `versionJson` 输出一条 JSON。上传直接获取同次构建制品和该输出。 [用户确认](requirements/raw/2026-12-01-build-version-json.md)
- 最后一个 step 直接写入组装文件。测试桶对象由独立验收回读。 [用户确认](requirements/raw/2026-12-01-build-version-json.md#上传收尾)
- 先用 GitHub `release` 环境已配置的测试桶验证发布，公网下载地址后补。旧流水线文件已清理，推送和复用调用使用同一个新入口。 [测试环境接入记录](implementation/T017.md)

### Session 2026-12-03

- 用户确认用复合 Action 归类技能发布步骤，并要求移除原独立 job 文件。测试发布入口直接定义四个 job，业务步骤由各自的复合 Action 提供。 [发布契约](contracts/build-and-publish.md#入口配置与制品交接)
- 用户确认流水线通过 Vite 的 `mode` 选择安装入口配置。Vite 构建时加载该模式的 HTTPS 下载根，并将同一个值交给入口和定版。测试和生产使用各自的模式配置文件，下载根缺失或无效时构建失败。 [用户原话](requirements/raw/2026-12-03-vite-download-base.md) · [构建制品交接](implementation/T012.md#构建制品交接下载根)
- 用户确认安装器从 `release.json` 选取记录，使用同一条记录的 HTTPS 下载地址和 SHA-256。定版发布使用同次构建制品确定固定归档键、归档字节数和版本记录。 [T012 收尾确认](implementation/T012.md#收尾验收)

### Session 2026-12-07

- 用户提出「推送分支存在合并到 `release` 的 PR 时触发」的入口设想，并核对 [001 事件契约](../001-skills-distribution/contracts/pipeline.md#事件提交与授权)。评估后确认保持推送触发且不筛选分支。随后确认测试与生产共用一个入口，由顶层锚点 `PUBLISH_TARGET` 决定目标：`main` 推送进入生产，其余分支进入测试，标签与分支删除不发布，复用调用以 `target` 输入选择。上传按目标选择 `SKILL_DEPLOY_PROD_R2_BUCKET_NAME` 或 `SKILL_DEPLOY_RELEASE_R2_BUCKET_NAME`，账号与凭据共用；生产本地验证、下载根与 `profile` 待确认项见 [T019 实施](implementation/T019.md)。已记录的约束为 `pull_request_target` 固定从默认分支读取工作流定义、公开仓库默认阻止该事件、环境保护规则按默认分支评估三项，均不作为本期入口依据。 [入口与制品交接](contracts/build-and-publish.md#入口配置与制品交接) · [T017 入口评估](implementation/T017.md#入口评估)

### Session 2026-12-08

- 用户确认移除发布流水线的测试步骤，理由是测试内容尚未确定。已删除工作流的 `test` job、`.github/actions/skill/test` 复合 Action、技能包的 `test:release` 聚合脚本和它调用的三组用例文件；流水线改为「构建 → 定版 → 上传」，构建自行安装依赖，不再交接 `skills-release-lock` 锁文件制品。测试重新设计前不设自动门禁，任何一次发布均不得记为「已通过测试」。重新设计须回填 FR-012、SC-002 与实际入口。 [发布契约](contracts/build-and-publish.md#入口配置与制品交接) · [T017 决定记录](implementation/T017.md#2026-12-08-移除测试门禁)
- 用户确认不在流水线和构建脚本中固定集合规则，仅在各集合的 `collection.config.ts` 中设置；当前进入生产的集合只有 `frontend` 和 `coding`（`workflow` 与 `profile` 改为 `mode => mode !== 'production'`，`eval` 保持 `mode => mode === 'development'`）。生产下载根确认为 `https://r2.prod.heleneto.online`，已更新至 `packages/skills/.env.production`。T017 不单独空跑，待本轮改动提交推送后直接核对流水线；T018 不单独配置认证 S3，推送后在后续实施中顺手通过公网 `curl` 或安装脚本验证。 [构建与发布契约](contracts/build-and-publish.md#构建入口) · [T019 实施](implementation/T019.md)
- 用户确认测试环境无需对早期历史认证 S3 地址做兼容迁移，跳过版本表备份与 URL 改写。提交 `f30c6e5` 推送后触发三 job 流水线 [run 47971842450](https://github.com/Ena-Heleneto/agent-foundry/actions/runs/47971842450) 全绿通过，随后完成测试桶公网回读与隔离项目 `--no-mount` 默认/显式版本安装验收，T017、T018、T020 收口。 [验收证据](implementation/T017.md#2026-12-08-三-job-实跑与测试桶公网验收t017--t018--t020)
- 已补充验证引擎与 Spec Kit 挂载脚本：`speckit-mount.test.mjs` 与 `vite-plugin-engine.test.mjs` 24 项全绿，并在隔离 Spec Kit 项目中用本机真实 `specify 1.4.1.dev0` 执行本地 `dist/core/payload/engine/install.sh` 成功安装并启用 4 个扩展（3 个 hook 与 `speckit.modes.increment` 命令）；公网 `install.sh` 不带 `--no-mount` 的端到端自动挂载与 `--hidden` 仍未实测。维护者确认 GitHub `production` 环境变量已配置完成，待完成 T019 受控失败验证及推送 `main` 的真实生产发布与回读。 [实测记录](implementation/T017.md#2026-12-08-三-job-实跑与测试桶公网验收t017--t018--t020) · [T019 现状](implementation/T019.md)

### Session 2026-12-09

- 用户确认生产验收需要通过 PR 合并到 `main`，生产实跑及回读仍由 T019 留证。随后确认本轮核对已有失败中断逻辑，生产实跑和回读等手头工作全部完成后再最终验证；不单独增加故障注入流程。现有代码核对、5 项工作流回归和 10 个 Bash 步骤语法检查已通过，T019 保持未完成。 [核对记录](implementation/T019.md#2026-12-09-失败中断逻辑核对与后续顺序)
- 用户确认 T021 在 `packages/skills` 的文档包构建中生成临时文档，包含使用方法、安装方式和必要前置；`apps/docs` 引用文档包并渲染。实现沿用 `dist/docs/index.md` 与现有 `skills` 内容集合，在 `/skills` 展示指南，安装示例使用同次构建的下载根。 [实施方案与验收](implementation/T021.md)

- T022 已完成清理核查，修正当前视图及失效导航，保留有消费者或历史取证用途的探针、助手与验证骨架。现行工作流按 `github.ref` 分组，与 FR-009 的同目标串行要求存在待处理差异；清理不修改发布行为，也不把该要求记为已满足。T019 仍待手头工作全部完成后的最终生产验收。 [清理记录](implementation/T022.md)

- 用户随后确认以当前代码为基准。并发契约采用现行 `skills-publish-${{ github.ref }}` 与 `queue: max`：同一 ref 共用队列，不同 ref 即使写入同一目标也不保证串行；目标解析、对象条件写入及失败终止行为保持不变。此前 T022 记录的并发分组差异按此决定收口，不再列为代码修复或生产验收前置；队列事件未实跑的状态继续保留。 [并发基准确认](implementation/T022.md#2026-12-09-以现行代码确认并发基准)

- PR #13 合并后，用户要求验收生产。运行 `48261627965` 的构建与定版成功，实际 checkout、production 模式、三 job 环境及同次 Artifact 已核对；上传因实际运行时桶名输入含 CRLF 触发 `Invalid bucket name`（退出码 252），在查询版本表阶段终止，三对象 PUT 未执行。生产版本表回读为 HTTP 404，T019 保持未完成；需核实桶名来源并确认有效输入后以新运行验收。本次未修改环境变量或发布代码。 [生产首跑验收](implementation/T019.md#2026-12-09-生产首跑验收未通过)。

- 用户进一步确认：启用 PR 自动合并后，先完成生产发布，成功才允许合并到 `main`，合并后不重复发布。按随后确认的最小方案，单一入口排除 `main` 推送，监听目标 `main` 的 PR 生命周期与自动合并事件，在三个发布业务 job 后增加 `publish-result`。`build.if` 读取事件快照，最终检查只汇总三个业务 job 的 result；生产共用队列，测试仍按 ref。必需检查为 `skills-production-ready`，失败、跳过、取消均不能算成功。此项更新前文“合并后发布”和全链路 ref 分组的当前约定，历史核查记录保持发生时原文。 [实施计划](implementation/auto-merge-plan.md) · [发布契约](contracts/build-and-publish.md#入口配置与制品交接)
- 运行中的事件快照不会随 PR 状态更新，取消自动合并或新增提交不会自动停止在途上传；GitHub 依据远端规则校验当前提交，已写对象不自动回滚。仓库自动合并、Active Ruleset 和生产 Environment 的 PR 合并引用许可尚需配置及实跑，T019 保持未完成。

- 用户随后撤回自动合并前发布方案，明确恢复 `main` 分支 push 触发生产、其他分支 push 触发测试；移除 PR 事件与自动合并启动条件，复用输入恢复 test/production，所有发布按 ref 排队。保留无桶回退；用户随后要求移除 `publish-result` Action，一并移除调用 job，入口恢复构建、定版、上传三个业务 job，不再产生 `skills-production-ready` 检查。远端 Main Ruleset 的旧必需检查需调整，本轮未改远端；生产失败不撤销已完成的合并，T019 仍待新生产运行及回读。以上自动合并方案保留为历史，现行要求以本项及下文为准。 [恢复 push 记录](implementation/T019.md#2026-12-09-恢复-main-push-生产发布)

### Session 2026-12-10

- 用户确认生产验收通过并授权规格收尾。PR #14 合并提交 `ce43af7` 触发的 main push 运行 [48303028525](https://github.com/Ena-Heleneto/agent-foundry/actions/runs/48303028525) 于 12 月 9 日晚完成，三个业务 job 全部成功。12 月 10 日独立核对 production 模式与环境、同次 SHA、日志和 Artifact，生产公网归档及入口原字节、版本表首条均与同次候选一致；T019 完成。Main Ruleset 已无旧发布必需检查，本次 main 生产环境许可由成功 deployment 记录证明。历史首跑失败保留。 [生产验收证据](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过)
- 生产版本 `20261209T123516828Z` 的公网默认及显式版本 `--no-mount` 安装均通过，三项技能的 6 个正文和参考文件与同次制品一致。T021 指南与当前规格同步生产已验收状态，保留公网端到端 Spec Kit 自动挂载、`--hidden` 和专门平台边界事件的未覆盖说明。
- 测试体系重设计留待后续确认范围，不恢复已撤销门禁或新增独立故障注入；本次收尾不修改发布行为或远端资源。历史记录中的“待验”描述保留为发生时事实，当前状态以本节及 T019 最新验收记录为准。
- 用户明确确认本 Spec 结案。本期任务均已完成或按决定撤销，生产验收证据和指南已同步；公网自动挂载、`--hidden`、专门平台边界事件及测试体系重设计保留为后续工作，不记为已验证，也不再作为本期结案前置。 [结案记录与后续工作](tasks.md#结案记录)

## User Scenarios & Testing _(mandatory)_

### User Story 1 - 按环境确认交付内容 (P1)

集合作者希望在同一份集合配置中声明启用条件，并能从各环境的实际构建产物确认技能及其派生交付内容。

**优先理由** 发布产物与本地挂载都依赖正确的集合选择。

**独立验证** 用同一个 `build` 构建默认 `production` 和显式 `development`、`release`、`production`，用集合级与技能级开关的正反夹具检查实际技能目录、启用的集合插件及其派生产物。默认构建与显式 `--mode production` 应采用相同的集合选择。

1. 各模式按集合配置交付技能及适用派生内容。集合规则仅在各集合的 `collection.config.ts` 中声明，不在流水线或构建脚本中硬编码；当前配置下 `coding` 与 `frontend` 在三种模式均启用，`workflow` 与 `profile` 仅在非生产模式启用，`eval` 仅在 `development` 启用。
2. 在集合按布尔值启用时，只交付其中启用且符合现有交付规则的技能。集合关闭时，组内技能即使开启也应全部跳过。
3. 针对同次构建核对技能目录、集合插件、隐匿候选和 Spec Kit 挂载材料时，各处应使用一致的集合选择。
4. 未传 `--mode` 的 `build` 使用 Vite 默认 `production`，与显式 `--mode production` 选择一致。生产模式构建不自动部署。

### User Story 2 - 连续发布并保留已交付版本 (P1)

发布维护者希望把同一提交的构建成果发布到指定环境，能够核对当前默认版本和历史归档。

**优先理由** 安装者依赖版本表指向完整的交付，发布中断或并行触发时尤其需要保持这项契约。

**独立验证** 从无版本表的隔离目标连续执行两次发布，第二次可补发旧提交。读取同次构建版本文件、归档和版本表，核对发布标识、归档摘要、条目顺序及两份归档的可访问性。

1. 当确知测试桶尚无版本表时，首发应先在工作区生成只含本次发布的候选索引。归档校验和安装入口交付成功后，才将该索引写入桶根。
2. 当版本表已有一条有效记录且第二次发布成功时，首条应指向第二次归档，首次条目和归档继续可用。补发旧提交也按本次成功发布置顶。
3. 所有发布按 `skills-publish-${{ github.ref }}` 排队且不取消在途，同一 ref 共用队列；不同 ref 即使写入同一目标也不保证串行。后续运行取得槽位后按自身提交构建，并在上传时读取当时版本表。条件写入冲突时当次失败并终止，已写对象不自动回滚。
4. 当归档、入口、索引任一交接材料缺失或归档核验失败时，发布不得将本次版本列为已交付。测试门禁在重新设计前不参与放行。
5. 完成测试桶部署后，维护者可按实际对象键回读归档、入口和版本表，并将同次运行的对照结果存为部署证据。
6. 当归档上传或校验失败，或桶根安装入口、版本表写入失败时，本次部署应报告失败并终止，不重试。报告应标明失败步骤和已经写入的对象。

### User Story 3 - 使用固定入口安装指定归档 (P1)

安装者希望用测试或生产环境提供的固定入口选包，默认安装当前首条记录，也能精确选择一个历史版本。

**优先理由** 安装结果是发布契约的直接验收信号。

**独立验证** 为隔离项目提供两份内容可区分的真实归档和有序版本表，运行实际安装入口，核对下载请求和安装后的文件。

1. 在两条有效记录且第一条标识并非字面排序中最大值时，省略版本或传入 `latest` 应下载第一条指定的归档，校验成功后安装该归档的技能。
2. 在显式指定第二条记录的标识时，入口应下载并安装第二条对应的归档。显式标识缺失或匹配多条记录时，入口应报错。
3. 当版本表或选中记录无效、HTTPS 下载失败，或下载归档的 SHA-256 与选中记录不匹配时，入口应报告失败，项目写入为零。
4. 公网下载根可用后，在隔离项目运行真实环境的固定入口，应能获取有效索引，从实际 HTTPS 地址下载对应归档并完成安装。

### User Story 4 - 逐项评审构建代码和旧脚本 (P2)

维护者希望清楚知道现有构建插件的问题、仍在使用的脚本以及可安全清理的旧代码，并让后续改动沿用本项目用户手写代码中可复核的风格。

**优先理由** 审查结果为有调用方的构建和安装能力提供回归依据，也确定清理范围。

**独立验证** 对照插件和脚本清单抽查审查记录、调用依据、已删文件或保留决定及回归结果，核对风格说明中的实际源码示例与本功能的改动。

1. 当插件审查完成时，维护者应能逐项找到问题、受影响调用方、处理结果和可复验的验收证据。
2. 当旧脚本的直接和动态引用都得到核对时，只清理已证实无消费者的代码。仍被调用或用途未证实的代码应保留，并有调用方及用途或待复核原因。
3. 当本功能后续产生代码变更时，审查者应能在本 Spec 目录找到先行保存的项目编码风格规则及源码示例，并据此核对改动。

### User Story 5 - 依据测试环境验收接入生产 (P2)

发布维护者希望在 PR 合并到 main 后由 push 发布生产，并能区分测试环境验收、生产运行、发布结果与对象回读的证据。

**优先理由** 生产取决于先行测试环境的实际验收，公网地址的补齐有独立的交付安排。

**独立验证** 先核对测试桶对象回读，再核对旧生产合并前门禁已移除且生产环境允许 main 引用；按适用授权合并 PR，以 main push 验证 production 目标、同次制品交接与发布结果。构建和定版失败应阻止后续上传，上传失败应停止剩余写入。生产对象回读和公网安装分别留证，代码检查不替代远端实跑。

1. 测试桶对象回读未通过时，生产入口应保持待接入。
2. 测试桶对象回读通过且生产配置有效后，main push 或复用输入 production 选择生产，其他分支 push 默认测试。入口不监听 PR 或自动合并事件。保留定版前构建 SHA 与 `github.sha` 的比较，结果汇总 Action/job 和 `skills-production-ready` 检查已移除，入口只保留构建、定版和上传三个业务 job。发布发生在 main push 后，不再以生产成功作为合并前置。测试与生产使用各自的桶，缺失桶变量不得跨目标回退。
3. 测试桶公网下载根尚未补齐时，公网安装记为缺前置。地址补齐后须用实际公网入口完成独立验收。
4. 上游失败、跳过或取消时，后续依赖 job 不得继续发布。旧运行重试受首次运行条件限制，不能通过完整发布链路。生产发布失败不撤销已完成的合并，已写对象不自动回滚。

### Edge Cases

- 版本表对象明确不存在时可初始化。拒绝访问、网络故障、无法判定是否存在或已存在的版本表不可读、格式无效时，报告原因并停止本次版本登记。
- 归档已上传但入口或索引写入失败时，本次部署失败并停止。记录已写入对象和失败阶段，索引不得新增未完整交付的版本，先前登记的有效历史继续可用。
- 同一发布标识与已有归档发生内容冲突时，保留已交付内容并报告冲突。维护者另行发起发布时，按独立的新发布处理。
- 版本表已有条目但显式选择的版本不可用时，报告所选版本的失败。默认首条不可用时也应报告失败，自动回退留待后续。
- 在旧路径出现文本匹配时，区分真实调用、动态生成路径、夹具和历史说明。引用已指向不存在位置的调用方仍需记录，单次搜索结果不足以判定现存脚本可删。
- 标签、分支删除或旧运行重试不满足构建条件时，业务 job 跳过，不执行发布。main push 后发布失败不撤销已完成的合并；不能将发布失败等同于生产桶零写入。

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001** 集合配置 `defineCollectionHandle` 必须支持集合级布尔字段 `enabled`，可直接声明或根据当次 Vite `mode` 求值。环境值为 `development`、`release` 或 `production`。扫描先判断集合，再按 `skill` 下各项的 `enabled` 选择技能。
- **FR-002** 同次构建的集合选择必须共同约束技能复制、集合插件发现、隐匿候选和挂载脚本。技能包只保留 `build`，未传 `--mode` 时沿用 Vite 默认 `production`；显式环境由 `--mode` 选择，默认与显式 `production` 的集合选择一致。发布材料及真实部署行为仍按发布入口处理。
- **FR-003** 评审以该环节开始前的最新代码为准，必须记录实际评审输入并完整覆盖 `packages/skills/build/plugins`、`packages/skills/script` 及其构建、安装和测试调用链。对构建插件逐项记录问题和调用影响，实施评审确定的范围内优化，并附可复验的验收证据。历史结果只证明所评快照，不代替对后续改动的核对。
- **FR-004** 清理旧脚本前必须核对直接引用、导出与配置、动态路径、工作流、安装入口、测试和历史使用依据。确认无引用后清理对应旧代码，并记录实删项。仍被引用的代码须记录调用方与用途，证据不足时须说明保留依据。
- **FR-005** 本功能后续新增或修改代码前，须在本 Spec 目录保存从用户手写代码中提炼的规则与可定位源码示例，并依该记录编写和审查改动。
- **FR-006** 测试和生产必须使用各自的 R2 桶，沿用共用访问凭据配置。各桶的发布对象为根 `install.sh`、根 `release.json` 和 `release/<时间戳>/skills.tar.gz`。旧 SHA 目录由维护者手动处理。
- **FR-007** 技能包每次构建开始时必须取一次当前 UTC 毫秒时间，在 `core/VERSION.JSON` 写入该时间戳和源码包版本。准备发布候选时，直接采用同次构建的 `core/VERSION.JSON` 中的时间戳，候选发布标识、固定归档目录和版本表 `version` 均取该值。源码包版本以 `package.json.version` 为准。本地构建可在无线上版本表和凭据的情况下完成。
- **FR-008** Vite 写盘构建须在 `dist/core/` 交付 `payload/engine/`、`payload/skill/`、`install.sh`、`download-base.txt`、`VERSION.JSON` 和 `payload.gz`，将已生成的说明、许可和技能清单汇入 `dist/docs/`。Vite 从当次模式加载 `VITE_SKILLS_DOWNLOAD_BASE_URL`，将同一个必填 HTTPS 下载根写入 `core/install.sh` 和 `core/download-base.txt`。`vite-plugin-pack-sha` 以 `core/payload/` 为根将其中的普通文件打包为 `core/payload.gz`，并将归档原始字节的 SHA-256 写入同次 `core/VERSION.JSON`。构建 job 以 `skills-build-dist` 将 `dist/` 交给定版和上传。定版读取同次构建的下载根、时间戳、摘要和归档字节长度，通过 `versionJson` 输出单条版本记录。下载根制品缺失或无效时，定版失败。定版先用隔离制品验收，再核对实际发布运行的跨 job 交接。
- **FR-009** 上传作业下载同次构建制品并接收 `versionJson` 后，经目标桶 S3 接口读取根 `release.json`，本次记录置顶并保留原值与顺序，仅明确缺表时新建。先写固定归档，再写根入口，最后按源 ETag 或缺失状态条件写版本表。所有发布按 `skills-publish-${{ github.ref }}` 分组，启用 `queue: max` 且不取消在途；不同 ref 不保证同目标串行。部署失败当次终止且不重试；另行发布使用新的时间戳和当时版本表。发布失败不撤销已完成的合并，已写对象不自动回滚。
- **FR-010** 本期默认版本由首条记录表达。正式版本工具接管和故障后的回退机制留待后续。
- **FR-011** 桶根安装入口运行时须从对应环境的下载根读取 `release.json`。省略版本或传入 `latest` 时使用数组首条，显式版本按 `version` 精确匹配一条记录。入口按所选记录的 HTTPS `url` 获取归档，在解包及写入项目前核对同一条记录的 `sha256`。必需字段无效、下载失败或摘要不匹配时须报告原因，项目写入为零。项目级技能安装及适用的挂载和隐匿接口纳入兼容核对。面向公网的版本表须使用实际 HTTPS 归档地址。
- **FR-012** 发布流水线在测试内容重新设计前不设自动测试门禁。2026-12-08 删除的 `test` 作业、测试复合 Action、`test:release` 与三组用例不在本次恢复；任何发布均不得记为已通过未执行的测试。结果汇总 Action/job 和 `skills-production-ready` 检查已按用户决定移除。重新设计测试时仍须回填本要求、SC-002 与实际入口。
- **FR-013** 测试与生产共用 `skills-pipeline-release.yml`。`push` 不筛选分支，main push 进入生产，其余分支进入测试；标签与分支删除不发布。不监听 `pull_request` 或自动合并事件。复用输入 `target` 缺省为 test，显式 production 可选择生产。`PUBLISH_TARGET` 将 main push 或 production 输入解析为生产，目标决定模式、Environment 和桶变量；所选桶值缺失时失败且不回退另一目标。PR 合并到 main 后由 push 发布，发布成功后独立回读三对象并核对同次候选，公网安装单独留证。
- **FR-014** 生产仍以前序测试桶对象回读通过为前置。`build.if` 仅允许首次运行、非删除的分支引用，不读取 PR 或自动合并状态。保留 `run_attempt == 1`，直接重跑不得通过完整发布链路。production Environment 须允许 main 分支引用；远端 Main Ruleset 应移除 `skills-production-ready` 作为生产合并前门禁的配置。仓库自动合并及其他分支保护规则属于独立配置，本流程不再要求启用自动合并。远端调整和实跑证据缺失时保持待验。
- **FR-015** 入口编排 `build → prepare-release → upload`，三个业务 job 调用同一工作流提交中的复合 Action。定版保留实际构建 sourceRevision 与 github.sha 的比较；upload 要求非空 versionJson，依赖关系及 Shell 错误传播控制失败中断。`publish-result` Action 及其调用 job 已移除，不再产生 `skills-production-ready` 检查，不另增结果汇总或自动合并门禁。工作流不新增权限，也不直接调用合并 API。

### Key Entities _(include if feature involves data)_

- **集合配置**。集合标识、当次构建模式、集合开关、技能开关和适用的插件及安装附属材料。
- **发布候选**。同次 Vite 构建生成的归档和安装入口，以及定版输出的版本记录，关联源码提交、源码包版本、发布时间戳和核验摘要。
- **版本表**。由目标 R2 桶持久化的有序发布记录。每个版本对象记录唯一发布标识和固定归档下载地址。新发布的版本对象还记录该归档的 SHA-256 摘要和字节长度。首条是默认选择。
- **验收记录**。被测提交、目标环境、动作、预期信号和实际结果。部署证据还关联真实对象键和同次候选。

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001** 分别核验 `development`、`release` 和 `production` 的实际构建产物。按集合配置启用的集合及适用派生内容与环境一致；默认 `build` 与 `build --mode production` 的选择结果相同。同次构建四类消费者的集合选择矛盾数为 0。
- **SC-002** 测试门禁移除期间把未执行测试记为通过的次数为 0。发布入口只保留三个业务 job，构建或定版失败后继续上传的次数为 0；上传失败后继续执行剩余写入的次数为 0。生产由 main push 或显式复用输入触发，PR 自动合并事件导致额外生产发布的次数为 0。结果汇总 Action/job 已移除，不再产生生产合并前门禁。测试重新设计后另行回填测试执行率与失败放行次数。
- **SC-003** 两份可区分的归档各完成一次实际安装验证，分别覆盖默认首条和显式历史版本。下载和安装内容与选中归档的匹配率为 100%。替换下载归档并保留原发布摘要时，入口报告 SHA-256 不匹配，项目写入次数为 0。
- **SC-004** 从无索引起连续成功发布两次时，每次的构建版本标识、归档目录及索引标识一致，第二次保留首发条目。用同次构建的新制品验收时，`VERSION.JSON`、实际归档和定版版本记录的 SHA-256 三者一致。并行触发和失败场景中，已登记的不同内容归档覆盖数、已交付记录丢失数和未完成版本入表数均为 0。至少验证一次部署写入中途失败，运行结果为失败，同次发布的后续部署尝试次数为 0。
- **SC-005** 至少一次测试桶实际部署可按对象键回读三份材料，归档摘要、入口字节和索引首条三项均与同次候选对应。公网地址具备后，在至少一个隔离项目经真实公开入口完成一次下载、校验与安装，分别留存三类结果。
- **SC-006** 插件审查结果逐项附问题、调用影响及验收依据，旧脚本审查覆盖其直接和动态使用路径。清理项有证据的比例为 100%，有有效消费者的旧代码误删数为 0。本 Spec 内有一份可按实际用户源码复核的风格记录。
- **SC-007** 每次接入生产保留测试桶回读证据，并在旧 `skills-production-ready` 必需检查已移除、production Environment 允许 main 引用的配置下，验证至少一次 PR 合并后由 main push 成功完成生产发布。核对构建条件不满足时不发布、上游失败时中断后续步骤，记录目标环境、提交 SHA、同次三对象和回读结果；缺远端调整或实跑证据时不标为通过。

## Assumptions

### 范围与兼容边界

- 本期范围为主线 `packages/skills`，包括用户明确提出的构建插件评审和优化。紧急版候选构建、源码挂载及独立固定 Git 来源另循原规格。MCP 和 `estimate-context` 仍使用旧 `dist/manifest.json`，其契约修复留待对应工作。 [主线迁移记录](../001-skills-distribution/implementation/repository-migration-files.md#六发现的差异不混入搬迁修改) · [MCP 当前前置](../../../apps/docs/content/mcp/index.md)
- 新版根布局、时间戳发布标识和首版三个测试场景采用本次确认。旧 `curl/` 桶路径、SemVer 发布键及早期门禁假设沿原记录追溯。已有有效安装行为纳入回归核对。 [旧安装交付契约](../001-skills-distribution/contracts/curl-delivery.md) · [已确认的 R2 发布布局](../002-conversation-to-skill/requirements/raw/2026-11-24-r2-release-layout.md)
- 开发阶段将彼此独立的调研、核对和审查尽量交给子代理并行处理。子代理主动汇报结论，主代理继续推进手头开发。

<a id="当前分支依据"></a>

### 历史基线与当前验收

- 在 `1bcc1bd` 快照中，`profile` 的 `enabled: true` 已提交，扫描仍在精确的 `release` 模式以 `publish: true` 过滤。当时 `coding`、`frontend`、`workflow` 声明参与发布，`eval` 和 `profile` 未声明。开发模式下 `eval` 的技能开关不构成正式发布授权。 [历史评审](analysis/build-plugin-review.md#已有专项任务接手的问题) · [eval 迁移差异](../001-skills-distribution/implementation/repository-migration-files.md#六发现的差异不混入搬迁修改)
- 根 `build`、技能包 `build` 和构建 job 可触发主线构建。引擎、隐匿和工作流挂载插件分别参与集合选择或派生产物生成；本期不使用临时开发挂载脚本验收。 [根脚本](../../../package.json) · [技能包脚本](../../../packages/skills/package.json) · [构建 job](../../../.github/actions/skill/build/action.yml) · [引擎](../../../packages/skills/build/core/vite-plugin-engine/index.ts) · [隐匿](../../../packages/skills/build/core/vite-plugin-engine/sub-plugins/vite-plugin-hidden-install/index.ts) · [Spec Kit 挂载插件](../../../packages/skills/src/workflow/plugin/vite-plugin-speckit-mount/index.ts)
- 从 `1bcc1bd` 的隔离源码构建，默认模式 `production`、显式 `development` 和显式 `prod` 均交付 11 项技能，包含 `eval` 与 `profile`。`release` 交付 7 项，来自 `coding`、`frontend`、`workflow`，且只有该模式交付 `curl/skills.tsv`。覆盖 `outDir` 时，`VERSION` 等资产写入指定目录，技能仍写到固定 `dist/skill`。完整配置的 `write: false` 复跑返回 8 项资产，未创建输出目录。默认类型检查通过，但遗漏动态挂载源码，临时纳入后复现一处 TS2345。这些是 T002 快照的历史结果。 [T002 专项发现](analysis/build-plugin-review.md#已有专项任务接手的问题) · [实测记录](analysis/build-plugin-review.md#本轮验证记录)
- T008 以含未提交改动的工作区快照核对隔离构建。默认和显式 `production` 的产物逐字节一致，各有 8 项技能。`development` 有 11 项技能，`release` 有 8 项技能并生成测试发布材料。集合过滤、派生产物及 `write: false` 均通过。 [T008 验收记录](implementation/T008.md#实际结果)
- T008 用实际提交 `8563253` 复验环境构建。含空格的相对和绝对 `outDir` 各有 8 条有效安装映射，正文均在对应目录内。`write: false` 返回挂载资产，动态挂载插件纳入常规类型检查，命令挂载夹具修复后通过原有回归。默认容器导出有 8 项技能，其 32 个构建文件与宿主默认构建逐字节一致，归档内 30 个文件均与容器导出匹配。 [T008 构建和容器验收](implementation/T008.md#2026-11-27-续接验收)
- T009 在构建开始时取一次当前 UTC 时间，并在 `VERSION` 输出源码包版本与发布标识。固定测试时钟复建和归档读回均通过。当时的部署直接运行 `release` 构建，读取 `packageVersion` 拼接归档名，按源码 SHA 和运行标识上传，并会取消同目标在途运行。测试放行是占位，生产文件是草稿。安装源使用示例下载根，已有首条与显式版本选择，以及下载校验后调用引擎的行为。旧工作流可在提交 `8ddf471` 中查阅。 [T009 验收](implementation/T009.md#构建时钟复验) · [现行发布入口](../../../.github/workflows/skills-pipeline-release.yml)
- T001 已保存代码风格及可定位的手写样本。2026-11-25 的隔离基线中，四组 Node 分发用例通过 64 项，技能包 Python 测试通过 39 项。T002 完成构建插件和调用链评审，复跑四组 Node 用例仍为 64 项通过。另有两项旧工作流测试因引用已移除的 YAML 失败。评审记录了四类可复现问题和各自的影响，具体优化范围仍待 T003 确认。 [代码风格](coding-style.md) · [T001 基线](implementation/T001.md#实际复跑结果) · [T002 评审](analysis/build-plugin-review.md)
- T004 已核对 `packages/skills/script` 的 15 项文件。实际 release 构建和本地 `pnpm pack` 确认当前发布包不含旧脚本。旧默认路径已失效，显式指向 `script/old` 后，8 项定向 Node 调度测试通过。`script/old` 的 14 项有测试、内部依赖或历史用途未决等保留依据。空占位 `script/curl/.gitkeep` 是 T005 唯一清理候选，实际清理及回归待执行。归档内 `script/hidden-install.sh` 的回退由现行引擎及其回归覆盖。 [逐文件核查](analysis/legacy-script-review.md#逐文件处置依据) · [T004 实测](analysis/legacy-script-review.md#本轮验证) · [T005 清理结果](analysis/legacy-script-review.md#t005-清理执行)
- T024 已验证 Vite 归档与 `core/VERSION.JSON` 中的同次归档摘要，T010 用实际构建验证单条 `versionJson` 输出和构建制品原字节。T014 负责远端版本表，T017 验证 GitHub Actions 上的实际跨 job 交接。工作流与归档回归已迁到现行入口和真实 Vite 构建，连同环境选择用例共 11 项通过。 [T024 构建复验](implementation/T024.md#2026-12-01-构建版本文件复验) · [T010 独立验证](implementation/T010.md#本地只读交接复验) · [验收指南](quickstart.md#1-本地工具和基线)
- T014 已在本地隔离对象存储验收上传。T015 已用实际定版和上传步骤验证同桶连续两次发布及四类失败路径。 [上传实测](implementation/T014.md#直接上传实测) · [连续发布实测](implementation/T015.md#本地验收)
- T017 初次接通流水线时，三组门禁本地通过，包含 44 项 Node 用例和 6 个隔离发布场景。同一锁文件在测试与构建中的复用、实际构建制品的定版和隔离上传均在本地验证。 [T017 本地验收](implementation/T017.md#本地验收与待验项)
- 2026-12-03 在当前工作区验证 `release` 构建和定版，安装入口与新版本记录使用同次构建提供的下载根。现行发布门禁通过 49 项 Node 用例和 6 个隔离发布场景。测试桶的公网对象可匿名读取。试装时所读版本表的归档链接仍指向需要认证的 R2 S3 地址，下载返回 HTTP 400。更新后的 GitHub 流水线、同次测试桶对象回读与公网安装仍待验收。 [T012 实测](implementation/T012.md#构建制品交接下载根)

- 2026-12-08 按用户决定移除测试门禁：删除工作流 `test` job、`.github/actions/skill/test`、技能包 `test:release` 与三组用例文件，流水线改为「构建 → 定版 → 上传」，构建以 `pnpm install --no-frozen-lockfile` 自行安装依赖。此前首跑 `47794564261` 在四 job 结构下已全绿并写入测试桶（版本 `20261207T095516328Z`），该结果只证明旧结构，不再作为门禁证据。现行三 job 结构尚未在 GitHub 运行。 [首跑证据](implementation/T017.md#2026-12-08-首跑核对) · [决定记录](implementation/T017.md#2026-12-08-移除测试门禁)

### 规划时待确认与复核

- T003 修改前，先以该轮评审开始前的最新代码复核构建插件及调用链。对比 T002 的历史证据，确认仍成立的问题、新发现和优化范围，再实施并复验。依据 T004 的逐文件结论复核 T005 的清理候选，再核对有效入口和历史夹具。 [评审与清理任务](tasks.md#构建插件评审与优化)
- 环境选择使用 Vite 当前 `mode`；包内 mode 传递、扫描和实际构建产物按对应任务验收。工作流按发布阶段接入，临时手动挂载脚本不纳入本期。
- 用已确认的 `VERSION.JSON` 字段格式、UTC 毫秒粒度及固定测试时钟核对同源复建，实算同次归档的 SHA-256。 [数据模型](data-model.md#发布候选) · [字节比对](quickstart.md#3-比较同源构建与交接候选)
- 核对旧公开地址或 SemVer 条目的真实消费者，确定兼容范围。核对包内 `curl/install.sh` 和 `engine/install.sh` 的接口，以及旧安装器是否仍需读取 `md5` 字段。 [旧安装交付契约](../001-skills-distribution/contracts/curl-delivery.md#版本表与固定对象)
- 在具备 `release` 模式配置的构建工作区验证更新后的 GitHub 发布，按实际对象键回读同次候选，再核对公网缓存、入口字节和隔离项目安装结果。 [验收入口](quickstart.md#4-从测试桶回读同次对象) · [安装契约](contracts/install.md#安装前置与结果)
- 后续调整任务清单时，依本规格、方案及调研记录复核当前分支、可复用入口和验证方式。若代码或证据范围发生变化，先补齐相关材料，保留测试环境验收先于生产接入的依赖关系。 [任务清单](tasks.md)
