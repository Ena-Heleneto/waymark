# Spec Kit 原始需求 · 待讨论问题

> 记录当前整理进度中的未决项与后续待细化问题，方便下次直接衔接。

## 一、当前暂停处（下次优先继续）

1. **单个 User Story 入口文件 `overview.md` 的内容与格式**（关联 [speckit-用户故事拓展.md](./speckit-用户故事拓展.md)）
   - 确认 `overview.md` 具体保留哪些板块（当前候选：头信息与导航、故事说明与使用路径、本故事范围与功能要求、独立验收标准与验收记录）。
   - 确认验收结果在 `overview.md` 里的具体记录格式，以及关联根级 `bugs/`、`deferred/` 的写法。
2. **自定义目录与文件命名终审**（关联 [speckit-自定义目录结构.md](./speckit-自定义目录结构.md)）
   - 确认暂定英文命名是否定稿：`shared/`（共享依赖）、`bugs/`（Bug 记录）、`deferred/`（遗留问题）、`overview.md`、`flowcharts/business.md`、`flowcharts/technical.md`、`materials/`。

## 二、其余工作流阶段待细化（关联 [研发工作流-原始需求.md](./研发工作流-原始需求.md)）

1. **原始需求分析**：新指令的交互方式、原始资料保留与讨论变更追溯的落盘形式，以及进入 `speckit-specify` 时统一重命名并移入 `materials/` 的规则。
2. **Clarify 澄清**：主文件 `spec.md` 与 `spec/<User Story 标题>/overview.md` 拆分后，待澄清项放在哪里、澄清后怎么回写。
3. **Plan 扩展流程图**：`flowcharts/business.md`（业务流程图）与 `flowcharts/technical.md`（技术流程图）分别画到什么粒度、用什么格式；故事内 `plan.md` 与根级 `plan.md` 的内容分工。
4. **Tasks 扩展备料**：`spec/<User Story 标题>/tasks/` 下单任务文件的命名格式、备料提纲包含哪些要素，以及与根级 `tasks.md` 如何衔接。
5. **Implement 扩展议定**：开工前在同一任务文件中补齐议定结论和改动清单的具体格式；连续执行多任务时如何确保逐个议定；故事验收后如何回填 `overview.md` 并向根级 `bugs/`、`deferred/` 登记。
6. **`bugs/` 与 `deferred/` 内部组织形式**：两个目录里按单条建文件还是用总表、每条记录需要哪些字段（如关联哪个 User Story、状态、复现/背景等）。

## 三、全局概念与协作方式待定（关联 `Ena.xmind`）

1. **本期概念 Skill 清单**：去掉「里程碑」后，第一批需要在宪章中声明哪些概念 Skill？（如导图中的「知识碎片」「本期待办 / 本期遗留」「信息流 / 数据流」等哪些纳入本期、哪些延后。）
2. **人读总览与 AI 详细记录的分工**：`README.md`、`spec.md`、`overview.md` 各自负责什么信息，如何避免同一份状态或内容多处重复维护导致不同步。
3. **`meta.json` 元数据诉求**：未来 Spec 管理器需要读取哪些信息（特性状态、各 User Story 进度、待决策项、本期待办、遗留问题、Bug 统计等）。
4. **交付与挂载范围**：本期改造是以单项目配置试验为主，还是直接按多项目分发（Extension / Preset + 仓库安装器）来定义需求；流程 Skill 与 Hook 的具体挂载方式留待方案阶段验证。

## 四、零碎待修

- [speckit-内置目录结构.md](./speckit-内置目录结构.md) 第 32 行示例 `20260319-143022-user-**auth**` 多了一对加粗星号，待顺手修正。
