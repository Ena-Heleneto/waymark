# Implementation Plan: 主线技能按环境构建与发布

**Branch** feature/init · **Spec Kit 功能标识** 003-skills-release-pipeline · **Updated** 2026-12-10
**Input** [功能规格与澄清](spec.md) · [调研与决策](research.md)

## Summary

主线技能构建由扫描器按 Vite 当次 `mode` 统一选择集合与技能。定版从同次制品生成版本记录，上传用制品与该记录更新 R2。测试和生产环境均已完成流水线、三对象回读及公网默认与显式版本安装验收。安装器按选中记录的 HTTPS 地址下载归档，在解包和项目写入前核对 SHA-256。 [构建与发布契约](contracts/build-and-publish.md) · [安装契约](contracts/install.md)

集合环境使用 Vite 当次 `mode`，支持 `development`、`release`、`production`。插件从构建环境取得 mode 交给扫描函数，不由 `vite.config.ts` 传参，也不另设环境变量。技能包保留单一 `build`，不传 `--mode` 时使用默认 `production`；需要显式选择时传 `--mode`。集合交付规则仅在各集合的 `collection.config.ts` 中设置，不在流水线或构建脚本中固定名单；当前配置下 `coding` 与 `frontend` 在三种模式均启用，`workflow` 与 `profile` 仅在非生产模式启用，`eval` 仅在 `development` 启用。工作流按发布阶段接入；临时脚本 `scripts/dev/mount-speckit.sh` 不纳入本期开发或验收。

按两份原始需求为每个功能点设置一个里程碑。手写风格、插件评审、旧脚本清理、环境选择、版本准备与安装器均有验收记录。发布按 `skills-publish-${{ github.ref }}` 排队，保留 `queue: max` 且不取消在途。同一 ref 串行，不同 ref 可写入同一发布目标。部署失败终止并记录现场，已写对象不自动回滚。 [并发依据](implementation/T022.md#2026-12-09-以现行代码确认并发基准) · [里程碑](mvu.md)

环境产物、版本插件和安装入口的专项改动完成后，T003 已按评审开始时的最新代码完成集中评审及确认范围内的优化。评审记录保留实际快照、纳入的相关未提交改动和回归结果；旧评审记录继续作为历史对照。独立构建与对象存储故障信号的隔离验证也已留证。 [T003 实施与验收](implementation/T003.md) · [T013 前置验证](implementation/T013.md)

历史首轮按 2026-11-30 的实施顺序交付测试、构建、定版、上传四个 `skills-job-*.yml` 可复用文件及各自的基础逻辑，再逐文件实现业务 step 并验证。此项保留为发生时的交付记录；后续迁移为复合 Action，测试 job 已于 2026-12-08 撤销。 [规格澄清](spec.md#session-2026-11-30) · [实施顺序](tasks.md#依赖与推荐顺序)

当前 Vite 各构建插件直接写入 `dist/core/` 和 `dist/docs/`。构建 job 交接 `dist/`，其中 `core/VERSION.JSON` 记录 `core/payload.gz` 的 SHA-256。定版沿用构建提供的发布时间戳和归档 SHA-256，补齐下载地址与归档字节长度，通过 `versionJson` 输出单条版本记录。上传使用同次 `dist/` 和定版输出合并并写入版本表。实际步骤的隔离连续发布结果保留为历史证据，相关夹具已随测试门禁撤销。

当前发布入口编排 `build → prepare-release → upload`。三个业务 job 调用同名复合 Action。`main` 推送或复用输入 `production` 选择生产，其余分支推送默认测试。构建仅接受首次运行、非删除分支，按本次提交 SHA 和目标模式生成 `skills-build-dist`。定版使用该制品的 HTTPS 下载根，上传写入目标环境配置的 R2 桶。2026-12-08 的测试运行 `47971842450` 通过三 job、测试桶公网回读与隔离安装验收。PR #14 合并后的 `main` 推送触发生产运行 `48303028525`，三 job 均成功，生产回读及公网默认与显式版本安装通过。 [测试验收](implementation/T017.md#2026-12-08-三-job-实跑与测试桶公网验收t017--t018--t020) · [生产验收](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过)

T021 的文档正文在 `packages/skills/build/docs/vite-plugin-docs/guide.source.md` 维护，构建时写入 `dist/docs/index.md`，安装命令采用同次入口的下载根。`apps/docs` 通过已安装的文档包读取并渲染。指南记录生产验收和公网 Spec Kit 自动挂载、`--hidden` 的未覆盖范围。 [实施与验收](implementation/T021.md)

## Technical Context

| 项目       | 计划采用                                                                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 语言与版本 | 严格 TypeScript 6、ESM、Bash 与 Node.js。使用仓库 mise 工具链、pnpm 12 和 Vite 8；构建 job 自行安装依赖，再构建同次候选，不交接锁文件。       |
| 主要依赖   | 已有 Vite/Rolldown、Node 内建 crypto、Bash/curl/tar/jq/uv、GitHub Actions artifacts、AWS CLI v2 的 S3 API。干净工作区先构建技能包的预设依赖。 |
| 存储       | 测试和生产各一 R2 桶，共用凭据。入口和有序版本表位于桶根，归档使用固定键。CI 制品交接 `dist/`，定版通过 job 输出交接版本记录。                |
| 测试       | 当前回归覆盖构建插件、挂载、版本文件和工作流结构。测试内容待重新设计，发布入口无自动测试门禁。隔离上传结果、实际回读和安装分别留证。          |
| 目标平台   | CI 沿用 Ubuntu 24.04，主线验收在 Linux 的隔离 Codex 项目；技能包脚本用 Vite `--mode` 选择集合，本地 `build` 缺省为 production。               |
| 项目类型   | 主线技能包构建、发布流水线和 Bash 安装入口。                                                                                                  |
| 性能与规模 | 所有发布按 `github.ref` 排队，保留 `queue: max` 且不取消在途；不同 ref 不保证同目标串行。归档用流式摘要，历史有序保留。                       |
| 边界       | 定版读取构建制品并输出版本记录，上传负责远端版本表。源码版本与发布时间戳各自保存。本期不含回退机制、紧急版及 MCP 清单改造。                   |

## Constitution Check

| 宪章要求                     | Phase 0 前检查                                                     | Phase 1 后复核                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| 职责、产物及范围（I、II、V） | 以现行规格和已确认的澄清为输入，目标为技能包 003 的规划产物。      | 方案、数据、契约、验收步骤与状态图按各自职责保存。                                                             |
| 小闭环和技术前置（III）      | 列出 Vite 配置时序、跨 job 交接、R2 状态边界及下载校验等验证目标。 | 小闭环记录假设、输入、可观察信号、证据及依赖。尚需远端或实施的检查按实际状态登记。                             |
| 最小充分验证（IV）           | 复用适用的现有测试，构建与交接针对同次候选和真实消费。             | 已核对现有失败中断逻辑，不新增独立故障注入流程；历史隔离结果与现行回归分别留证。                               |
| 生产顺序与授权（VI）         | release 实际环境证据先于生产接入，外部操作依目标授权。             | 测试与生产均已实跑并回读。活动 Main Ruleset 已无旧汇总门禁，三条生产部署记录证明该次运行获准使用 `main` 引用。 |
| 后续任务规划及清理（VII）    | 本阶段完成总体方案。                                               | 生成任务时复核分支、闭环及技术前置，使用唯一工程状态，并安排结案前的末尾清理。                                 |

## Project Structure

### Documentation (this feature)

研究和技术前置依据见 [research.md](research.md)。字段与状态见 [data-model.md](data-model.md)，主要流程见 [diagrams.md](diagrams.md)，可执行验收及前置见 [quickstart.md](quickstart.md)。

### Source Code (repository root)

```text
.github/
├── actions/skill/              # 构建、定版、上传三个复合 Action
└── workflows/
    └── skills-pipeline-release.yml # 按事件直接定义并编排发布 job
packages/skills/
├── vite.config.ts
├── utils/
├── src/*/collection.config.ts
├── src/workflow/plugin/vite-plugin-speckit-mount/
├── build/                        # 构建插件与构建专用工具
├── tests/distribution/
└── README.md
```

扫描器接收同一 mode 并先解析集合启用状态，使用集合配置的有效 `enabled`，仅在扫描输入未提供该字段时兼容旧 `publish` 规则。发布入口按目标变量取桶名，所选变量缺失时在上传前中断。旧 `packages/skills/script/` 已按 T005 删除，历史核查与删除依据保留。 [旧脚本清理记录](analysis/legacy-script-review.md#t005-清理执行)

T008 已完成环境产物验收。命令挂载测试配置修复后，模式矩阵、四类消费者、自定义输出、内存构建及现有回归均通过。历史容器归档从实际提交 `8563253` 导出，与导出目录逐文件核验通过。当前归档和制品交接由技能包构建与构建 job 承担。 [T008 复验证据](implementation/T008.md#2026-11-27-续接验收)

T009 已验收构建开始时生成的 `VERSION`、固定测试时钟复建和归档内标识。定版从同次构建 `core/VERSION.JSON` 的 `releaseTimestamp` 取得标识，供固定对象键和版本表准备使用。 [T009 验收](implementation/T009.md#构建时钟复验)

## Complexity Tracking

PR #13 合并后的生产首跑在写入前因运行时桶名输入含 CRLF 失败，输入来源未独立确认。T019 以 PR #14 合并后的独立生产运行完成验收，T022 清理核查和按 ref 分组决定继续适用。现有失败中断已通过代码核对和回归，无新增故障注入。公网 Spec Kit 自动挂载、`--hidden` 及队列、删除分支和标签的专门平台事件仍未单独实测。 [生产首跑](implementation/T019.md#2026-12-09-生产首跑验收未通过) · [生产验收](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过) · [发布配置](contracts/build-and-publish.md#github-合并后发布配置)
