# 主线技能构建与发布功能分析

本页汇总现行实现与验收状态，截至 2026-12-10。历史记录对应各自的运行和源码快照。2026-11-25 用户确认按每个原功能点设一个里程碑。 [归档整理提示词](../../requirements/prompts/2026-11-25-skills-release-pipeline.md) · [原始讨论来源状态](../../implementation/T022.md#历史来源与已知边界) · [规格](../../spec.md) · [总体方案](../../plan.md) · [里程碑详情](../../mvu.md) · [任务清单](../../tasks.md)

## 构建插件评审与优化

T001、T002 保存了手写风格与 `1bcc1bd` 快照的基线。T009 版本插件和 T012 安装入口完成后，T003 已按 `cde75f0` 快照评审最新构建代码，落实两项确认的优化并复验。旧评审和本轮评审各自保留实际输入，不以历史结论替代后续改动的验证。 [评审输入确认](../../requirements/raw/2026-11-26-review-current-code.md) · [T003 评审与实施](../../implementation/T003.md) · [里程碑](../../mvu.md#构建插件评审与优化)

## 旧脚本引用核查与清理

T004 已逐文件核对直接和动态消费者，T005 按 2026-12-07 的维护者决定整体删除 `packages/skills/script`，并记录受影响入口及回归。T022 已核对当前入口、探针和过程文档；保留历史夹具、验证骨架与仍有消费者的助手。旧分发入口对已删除文件的依赖单列为已知边界，不删除断言来取得通过结果。 [T005 清理结果](../legacy-script-review.md#t005-清理执行) · [T022 核查记录](../../implementation/T022.md) · [里程碑](../../mvu.md#旧脚本引用核查与清理)

## 环境机制

集合作者按 Vite 当次 `mode` 配置启用条件。技能包保留单一 `build`，默认 `production`，用 `--mode` 显式选择。T008 已验证模式传递、四类消费者、自定义输出目录、内存构建及当时的容器归档；其中 `profile` 三模式均启用属于历史快照。当前配置中 `coding` 与 `frontend` 三模式启用，`workflow` 与 `profile` 仅在非生产启用，`eval` 仅在开发模式启用。 [当前构建契约](../../contracts/build-and-publish.md#构建入口) · [选择与派生流程](../../diagrams.md#一次构建共享同一份技能选择) · [T008 历史复验](../../implementation/T008.md#2026-11-27-续接验收)

## 临时版本管理

每次构建取时一次，将包版本和发布时间戳写入 `core/VERSION.JSON`；归档生成后补入其 SHA-256。定版读取同次 `dist/` 的时间戳、摘要、下载根及归档长度，输出单条 `versionJson`，不重新计算归档摘要。上传将本次记录置顶并保留历史，按明确缺失状态或同次 GET 的 ETag 条件写表，读取及写入错误均终止当次发布。

T009 至 T012 已完成本地验证。T017 的三 job 平台链路实跑通过，T018、T020 完成测试桶三对象及公网安装验收；该测试运行的 job 日志与 `skills-build-dist` Artifact 尚未独立读取核验。T019 已核对生产运行的日志、Artifact 与独立回读的生产对象。安装器按选中记录的 HTTPS 地址下载，在项目写入前校验 SHA-256。 [定版验证](../../implementation/T010.md#本地只读交接复验) · [安装器实测](../../implementation/T012.md#收尾验收) · [生产验收](../../implementation/T019.md#2026-12-10-生产发布与公网安装验收通过) · [数据模型](../../data-model.md)

## R2 目录结构修改

当前 `skills-pipeline-release.yml` 编排 `build → prepare-release → upload`。三个 job 分别调用同名复合 Action。`main` 推送或复用输入 `production` 进入生产，其余分支推送默认测试；构建要求首次运行、非删除分支。既有依赖、执行条件和 Shell 错误传播控制失败中断。2026-12-08 的运行 `47971842450` 验证测试环境绑定、三对象回读及隔离 `--no-mount` 的默认和显式版本安装。测试环境按维护者决定跳过历史认证 S3 地址迁移。 [发布契约](../../contracts/build-and-publish.md#github-合并后发布配置) · [现行链路](../../diagrams.md#main-push-生产发布链路) · [测试环境验收](../../implementation/T017.md#2026-12-08-三-job-实跑与测试桶公网验收t017--t018--t020)

所有发布按 `skills-publish-${{ github.ref }}` 排队且不取消在途。发布失败不撤销已完成的合并，已写对象不回滚。PR #13 合并后的生产首跑因运行时桶名含 CRLF 在写入前失败，来源未独立确认，该次版本表回读为 HTTP 404。PR #14 合并后，`main` 推送触发的生产运行 `48303028525` 三 job 全部成功。活动 Main Ruleset 已无 `skills-production-ready` 必需检查，三个成功 job 的部署记录确认该次生产运行获准使用 `main`。三对象独立回读、公网默认与显式版本安装均通过，T019 完成。 [生产首跑结果](../../implementation/T019.md#2026-12-09-生产首跑验收未通过) · [生产验收](../../implementation/T019.md#2026-12-10-生产发布与公网安装验收通过) · [并发依据](../../implementation/T022.md#2026-12-09-以现行代码确认并发基准)

T021 已在 `packages/skills` 构建临时安装与使用指南，交付 `dist/docs/index.md`，由 `apps/docs` 从依赖包读取并在 `/skills` 渲染。公网 Spec Kit 自动挂载和 `--hidden` 仍未实测，队列及删除分支、标签边界尚无专门的 GitHub 事件验证。 [T021 验收](../../implementation/T021.md)

## 测试流水线（已撤销）

2026-12-08 按用户决定撤销测试门禁：`test` job、测试复合 Action、`test:release` 聚合脚本和三组用例文件均已删除，流水线改为「构建 → 定版 → 上传」，构建自行安装依赖。测试内容待重新设计，重新设计前不产生测试放行结果；当前发布结果不代表通过测试。历史实施见 T016、T025 与首跑 `47794564261`，只证明当时的四 job 结构。 [决定记录](../../implementation/T017.md#2026-12-08-移除测试门禁) · [里程碑](../../mvu.md)

## 里程碑流转

图中列出本期已验收的里程碑和依赖顺序。现行 `main` 推送入口的生产发布、三对象回读及公网安装已完成。 [任务清单](../../tasks.md) · [里程碑详情](../../mvu.md) · [生产验收](../../implementation/T019.md#2026-12-10-生产发布与公网安装验收通过)

```mermaid
flowchart TD
    basis["手写风格、基线和旧脚本清理已完成"]
    env["环境选择、版本构建与安装器已验收"]
    review["最新构建代码专项评审已完成"]
    isolated["构建、定版和隔离上传已验收"]
    pipeline["T017 三 job 平台实跑已通过"]
    real["T018 测试桶三对象回读已通过"]
    public["T020 公网默认与显式版本安装已通过"]
    docs["T021 文档包指南与站点渲染已完成"]
    cleanup["T022 清理核查与留证已完成"]
    settings["核对 Main Ruleset 与生产运行的 main 引用"]
    production["T019 生产发布、对象回读和公网安装已验收"]
    basis --> env --> review --> isolated --> pipeline --> real --> public
    public --> docs --> cleanup --> settings --> production
```
