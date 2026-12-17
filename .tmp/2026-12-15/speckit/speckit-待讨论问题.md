# Spec Kit 原始需求 · 待讨论问题

> 记录当前整理进度中的已完成项、暂停点与后续待细化问题，方便下次直接衔接。最近更新：2026-12-17 18:15。

## 一、当前暂停处（下次优先继续）

原始需求整体架构边界、自定义目录命名与 `Specify` 用户故事拓展已基本定稿，但原始需求中其余工作流阶段与全局协作仍有较多待澄清项。下次优先从以下两处继续：

1. 按工作流顺序逐段细化与澄清剩余阶段（见第三节：从「原始需求分析」开始，依次推进 Clarify → Plan 流程图 → Tasks 备料 → Implement 议定）。
2. 专门讨论 `bugs/` 与 `deferred/` 内部组织形式（定稿后顺手对齐 `overview.md` 顶部信息卡外链），以及第四节中的人读总览分工与 `meta.json` 诉求。

## 二、已基本定稿（2026-12-17 进度归档）

- **原始需求文档归类与流程总览**：
  - 将调研与设计文档拆分为 `constitution/`（宪章与目录结构）和 `workflow/`（流程阶段细化）两个专题子目录。
  - 新增端到端工作流程图与目录产物映射图（见 [speckit-工作流程图.md](./workflow/speckit-工作流程图.md)）。

- **交付与挂载架构边界**（见 [研发工作流-原始需求.md](./研发工作流-原始需求.md) 与 [speckit-用户故事拓展.md](./workflow/speckit-用户故事拓展.md)）：
  - **宪章与单环节解耦**：宪章只保留整个 Spec 流程的通用规则，包含对固定目录结构、各目录职责与跨阶段通用命名的硬限制；不写入单个环节的具体写作模板与操作细节。
  - **单生命周期独立 Skill**：每个生命周期事件对应独立、单一职责的流程 Skill（不跨生命周期共用），搭配 Spec Kit 官方内置 Skill 协同工作。
  - **构建与安装机制**：在 `packages/skills/src/workflow` 集合中通过「子插件 + 脚本模板」构建附属脚本并挂载到安装引擎，安装时以相同逻辑完成 **挂载/覆写 template** 与 **注册 Spec Kit 生命周期钩子**（两者合写在一个脚本还是拆成多个脚本，实施时视情况而定；未装 Spec Kit 时按参数决定是否一并安装，不安装则跳过）；**本期先以临时脚本逻辑替代验证**，Skill 包构建优化留给后续独立 Spec。
  - **Specify 运行期配合**：`before_specify`（独立写作 Skill）预加载规则与模板 → 官方 `speckit-specify` 按轻量 `spec-template.md` 与宪章目录限制一步同步生成 `spec.md`、`spec/<US标题>/overview.md`、`shared/` 并合并跑原生自检 → `after_specify`（独立建档收尾 Skill）负责 `sources/` 归档、`README.md`/`meta.json` 初始化、目录完整性核查与 ESLint 校验。
- **宪章精简**：当前无新增独立概念，移除宪章中的「概念声明」及概念 Skill 机制，仅保留流程 Skill。
- **自定义目录与文件命名**（见 [speckit-自定义目录结构.md](./constitution/speckit-自定义目录结构.md)）：
  - 根级：`sources/`（原始材料）、`shared/`（共享依赖）、`bugs/`（Bug 记录）、`deferred/`（遗留问题）。
  - 故事级：`overview.md`（入口总览）、`artifacts/`（实施产物）、`flowcharts/business.md`（业务流程图）与 `flowcharts/technical.md`（技术流程图）。

- **用户故事拓展整体结构与样式**（见 [speckit-用户故事拓展.md](./workflow/speckit-用户故事拓展.md)）：
  - 规格质量自检表 `checklists/requirements.md` 保持 Spec Kit 原生结构与自检流程不动。
  - `FR` / `SC` 沿用 Spec Kit 默认编号格式（每条故事独立从 `FR-001` / `SC-001` 顺序编号，跨故事引用时附带故事编号）。
  - 明确主文件 `spec.md` 与子文件 `overview.md` 的职责边界，移除子文件中与主文件重复的字段（特性头信息、创建时间、故事状态、整体原始资料链接、简明用户旅程、特性级范围边界）。
  - 敲定 `overview.md` 板块为「原始内容 4 块（用户场景与测试、功能与数据要求、成功标准、本故事前提假设与外部依赖）+ 拓展内容 4 块（原始需求追溯、本故事文档与产物导航、独立验收记录、关联 Bug 与遗留问题外链）」。
  - 确定主文件与子文件统一采用「一级标题 + 顶部 Markdown 信息卡（引用块列表）+ 正文」格式（不采用 YAML Frontmatter，保证全中文可读且链接可直接点击），并已补齐主/子文件模板与示例。

## 三、其余工作流阶段待细化（关联 [研发工作流-原始需求.md](./研发工作流-原始需求.md)）

1. **原始需求分析**：新指令的交互方式、原始资料保留与讨论变更追溯的落盘形式，以及进入 `speckit-specify` 时统一重命名并移入 `sources/` 的规则。
2. **Clarify 澄清**：主文件 `spec.md` 与 `spec/<User Story 标题>/overview.md` 拆分后，待澄清项放在哪里、澄清后怎么回写。
3. **Plan 扩展流程图**：`flowcharts/business.md`（业务流程图）与 `flowcharts/technical.md`（技术流程图）分别画到什么粒度、用什么格式；故事内 `plan.md` 与根级 `plan.md` 的内容分工。
4. **Tasks 扩展备料**：`spec/<User Story 标题>/tasks/` 下单任务文件的命名格式、备料提纲包含哪些要素，以及与根级 `tasks.md` 如何衔接。
5. **Implement 扩展议定**：开工前在同一任务文件中补齐议定结论和改动清单的具体格式；连续执行多任务时如何确保逐个议定；故事验收后如何回填 `overview.md` 并向根级 `bugs/`、`deferred/` 登记。
6. **`bugs/` 与 `deferred/` 内部组织形式**（专门讨论）：两个目录里按单条建文件还是用总表、每条记录需要哪些字段；定稿后同步对齐 `overview.md` 顶部信息卡的外链格式。

## 四、全局协作方式待定（关联 `Ena.xmind`）

1. **人读总览与 AI 详细记录的分工**：`README.md`、`spec.md`、`overview.md` 各自负责什么信息，如何避免同一份状态或内容多处重复维护导致不同步。
2. **`meta.json` 元数据诉求**：未来 Spec 管理器需要读取哪些信息（特性状态、各 User Story 进度、待决策项、本期待办、遗留问题、Bug 统计等）。
3. **流程挂载细节验证**：`before_specify` / `after_specify` 与原生 `checklists/requirements.md` 合并自检的实际稳定性，以及后续各阶段流程 Skill 与 Hook 的具体挂载方式留待方案阶段验证。

## 五、零碎待修

- [speckit-内置目录结构.md](./constitution/speckit-内置目录结构.md) 第 32 行示例 `20260319-143022-user-**auth**` 多了一对加粗星号，待顺手修正。
