# Spec Kit 研发工作流程图（当前草案）

> 基于 [研发工作流-原始需求.md](../研发工作流-原始需求.md)、[speckit-自定义目录结构.md](../constitution/speckit-自定义目录结构.md)、[speckit-用户故事拓展.md](./speckit-用户故事拓展.md) 与 [speckit-待讨论问题.md](../speckit-待讨论问题.md) 整理，展示截至 **2026-12-18** 的整体工作流全貌及各阶段产物落点。

## 一、端到端主工作流程图

```mermaid
flowchart TD
    Constitution["全局宪章基线（贯穿所有阶段）\nESLint 检查格式化 · 子代理并行协作 · 自定义目录约定"]

    subgraph S0["阶段 0 · 原始需求分析（新指令 · 待细化）"]
        Start(["收到需求或痛点"]) --> ReqType{"需求类型"}
        ReqType -- "迭代需求" --> Iter["核对现有产品行为与流程\n评估改动与影响面"]
        ReqType -- "探索需求" --> Explore["理清痛点、依据与待验证点\n提出用户故事拆分建议"]
        Iter --> Discuss["人机讨论范围与取舍"]
        Explore --> Discuss
        Discuss --> PrepOut["保留原始材料 + 讨论变更记录\n生成 speckit-specify 提示词"]
    end

    subgraph S1["阶段 1 · Specify 用户故事拓展（已基本定稿）"]
        PreSpec["before_specify 强制钩子（独立写作 Skill）\n预加载用户故事拆分规则、overview.md 模板与业务流程图规范"]
        GenSpec["官方 speckit-specify 按轻量 spec-template.md 一步生成\nspec.md + spec/<US标题>/overview.md + flowcharts/business.md（初版）+ shared/\n并合并执行原生 checklists/requirements.md 自检"]
        PostSpec["after_specify 强制钩子（独立建档收尾 Skill）\n重命名移入原始材料至 sources/ · 对照宪章核查目录\n初始化 README.md 与 meta.json · ESLint 校验"]
        PreSpec --> GenSpec --> PostSpec
    end

    subgraph S2["阶段 2 · Clarify 澄清需求（待细化）"]
        Clarify["按具体场景排查歧义、遗漏与矛盾\n给出选项后果，与人确认后回写规格并按需更新业务流程图"]
    end

    subgraph S3["阶段 3 · Plan 计划与技术流程图拓展（已基本定稿）"]
        PlanRoot["before_plan 预加载规则 → 官方 speckit-plan 产出根级 plan.md\n同步生成各故事轻量 plan.md（源码目录与按需取舍）"]
        Flows["遵循通用技术流程图 Skill 生成初版 flowcharts/technical.md\n按需反向校准 business.md → after_plan 核查与 ESLint 校验"]
        PlanRoot --> Flows
    end

    subgraph S4["阶段 4 · Tasks 扩展备料（待细化）"]
        TasksRoot["生成根级任务清单 tasks.md（依赖与顺序）"]
        TaskPrep["为每个任务建独立备料文件 tasks/<任务>.md\n写明实现提纲、前置依赖与验证方式"]
        TasksRoot --> TaskPrep
    end

    subgraph S5["阶段 5 · Implement 扩展议定与验收（待细化）"]
        PickTask["按序取出当前 User Story 的单个任务"]
        Negotiate["开工前复核与议定\n对照需求/流程图/代码，补齐步骤与文件改动清单"]
        Confirm{"人确认议定范围？"}
        DoCode["按议定范围编码实施\n过程产物沉淀至 artifacts/"]
        Blocked{"实施中发现原方案不通？"}
        MoreTask{"本故事还有未完成任务？"}
        StoryAccept["按 overview.md 场景逐项独立验收\n回填验收记录"]
        PostAccept["缺陷登记至 bugs/ · 暂缓项登记至 deferred/\n同步更新 README.md 与 meta.json"]

        PickTask --> Negotiate --> Confirm
        Confirm -- "需要调整" --> Negotiate
        Confirm -- "确认开工" --> DoCode --> Blocked
        Blocked -- "是：说明原因与影响" --> Negotiate
        Blocked -- "否：完成当前任务" --> MoreTask
        MoreTask -- "是：逐个单独议定" --> PickTask
        MoreTask -- "否" --> StoryAccept --> PostAccept
    end

    MoreStory{"还有其他 User Story？"}
    Done(["特性交付完成"])

    subgraph SB["按需自定义指令 · Bug 收录（只收录落盘，不涉及排查与修复 · 待细化）"]
        BugIn(["排查发现单条 / 收到测试 Bug Excel"]) --> BugMode{"录入方式"}
        BugMode -- "单条 Bug" --> SingleBug["新建单条 Bug 子目录与资源\n更新 bugs/ 列表文件"]
        BugMode -- "测试 Bug 表" --> BatchBug["解析表格批量落盘多条 Bug 子目录与资源\n更新 bugs/ 列表文件（待后续逐条审定）"]
        BatchBug --> ArchiveExcel["重命名原 Excel 收录至 sources/bugs/\n并在对应 Bug 条目中标注关联"]
    end

    Constitution -. "全程约束" .-> S0
    PrepOut --> PreSpec
    PostSpec --> Clarify
    Clarify --> PlanRoot
    Flows --> TasksRoot
    TaskPrep --> PickTask
    PostAccept --> MoreStory
    MoreStory -- "继续下一条故事" --> PickTask
    MoreStory -- "全部完成" --> Done
    S5 -. "排查 / 验收 / 提测时按需触发" .-> SB
```

## 二、各阶段与 Spec 目录产物映射

```mermaid
flowchart LR
    subgraph Stages["研发阶段"]
        P0["0. 原始需求分析"]
        P1["1. Specify"]
        P2["2. Clarify"]
        P3["3. Plan"]
        P4["4. Tasks"]
        P5["5. Implement & 验收"]
        PB["按需 · Bug 收录"]
    end

    subgraph Root["specs/<feature-dir>/ 根级"]
        Entry["README.md（人类总览）\nmeta.json（管理器元数据）"]
        Sources["sources/（按材料类型分目录）\nrequirements/ · bugs/ · <其他分类>/"]
        Shared["shared/\n跨故事共享规则与依赖"]
        Native["原生核心产物\nspec.md · plan.md · tasks.md · checklists/"]
        Issues["bugs/（列表文件 + 单条 Bug 子目录）\ndeferred/（遗留问题）"]
    end

    subgraph Story["spec/<US标题>/ 故事子目录"]
        Overview["overview.md\n详细规格、验收场景与验收记录"]
        BizFlow["flowcharts/business.md\n业务流程图（Specify 出初版）"]
        TechFlow["flowcharts/technical.md\n技术流程图（Plan 出初版）"]
        StoryPlan["plan.md\n本故事源码目录与按需取舍"]
        TaskDir["tasks/\n单任务文件：备料提纲 → 议定结论"]
        ArtDir["artifacts/\n实施过程中的产物"]
    end

    P0 -- "整理准备，进入 Specify 时移入" --> Sources
    P1 --> Native
    P1 --> Shared
    P1 --> Overview
    P1 -- "生成初版" --> BizFlow
    P2 -- "回写澄清结论" --> Native
    P2 -- "回写澄清结论" --> Overview
    P2 -. "按需更新" .-> BizFlow
    P3 --> Native
    P3 -- "生成初版" --> TechFlow
    P3 -. "按需校准" .-> BizFlow
    P3 --> StoryPlan
    P4 --> Native
    P4 --> TaskDir
    P5 -- "补齐议定与改动清单" --> TaskDir
    P5 -. "方案变更时同步更新" .-> TechFlow
    P5 -- "沉淀过程产物" --> ArtDir
    P5 -- "回填独立验收结果" --> Overview
    P5 -- "登记缺陷与遗留" --> Issues
    P5 -. "各阶段持续同步进度" .-> Entry
    PB -- "落盘列表文件与单条 Bug 子目录" --> Issues
    PB -. "重命名归档原 Bug Excel" .-> Sources
```

## 三、各阶段当前进展速览

| 阶段                | 核心目标                                                    | 关键产物位置                                                                | 当前细化状态                                                                                                          |
| ------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **0. 原始需求分析** | 区分迭代/探索需求，保留原文与讨论变更，输出提示词           | 准备后移入 `sources/`                                                       | 待细化                                                                                                                |
| **1. Specify**      | 轻量总览 + 按故事拆独立规格与初版业务流程图，明确验收条件   | `spec.md`、`shared/`、`spec/<US>/overview.md`、`flowcharts/business.md`     | **已基本定稿**（业务图规则已定；待 `bugs/`、`deferred/` 外链对齐）                                                    |
| **2. Clarify**      | 按具体场景消歧义，影响范围或验收的问题与人确认              | 回写 `spec.md` / `overview.md`（按需更新 `flowcharts/business.md`）         | 待细化                                                                                                                |
| **3. Plan**         | 根级总纲 + 故事轻量方案与初版技术流程图，不提前展开代码细节 | `plan.md`、`spec/<US>/plan.md`、`flowcharts/technical.md`（按需校准业务图） | **已基本定稿**（见 [speckit-计划拓展.md](./speckit-计划拓展.md) 与 [speckit-流程图规则.md](./speckit-流程图规则.md)） |
| **4. Tasks**        | 拆任务并做轻量备料提纲，看清任务顺序与依赖                  | `tasks.md`、`spec/<US>/tasks/<任务>.md`                                     | 待细化                                                                                                                |
| **5. Implement**    | 每任务开工前逐个议定改动清单，实施后按故事独立验收          | `tasks/<任务>.md`、`artifacts/`、`overview.md`、`bugs/`、`deferred/`        | 待细化                                                                                                                |
| **按需 · Bug 收录** | 统一收录单条 Bug 或解析测试 Bug 表落盘（不涉及排查修复）    | `bugs/`（列表文件 + 单条 Bug 子目录）、`sources/bugs/<Bug 表>.xlsx`         | 整体形态已定调（待细化命名、字段与解析规则）                                                                          |
