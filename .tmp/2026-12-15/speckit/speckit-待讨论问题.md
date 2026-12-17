# Spec Kit 原始需求 · 待讨论问题

> 记录当前整理进度中的已完成项、暂停点与后续待细化问题，方便下次直接衔接。最近更新：2026-12-17。

## 一、当前暂停处（下次优先继续）

1. **自定义目录与文件命名终审**（正在考虑，关联 [speckit-自定义目录结构.md](./speckit-自定义目录结构.md)）
   - 确认 7 个暂定命名是否定稿：根级 `materials/`、`shared/`、`bugs/`、`deferred/`，故事级 `overview.md`、`materials/`、`flowcharts/business.md` 与 `flowcharts/technical.md`。
   - 待权衡点（供参考）：根级与故事级 `materials/` 是否重名、还是拆成如 `inputs/` 或 `sources/` + `assets/`；`deferred/` 备选 `backlog/`、`followup/`、`todos/`；`overview.md` 备选 `README.md`、`index.md`、`spec.md`；`flowcharts/` 备选 `flows/`。
2. **`overview.md` 仅余小收尾**（关联 [speckit-用户故事拓展.md](./speckit-用户故事拓展.md)）
   - 确认 `FR` / `SC` 在多故事拆分后的编号规则（独立 `FR-001` 还是带故事前缀 `US01-FR-001`）。
   - `bugs/` 与 `deferred/` 的最终外链写法待两目录内部组织形式确定后对齐。

## 二、已基本定稿（2026-12-17 进度归档）

- **用户故事拓展整体结构与样式**（见 [speckit-用户故事拓展.md](./speckit-用户故事拓展.md)）：
  - 规格质量自检表 `checklists/requirements.md` 保持 Spec Kit 原生结构与自检流程不动。
  - 明确主文件 `spec.md` 与子文件 `overview.md` 的职责边界，移除子文件中与主文件重复的字段（特性头信息、创建时间、故事状态、整体原始资料链接、简明用户旅程、特性级范围边界）。
  - 敲定 `overview.md` 板块为「原始内容 4 块（用户场景与测试、功能与数据要求、成功标准、本故事前提假设与外部依赖）+ 拓展内容 4 块（原始需求追溯、本故事文档与产物导航、独立验收记录、关联 Bug 与遗留问题外链）」。
  - 确定主文件与子文件统一采用「一级标题 + 顶部 Markdown 信息卡（引用块列表）+ 正文」格式（不采用 YAML Frontmatter，保证全中文可读且链接可直接点击），并已补齐主/子文件模板与示例。

## 三、其余工作流阶段待细化（关联 [研发工作流-原始需求.md](./研发工作流-原始需求.md)）

1. **原始需求分析**：新指令的交互方式、原始资料保留与讨论变更追溯的落盘形式，以及进入 `speckit-specify` 时统一重命名并移入 `materials/` 的规则。
2. **Clarify 澄清**：主文件 `spec.md` 与 `spec/<User Story 标题>/overview.md` 拆分后，待澄清项放在哪里、澄清后怎么回写。
3. **Plan 扩展流程图**：`flowcharts/business.md`（业务流程图）与 `flowcharts/technical.md`（技术流程图）分别画到什么粒度、用什么格式；故事内 `plan.md` 与根级 `plan.md` 的内容分工。
4. **Tasks 扩展备料**：`spec/<User Story 标题>/tasks/` 下单任务文件的命名格式、备料提纲包含哪些要素，以及与根级 `tasks.md` 如何衔接。
5. **Implement 扩展议定**：开工前在同一任务文件中补齐议定结论和改动清单的具体格式；连续执行多任务时如何确保逐个议定；故事验收后如何回填 `overview.md` 并向根级 `bugs/`、`deferred/` 登记。
6. **`bugs/` 与 `deferred/` 内部组织形式**：两个目录里按单条建文件还是用总表、每条记录需要哪些字段（如关联哪个 User Story、状态、复现/背景等）。

## 四、全局概念与协作方式待定（关联 `Ena.xmind`）

1. **本期概念 Skill 清单**：去掉「里程碑」后，第一批需要在宪章中声明哪些概念 Skill？（如导图中的「知识碎片」「本期待办 / 本期遗留」「信息流 / 数据流」等哪些纳入本期、哪些延后。）
2. **人读总览与 AI 详细记录的分工**：`README.md`、`spec.md`、`overview.md` 各自负责什么信息，如何避免同一份状态或内容多处重复维护导致不同步。
3. **`meta.json` 元数据诉求**：未来 Spec 管理器需要读取哪些信息（特性状态、各 User Story 进度、待决策项、本期待办、遗留问题、Bug 统计等）。
4. **交付与挂载范围**：本期改造是以单项目配置试验为主，还是直接按多项目分发（Extension / Preset + 仓库安装器）来定义需求；流程 Skill 与 Hook 的具体挂载方式留待方案阶段验证。

## 五、零碎待修

- [speckit-内置目录结构.md](./speckit-内置目录结构.md) 第 32 行示例 `20260319-143022-user-**auth**` 多了一对加粗星号，待顺手修正。
