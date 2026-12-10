# 构建与发布契约

## 构建入口

集合选择直接使用 Vite 当次 `mode`。技能包仅保留 `build`：不传 `--mode` 时使用默认 `production`，也可传入 `--mode development`、`--mode release` 或 `--mode production`。默认与显式 `production` 选择一致。扫描函数接收插件从 Vite 构建环境取得的 mode，`vite.config.ts` 不代传，不在 Node 扫描模块读取 `import.meta.env.MODE`，也不增加自定义环境变量。集合配置支持静态布尔值与按 mode 计算的 `enabled`，集合选择规则只在各集合的 `collection.config.ts` 中设置，不在流水线或构建脚本中固定集合名单。当前集合配置如下（T008 历史验收快照见 [验收结果](../implementation/T008.md#实际结果)）：

| 集合     | development    | release | production（含默认 build） |
| -------- | -------------- | ------- | -------------------------- |
| coding   | 启用           | 启用    | 启用                       |
| frontend | 启用           | 启用    | 启用                       |
| workflow | 启用           | 启用    | 排除                       |
| eval     | 沿当前本地开关 | 排除    | 排除                       |
| profile  | 启用           | 启用    | 排除                       |

扫描优先使用集合配置的有效 `enabled`（布尔值或按当前 mode 求值）。当前 `defineCollectionHandle` 默认填入 `enabled: true`；只有扫描实际收到的配置没有 `enabled` 时，才走旧规则：`development` 纳入集合，`release` 和 `production` 仅纳入 `publish: true` 的集合。随后才选择技能级 `enabled`。集合插件发现额外尊重已有 plugin 开关，可以运行没有启用技能但声明了适用插件的启用集合。继续保留已有的缺配置、导入错误、链接和安装名冲突处理，并确认消费者间原有差异的实际影响。

同次快照为技能复制、引擎插件发现、隐匿列表和 Spec Kit 挂载提供依据。真实写出使用当次解析的输出目录，安装映射与技能复制共用包内相对路径。T008 已用含空格的相对和绝对 `outDir` 验证映射与正文在同一输出目录。内存构建返回生成的挂载材料，保持磁盘输出不被改写。测试发布和正式生产的构建制品应包含同次 `core/VERSION.JSON`、`core/install.sh`、`core/download-base.txt`、适用的引擎和技能、安装映射、说明、许可和实际必要的通知文件。归档成员来自 `core/payload/`。默认 `build` 与正式生产构建均按上表所示的集合配置选择集合，不在流水线或构建脚本中额外硬编码集合规则。 [T008 分项验证](../implementation/T008.md#分项修复与剩余验收)

## 入口、配置与制品交接

- 单一 `skills-pipeline-release.yml` 编排 `build → prepare-release → upload`。三个 job 分别调用同名复合 Action，工作流保留依赖、执行条件与参数交接。2026-12-08 撤销的自动测试门禁不在本次恢复。
- `push` 不筛选分支：`main` 推送进入生产，其余分支进入测试；标签和分支删除不发布。不监听 `pull_request` 或自动合并事件，PR 合并到 `main` 后由该次 push 发布生产。 [现行入口](../../../../.github/workflows/skills-pipeline-release.yml)
- 顶层 `PUBLISH_TARGET` 将 `main` 的 push 或复用输入 `target: production` 解析为生产，其余为测试；复用输入缺省为 `test`。`build.if` 仅要求首次运行、分支引用且不是删除事件，不读取 PR 自动合并状态。
- 构建与上传保留 `github.run_attempt == 1`。直接重跑旧运行会跳过相关业务 job，不会完成发布；另行发布需要新的运行。
- 发布工作流通过 `$/` 引用同一工作流提交下 `.github/actions/skill/` 的复合 Action。每项业务操作使用独立具名步骤。工作流不新增权限，R2 凭据只传给上传 Action。 [同仓库 Action 引用](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#example-using-an-action-in-the-same-repository-as-the-workflow-at-the-running-commit-recommended)
- 构建、定版与上传按目标绑定 GitHub Environment：测试使用 `release` 环境与模式，生产使用 `production` 环境与模式。Vite 按模式加载必填 HTTPS 下载根 `VITE_SKILLS_DOWNLOAD_BASE_URL`，将同一个值交付到 `core/install.sh` 和 `core/download-base.txt`。生产桶变量为 `SKILL_DEPLOY_PROD_R2_BUCKET_NAME`，测试桶变量为 `SKILL_DEPLOY_RELEASE_R2_BUCKET_NAME`；先选定变量名再读取桶值，所选值为空或未配置时中断，不回退其他目标。账号 `SKILL_DEPLOY_R2_ACCOUNT_ID` 及访问凭据沿用共用配置。 [构建 Action](../../../../.github/actions/skill/build/action.yml) · [上传 Action](../../../../.github/actions/skill/upload/action.yml)
- 构建自行以 `pnpm install --no-frozen-lockfile` 安装依赖，不接收已撤销测试作业的锁文件或结果。按 `github.sha` 检出并生成目标模式 `dist/`，输出实际检出的 `sourceRevision`，定版开始前将该输出与 `github.sha` 比对。集合交付范围由各集合 `collection.config.ts` 决定，排除个人材料、凭据与环境文件。
- Vite 直接交付 `dist/core/` 与 `dist/docs/`。`vite-plugin-pack-sha` 将 `core/payload/` 中的内容打包为 `core/payload.gz`，把归档 SHA-256 写入同次 `core/VERSION.JSON`；构建以 `skills-build-dist` Artifact 交给定版和上传。定版沿用构建时间戳与摘要，结合 `core/download-base.txt` 和归档字节长度输出单条 `versionJson`，不重新计算归档摘要。 [定版 Action](../../../../.github/actions/skill/prepare-release/action.yml) · [数据模型](../data-model.md)
- 上传下载同次 `skills-build-dist`、接收非空 `versionJson`。S3 明确缺表时创建空表，已有表则读取原文件及同次 GET 的 ETag；将本次记录置顶并保留历史原值与顺序，最后依次写归档、入口和版本表。归档实算摘要、入口字节和版本表首条仍由独立验收核对。
- `publish-result` Action 及其 job 已按用户后续决定移除，入口只保留构建、定版和上传三个业务 job，不再产生 `skills-production-ready` 汇总检查。失败是否停止后续发布由既有 `needs`、执行条件和 Shell 错误传播控制；不把跳过的步骤或未执行的测试记为通过。
- 构建 SHA 不符或 `versionJson` 为空仍通过 job 条件跳过后续步骤，不主动报错；移除汇总后不再额外把这些跳过转为失败。实际步骤非零退出则失败并中断后续依赖或剩余写入。
- 所有发布按 `skills-publish-${{ github.ref }}` 分组，配置 `queue: max` 且不取消在途。同一 ref 的完整运行共用队列，不同 ref 即使写入同一目标也不承诺串行。队列容量与顺序按平台约束留证。 [GitHub 并发队列](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
- `docs/index.md` 由源码模板生成安装与使用指南，安装命令使用同次下载根。`apps/docs` 从依赖包内容源读取并在 `/skills` 渲染，正文只在来源包维护。 [T021](../implementation/T021.md)

### GitHub 合并后发布配置

生产 Environment 须允许 `main` 推送使用的分支引用，并核对实际选中的生产配置。Main Ruleset 不应将已移除的 `skills-production-ready` 设为合并前必需检查。2026-12-10 已只读确认 Main Ruleset 无旧必需检查，main 生产运行成功且三条 deployment 均绑定 production/main/同次提交；环境策略管理接口未取得配置详情，本次只证明该次 main 运行获准。仓库是否允许自动合并及其他分支保护要求属于独立配置，本流程不依赖自动合并。本次验收未修改远端配置。 [生产验收证据](../implementation/T019.md#2026-12-10-生产发布与公网安装验收通过)

维护者按仓库规则合并 PR 后，`main` push 启动生产发布；直接推送 `main` 也按同一入口选择生产，但能否推送仍由远端规则决定。`skills-production-ready` 汇总检查已移除，不再存在生产成功后才允许合并的工作流门禁。发布失败终止剩余步骤，不撤销已经完成的合并，也不自动回滚已写入 R2 的对象。

全链路按 ref 分组采用 [T022](../implementation/T022.md#2026-12-09-以现行代码确认并发基准) 的已确认基准。此前自动合并方案及生产首跑 `48261627965` 的失败记录保留原文，入口决定见 [恢复 push 记录](../implementation/T019.md#2026-12-09-恢复-main-push-生产发布)。T019 已由新运行 `48303028525` 及同次生产三对象回读验收通过，专门平台边界事件仍待实测。

## R2 写入与核验顺序

| 次序                   | 对象或输入                                | 所需结果                                                                          |
| ---------------------- | ----------------------------------------- | --------------------------------------------------------------------------------- |
| 接收制品和版本记录     | 当次 `skills-build-dist` 与 `versionJson` | Artifact 提供归档和入口原文件，定版输出提供本次版本记录。                         |
| 判断线上版本表是否存在 | 目标桶根 release.json                     | 按前缀列举并精确匹配根键，输出 `source_missing`。权限、桶不存在或连接错误均终止。 |
| 创建空版本表           | 明确缺表                                  | 写入本地 `[]` 并输出 `path`。                                                     |
| 下载线上版本表         | 确认已有表                                | 下载旧表原文件，输出 `path` 和同次 GET 的 `source_etag`。下载失败终止。           |
| 生成待发布版本表       | 分支交接的本地版本表和本次版本记录        | 将本次条目置顶并保留历史原值及顺序，输出本地 `release.json` 的 `path`。           |
| 组装待上传文件         | 同次构建归档和入口、待发布版本表          | 按目标 R2 键在本地复制三份文件，输出目录 `path` 和固定归档键 `archive_key`。      |
| 创建归档               | release/<时间戳>/skills.tar.gz            | 用 If-None-Match: * 创建。冲突失败并保留现有对象。                                |
| 写入入口               | 根 install.sh                             | 写入同次构建的 core/install.sh 原字节。公网下载安装在真实下载根补齐后独立验收。   |
| 登记版本               | 根 release.json                           | 首发用 If-None-Match: * 创建，后续用基准 ETag 的 If-Match 更新。                  |

上传 Action 的最后一个业务 step「上传到 R2」依次写入固定归档、根入口和版本表；工作流以三个业务 job 的实际结果记录发布状态。测试桶验收时单独读取三份对象，核对归档摘要和长度、入口原字节及版本表首条。

发生错误即终止本次部署。网络中断导致请求提交状态未明时，可进行独立只读核对并记录实际信号。无论诊断结果如何，本次运行保留失败状态。先前部署的归档和旧 SHA 路径交由维护者处理。 [R2 条件写入](https://developers.cloudflare.com/r2/api/s3/conditional-operations/) · [R2 一致性](https://developers.cloudflare.com/r2/reference/consistency/) · [完整验证步骤](../quickstart.md)

## 下载根与切换

测试和生产发布分别在相应 Vite 模式配置实际 HTTPS 下载根。定版使用同次构建交付的下载根生成归档 URL。R2 S3 地址用于上传和按对象键认证回读。持久数据和运行证据中禁止存预签名 URL 或凭据。

2026-12-08 维护者已确认跳过测试环境历史认证 S3 地址迁移，T020 已完成公网默认及显式版本安装。以下保留将来另行授权迁移时的操作约定，不作为本轮待执行任务。

测试桶切换公网下载时，核对根 install.sh 绑定的实际 HTTPS 下载根及现有索引是否含认证 S3 地址。有此类条目时，备份当前版本表，按实际归档键核对每条归档的摘要和字节长度，经维护者单独授权后迁移该条的 URL 到对应固定归档的公网地址。迁移后回读比对，保持版本、条目顺序、归档键、长度和 SHA-256。常规发布仍按原契约新增并保留历史条目。分别检查根入口与版本表缓存及固定归档，在隔离项目验收默认版本。存在迁移时，在另一个隔离项目显式安装至少一个已迁移的历史版本。 [R2 公网访问](https://developers.cloudflare.com/r2/buckets/public-buckets/) · [R2 缓存行为](https://developers.cloudflare.com/r2/reference/consistency/#caching)
