# 流程图：主线技能构建与发布

## 一次构建共享同一份技能选择

构建选择是本轮允许交付的集合和技能名单。副作用由各自插件负责。

**代码位置** [Vite 配置](../../../packages/skills/vite.config.ts) · [扫描](../../../packages/skills/build/utils/scan-skills.ts) · [技能插件](../../../packages/skills/build/core/vite-plugin-skill/index.ts) · [引擎插件](../../../packages/skills/build/core/vite-plugin-engine/index.ts) · [隐匿插件](../../../packages/skills/build/core/vite-plugin-engine/sub-plugins/vite-plugin-hidden-install/index.ts) · [挂载插件](../../../packages/skills/src/workflow/plugin/vite-plugin-speckit-mount/index.ts)

```mermaid
flowchart TD
    entry["Vite 提供当次 mode；默认 production"]
    environment["Node 扫描函数接收 mode"]
    collection["先判断集合是否启用"]
    selection["筛选已启用技能并形成构建选择"]
    skills["复制技能与生成发布清单"]
    plugins["发现启用集合的插件"]
    hidden["派生隐匿候选"]
    mount["派生 Spec Kit 挂载材料"]
    entry --> environment --> collection --> selection
    selection --> skills
    selection --> plugins
    selection --> hidden
    selection --> mount
```

## main push 生产发布链路

PR 按仓库规则合并到 `main` 后，该次 push 启动生产发布；其他分支 push 继续测试发布。复用调用可显式选择 `target: production`，缺省为测试。发布入口不再监听 PR 或自动合并事件，结果汇总 Action/job 已移除。

**代码位置** [共用入口](../../../.github/workflows/skills-pipeline-release.yml) · [构建](../../../.github/actions/skill/build/action.yml) · [定版](../../../.github/actions/skill/prepare-release/action.yml) · [上传](../../../.github/actions/skill/upload/action.yml)

```mermaid
flowchart TD
    merge["PR 按仓库规则合并到 main"]
    event["push：main 生产，其他分支测试；或复用调用选择目标"]
    queue["按 github.ref 排队，queue: max，不取消在途"]
    condition{"build.if：首次运行、未删除、分支引用"}
    build["build：按 github.sha 和目标模式生成 dist"]
    version["prepare-release：比对构建 SHA，读取同次版本材料"]
    upload["upload：依次写归档、入口、版本表"]
    done["本次发布完成"]
    skipped["跳过业务 job，不发布"]
    fail["失败终止；不撤销合并，不自动回滚已写对象"]
    merge --> event --> queue --> condition
    condition -->|满足| build --> version --> upload --> done
    condition -->|不满足| skipped
    build -. 失败 .-> fail
    version -. 失败 .-> fail
    upload -. 失败 .-> fail
```

生产构建不依赖 PR 草稿、来源仓库或自动合并状态；旧运行重试仍不能完成发布。所有发布按 ref 分组，同一 ref 排队，不同 ref 即使发布到同一目标也不保证串行。三个业务 job 沿既有依赖、执行条件和 Shell 错误传播中断失败；已完成的合并和已写 R2 对象不自动回滚。

2026-12-10 验收确认活动 `Main` Ruleset 已无 `skills-production-ready` 必需检查，PR #14 合并后的运行 `48303028525` 在 `production` 环境绑定 `main` 引用，三个业务 job 均成功。生产三对象回读及公网默认与显式版本安装已通过。 [发布契约](contracts/build-and-publish.md#github-合并后发布配置) · [生产验收](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过)

## 安装器核对同一个选中版本

选择一条记录后，版本标识和下载地址固定到该次安装。完整性校验先于项目写入。

**代码位置** [根入口生成](../../../packages/skills/build/core/vite-plugin-curl/index.ts) · [安装器源](../../../packages/skills/build/core/vite-plugin-curl/install.source.sh) · [同包引擎](../../../packages/skills/build/core/vite-plugin-engine/install.source.sh)

```mermaid
flowchart TD
    index["从对应环境读版本表"]
    choose{"指定了具体版本"}
    first["固定首条记录"]
    exact["精确匹配唯一记录"]
    archive["按记录的 HTTPS 地址下载到临时目录"]
    verify["校验所选记录的 SHA-256"]
    record["核对所选记录的必需字段"]
    project["写入项目并按参数调用引擎"]
    fail["报告原因，项目内容保持原样"]
    index --> choose
    choose -->|未指定或 latest| first
    choose -->|是| exact
    first --> record
    exact --> record
    record --> archive --> verify --> project
    index -. 无有效表 .-> fail
    exact -. 匹配失败 .-> fail
    archive -. 下载失败 .-> fail
    verify -. 值不匹配 .-> fail
    record -. 字段无效 .-> fail
```
