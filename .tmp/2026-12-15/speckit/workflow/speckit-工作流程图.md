# Spec Kit 研发工作流程图（当前草案）

> 基于 [研发工作流-原始需求.md](../研发工作流-原始需求.md)、[speckit-自定义目录结构.md](../constitution/speckit-自定义目录结构.md)、[speckit-用户故事拓展.md](./speckit-用户故事拓展.md) 与 [speckit-待讨论问题.md](../speckit-待讨论问题.md) 整理，展示截至 **2026-12-17** 的整体工作流全貌及各阶段产物落点。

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
        PreSpec["before_specify 强制钩子（独立写作 Skill）\n预加载用户故事拆分规则与 overview.md 模板"]
        GenSpec["官方 speckit-specify 按轻量 spec-template.md 一步生成\nspec.md + spec/<US标题>/overview.md + shared/\n并合并执行原生 checklists/requirements.md 自检"]
        PostSpec["after_specify 强制钩子（独立建档收尾 Skill）\n重命名移入原始材料至 sources/ · 对照宪章核查目录\n初始化 README.md 与 meta.json · ESLint 校验"]
        PreSpec --> GenSpec --> PostSpec
    end

    subgraph S2["阶段 2 · Clarify 澄清需求（待细化）"]
        Clarify["按具体场景排查歧义、遗漏与矛盾\n给出选项后果，与人确认后回写规格"]
    end

    subgraph S3["阶段 3 · Plan 扩展流程图（待细化）"]
        PlanRoot["生成根级方案 plan.md（整体思路与顺序）\n按需写故事级 plan.md"]
        Flows["为各故事绘制流程图\nflowcharts/business.md（业务）+ technical.md（技术）"]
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

    Constitution -. "全程约束" .-> S0
    PrepOut --> PreSpec
    PostSpec --> Clarify
    Clarify --> PlanRoot
    Flows --> TasksRoot
    TaskPrep --> PickTask
    PostAccept --> MoreStory
    MoreStory -- "继续下一条故事" --> PickTask
    MoreStory -- "全部完成" --> Done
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
    end

    subgraph Root["specs/<feature-dir>/ 根级"]
        Entry["README.md（人类总览）\nmeta.json（管理器元数据）"]
        Sources["sources/\n原始需求 · 参考资料 · discussion.md · specify-prompt.md"]
        Shared["shared/\n跨故事共享规则与依赖"]
        Native["原生核心产物\nspec.md · plan.md · tasks.md · checklists/"]
        Issues["bugs/（缺陷记录）\ndeferred/（遗留问题）"]
    end

    subgraph Story["spec/<US标题>/ 故事子目录"]
        Overview["overview.md\n详细规格、验收场景与验收记录"]
        FlowDir["flowcharts/\nbusiness.md · technical.md"]
        StoryPlan["plan.md（按需补充）"]
        TaskDir["tasks/\n单任务文件：备料提纲 → 议定结论"]
        ArtDir["artifacts/\n实施过程中的产物"]
    end

    P0 -- "整理准备，进入 Specify 时移入" --> Sources
    P1 --> Native
    P1 --> Shared
    P1 --> Overview
    P2 -- "回写澄清结论" --> Native
    P2 -- "回写澄清结论" --> Overview
    P3 --> Native
    P3 --> FlowDir
    P3 -. "按需" .-> StoryPlan
    P4 --> Native
    P4 --> TaskDir
    P5 -- "补齐议定与改动清单" --> TaskDir
    P5 -- "沉淀过程产物" --> ArtDir
    P5 -- "回填独立验收结果" --> Overview
    P5 -- "登记缺陷与遗留" --> Issues
    P5 -. "各阶段持续同步进度" .-> Entry
```

## 三、各阶段当前进展速览

| 阶段                | 核心目标                                                | 关键产物位置                                                         | 当前细化状态                                         |
| ------------------- | ------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------- |
| **0. 原始需求分析** | 区分迭代/探索需求，保留原文与讨论变更，输出提示词       | 准备后移入 `sources/`                                                | 待细化                                               |
| **1. Specify**      | 轻量总览 + 按故事拆独立规格，明确独立验收条件           | `spec.md`、`shared/`、`spec/<US>/overview.md`                        | **已基本定稿**（仅余 `bugs/`、`deferred/` 外链对齐） |
| **2. Clarify**      | 按具体场景消歧义，影响范围或验收的问题与人确认          | 回写 `spec.md` / `overview.md`                                       | 待细化                                               |
| **3. Plan**         | 用业务 + 技术流程图讲清整体实现思路，不提前展开代码细节 | `plan.md`、`spec/<US>/flowcharts/{business,technical}.md`            | 待细化                                               |
| **4. Tasks**        | 拆任务并做轻量备料提纲，看清任务顺序与依赖              | `tasks.md`、`spec/<US>/tasks/<任务>.md`                              | 待细化                                               |
| **5. Implement**    | 每任务开工前逐个议定改动清单，实施后按故事独立验收      | `tasks/<任务>.md`、`artifacts/`、`overview.md`、`bugs/`、`deferred/` | 待细化                                               |
