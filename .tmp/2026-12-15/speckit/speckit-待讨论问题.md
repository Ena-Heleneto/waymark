# Spec Kit 原始需求 · 待讨论问题

> 记录当前整理进度中的已完成项、暂停点与后续待细化问题，方便下次直接衔接。最近更新：2026-12-18 17:52。

## 一、当前暂停处（下次优先继续）

阶段 1（`Specify`）、两类流程图规则与两层 Skill 解耦、阶段 3（`Plan`）以及三模板统一通过安装脚本覆写 `.specify/templates/overrides/` 的机制均已基本定稿。当前讨论停在 **阶段 4（`Tasks` 扩展备料）与 `shared/` 目录边界瘦身** 中途，下次优先从以下三处继续：

1. **先收口 `shared/` 边界与 `Tasks` 扩展备料**：
   - 敲定 `shared/` 的纯粹边界（区分 `sources/` 外部原始/固定素材、`shared/` 跨故事共用规则文档、敏感凭据不进 Spec、跨故事任务不塞入 `shared/`）。
   - 敲定原生 `tasks.md` 非故事阶段（Setup / Foundational / Polish）的备料文件落点（按需根级 `tasks/` 还是极简任务留在 `tasks.md`），对照已有样板（[tasks-示例-订单批量操作与导出](./assets/tasks-示例-订单批量操作与导出/)）定稿 `tasks.md` 与单任务备料模板。
2. **顺推剩余工作流阶段**：继续细化阶段 5（`Implement` 议定与验收）、阶段 0（原始需求分析）与阶段 2（`Clarify` 澄清）。
3. **收尾配套细节与全局协作**：细化 `bugs/` 内部命名、字段与 Bug 表解析细节，讨论 `deferred/` 内部组织形式（定稿后顺手对齐 `overview.md` 顶部信息卡外链），以及第四节中的人读总览分工与 `meta.json` 诉求。

## 二、已基本定稿（截至 2026-12-18 进度归档）

- **原始需求文档归类与流程总览**：
  - 将调研与设计文档拆分为 `constitution/`（宪章与目录结构）和 `workflow/`（流程阶段细化）两个专题子目录。
  - 新增端到端工作流程图与目录产物映射图（见 [speckit-工作流程图.md](./workflow/speckit-工作流程图.md)）。

- **交付与挂载架构边界**（见 [研发工作流-原始需求.md](./研发工作流-原始需求.md) 与 [speckit-用户故事拓展.md](./workflow/speckit-用户故事拓展.md)）：
  - **宪章与单环节解耦**：宪章只保留整个 Spec 流程的通用规则，包含对固定目录结构、各目录职责与跨阶段通用命名的硬限制；不写入单个环节的具体写作模板与操作细节。
  - **单生命周期独立 Skill**：每个生命周期事件对应独立、单一职责的流程 Skill（不跨生命周期共用），搭配 Spec Kit 官方内置 Skill 协同工作。
  - **构建与安装机制**：在 `packages/skills/src/workflow` 集合中通过「子插件 + 脚本模板」构建附属脚本并挂载到安装引擎，安装时以相同逻辑完成 **挂载/覆写 template** 与 **注册 Spec Kit 生命周期钩子**（两者合写在一个脚本还是拆成多个脚本，实施时视情况而定；未装 Spec Kit 时按参数决定是否一并安装，不安装则跳过）；**本期先以临时脚本逻辑替代验证**，Skill 包构建优化留给后续独立 Spec。
  - **Specify 运行期配合**：`before_specify`（独立写作 Skill）预加载规则、模板与初版业务流程图规范 → 官方 `speckit-specify` 按轻量 `spec-template.md` 与宪章目录限制一步同步生成 `spec.md`、`spec/<US标题>/overview.md`、`spec/<US标题>/flowcharts/business.md`（初版）、`shared/` 并合并跑原生自检 → `after_specify`（独立建档收尾 Skill）负责 `sources/` 归档、`README.md`/`meta.json` 初始化、目录完整性核查与 ESLint 校验。
- **流程图生成时机与两层 Skill 解耦设计（2026-12-18 定稿）**：
  - **两层解耦**：通用绘制规范（业务流程图与技术流程图两个通用 Skill）放入独立于 `workflow/` 的 Skill 集合中，零 Spec Kit 耦合，可供外部项目直接安装复用；Spec Kit 各生命周期 Hook Skill（`Specify` / `Clarify` / `Plan` / `Implement`）各自声明本阶段专属的流程图操作规则（新建/核对/更新、输入依据、链接与待定标记、确认与校验），不重复抄写通用画图细则。
  - **生成时机与一对一归属**：每条 User Story 固定只产出 1 张 `flowcharts/business.md`（Specify 初版，Clarify/Plan 按需更新校准）与 1 张 `flowcharts/technical.md`（Plan 初版，Implement 议定核对/变更同步），不建跨故事总图、不拆子流程图（更细细节交由 `tasks/`）。
  - 完整规则与 5 套样板见 [speckit-流程图规则.md](./workflow/speckit-流程图规则.md)。
- **Plan 阶段主/子 `plan.md` 分工与模板（2026-12-18 定稿）**：
  - 根级 `plan.md`（与 `spec.md`、`tasks.md` 一致，由安装脚本统一挂载到 `.specify/templates/overrides/` 覆写）只承接全局技术总纲（顶部信息卡、摘要、技术上下文、宪章检查）和文档块形式的「User Story 方案导航与实施顺序」（`###` 标题 + 引用块卡片含方案描述、实施依赖、故事目录 `./spec/<US标题>/` 链接 + `---` 分隔）；各 `##` 大板块之间以 `---` 明显分隔。
  - 「涉及源码目录」下沉至每条故事的 `spec/<US标题>/plan.md`（每条故事各 1 份轻量文件，必填涉及源码目录，按需补充关键技术取舍与风险兜底策略）。
  - 完整模板、运行期 `before_plan` / `after_plan` 配合与样板见 [speckit-计划拓展.md](./workflow/speckit-计划拓展.md) 与 [plan-示例-订单批量操作与导出](./assets/plan-示例-订单批量操作与导出/)。
- **Bug 收录指令与 `sources/`、`bugs/` 组织形态（2026-12-18 定调）**：
  - `sources/` 采用「固定指令落点 + 开放按类型建子目录」原则：固定 `sources/requirements/`（原始需求、讨论记录、`specify-prompt.md`）与 `sources/bugs/`（测试原始 Bug 表），其余原始材料按实际类型自由新建英文小写子目录，不写死枚举。
  - 新增按需触发的自定义指令「Bug 收录」，**只负责收录和落盘 Bug，不涉及排查和修复**，兼容单条排查收录与测试 Bug Excel 批量解析收录两种场景。
  - `bugs/` 下维护一份总列表文件，其余每个子目录对应一条独立 Bug（存放描述与关联资源）；批量解析完成后将原始 Excel 重命名归档到 `sources/bugs/`，并在对应 Bug 条目中标注关联，便于后续逐条审定与定性（含非 Bug / 非本端等情况）。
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
3. **Tasks 扩展备料（讨论中）**：已确认与 `Specify` / `Plan` 保持一致，通过安装脚本覆写 `.specify/templates/overrides/tasks-template.md` 保留原生 `- [ ] T001` 勾选格式并挂接单任务备料文件，已沉淀初版样板 [tasks-示例-订单批量操作与导出](./assets/tasks-示例-订单批量操作与导出/)；待最终拍板 `shared/` 目录边界、原生 Setup / Foundational / Polish 阶段备料文件落点，以及单任务备料文件最终模板。
4. **Implement 扩展议定**：开工前在同一任务文件中补齐议定结论和改动清单的具体格式；连续执行多任务时如何确保逐个议定；故事验收后如何回填 `overview.md` 并向根级 `bugs/`、`deferred/` 登记。
5. **Bug 收录细节与 `deferred/` 内部组织形式**：
   - `bugs/` 整体形态与收录指令边界已定调，待细化：列表文件与单条文档命名、Bug 目录命名规范、条目字段与审定状态集合、Excel 文本/内嵌图片提取及多轮导入去重规则。
   - `deferred/` 内部按单条建文件还是用总表、每条记录需要哪些字段。
   - 两者细化定稿后，同步对齐 `overview.md` 顶部信息卡的外链格式。

## 四、全局协作方式待定（关联 `Ena.xmind`）

1. **人读总览与 AI 详细记录的分工**：`README.md`、`spec.md`、`overview.md` 各自负责什么信息，如何避免同一份状态或内容多处重复维护导致不同步。
2. **`meta.json` 元数据诉求**：未来 Spec 管理器需要读取哪些信息（特性状态、各 User Story 进度、待决策项、本期待办、遗留问题、Bug 统计等）。
3. **流程挂载细节验证**：`before_specify` / `after_specify` 与原生 `checklists/requirements.md` 合并自检的实际稳定性，以及后续各阶段流程 Skill 与 Hook 的具体挂载方式留待方案阶段验证。

## 五、零碎待修

- [speckit-内置目录结构.md](./constitution/speckit-内置目录结构.md) 第 32 行示例 `20260319-143022-user-**auth**` 多了一对加粗星号，待顺手修正。
