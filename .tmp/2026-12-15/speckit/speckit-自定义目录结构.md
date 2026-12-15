# Spec Kit 自定义目录结构草案

> 原生内置目录见 [speckit-内置目录结构.md](./speckit-内置目录结构.md)。
> 以下仅列出在 `specs/<feature-dir>/` 下新增的 **2 个根入口文件 + 2 个自定义子目录**。

## 目录结构

```text
specs/<feature-dir>/
├── README.md                  # 人类总览（交付目标、进度、待办、遗留问题、下一步待决策项）
├── meta.json                  # 未来 Spec 管理器元数据（具体字段待细化）
│
├── materials/                 # 原始材料（specify 阶段统一重命名并移入）
│   ├── <原始需求>.md          #   原始需求原文（只读存档，不被整理稿覆盖）
│   ├── <参考资料>.md          #   调研记录、设计参考等其他原始资料
│   ├── discussion.md          #   讨论与变更记录（追溯原文到最终决定的变化）
│   └── specify-prompt.md      #   交付给 speckit-specify 的最终提示词
│
└── milestones/                # 里程碑（每个里程碑独立收拢自己的扩展产物）
    └── M01-<slug>/
        ├── README.md          #   里程碑目标、原始需求追溯、验收条件、验收记录与遗留问题
        ├── flowchart.md       #   Plan 阶段：实现流程图与异常分支处理
        └── tasks/             #   Tasks 阶段写备料提纲 → Implement 动手前补齐为议定结论（如 T001.md）
```

## 说明

- **`README.md`**：打开 Spec 的第一入口，大白话汇总当前状态，并提供各里程碑导航。
- **`meta.json`**：供未来 Spec 管理器读取的结构化元数据，字段在方案阶段细化。
- **`materials/`**：集中保存原始需求、参考材料、讨论变更及 `speckit-specify` 提示词。
- **`milestones/`**：按里程碑聚合流程图、任务备料/议定和验收记录；若存在跨里程碑的公共前置任务，可归入 `M00-foundation/`。
- **备料与议定合用 `tasks/`**：Tasks 阶段先建任务提纲，Implement 阶段每个任务开工前在同一文件补齐具体步骤、改动文件清单与确认结论，避免目录分散。
