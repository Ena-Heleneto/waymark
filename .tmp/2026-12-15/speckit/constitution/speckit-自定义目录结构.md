# Spec Kit 自定义目录结构草案

> 原生内置目录见 [speckit-内置目录结构.md](./speckit-内置目录结构.md)。
> 以下仅列出在 `specs/<feature-dir>/` 下新增的 **2 个根入口文件 + 5 个自定义子目录**。

## 目录结构

```text
specs/<feature-dir>/
├── README.md                  # 人类总览（交付目标、进度、待办、遗留问题、下一步待决策项）
├── meta.json                  # 未来 Spec 管理器元数据（具体字段待细化）
│
├── sources/                   # 原始材料（specify 阶段统一重命名并移入）
│   ├── <原始需求>.md          #   原始需求原文（只读存档，不被整理稿覆盖）
│   ├── <参考资料>.md          #   调研记录、设计参考等其他原始资料
│   ├── discussion.md          #   讨论与变更记录（追溯原文到最终决定的变化）
│   └── specify-prompt.md      #   交付给 speckit-specify 的最终提示词
│
├── shared/                    # 共享依赖（存放跨多个 User Story 共享的共同依赖，按需创建）
│   └── ...                    #   共用业务规则、共享前提假设、跨故事共用数据/边界、公共前置依赖等
│
├── bugs/                      # Bug 记录（统一管理本特性开发与验收过程中发现的缺陷，按需创建）
│   └── ...
│
├── deferred/                  # 遗留问题（统一管理本期暂不处理、留待后续跟进的遗留问题，按需创建）
│   └── ...
│
└── spec/                      # spec.md 关联子目录（每条 User Story 对应一个同名子目录）
    └── <User Story 标题>/     #   与 spec.md 中对应记录的标题一致（命名规则见 ../workflow/speckit-用户故事拓展.md）
        ├── overview.md        #   入口总览：本条 User Story 详细规格、独立验收标准与验收结果（Bug/遗留外链到根级）
        ├── artifacts/         #   实施产物（按需：本条 User Story 在实施过程中产生的各类产物）
        ├── flowcharts/        #   流程图目录（拆分为两个独立文件）
        │   ├── business.md    #     业务流程图
        │   └── technical.md   #     技术流程图
        ├── plan.md            #   Plan 关联补充说明（按需，单文件即可）
        └── tasks/             #   Tasks / Implement 关联目录（一个任务一个文件：备料提纲 → 议定结论）
```

## 说明

- **`README.md`**：打开 Spec 的第一入口，大白话汇总当前状态，并提供各 User Story 导航。
- **`meta.json`**：供未来 Spec 管理器读取的结构化元数据，字段在方案阶段细化。
- **`sources/`**：集中保存原始需求、参考材料、讨论变更及 `speckit-specify` 提示词。
- **`shared/`**：集中存放跨多个 User Story 的共享共同依赖（如共用业务规则、前提假设、共用概念/数据、跨故事边界或公共前置依赖等），避免在主文件或各个 User Story 中重复抄写，同时保持 `spec/` 目录严格只放与 User Story 一一对应的子目录。
- **`bugs/`**：统一管理本特性在实施与验收阶段发现的 Bug，不再分散放在各个 User Story 子目录中。
- **`deferred/`**：统一管理本特性产生的遗留问题（本期不做或留待后续处理的问题），与 `bugs/` 一样收拢到根级统一管理，不再放在各个 User Story 子目录中。
- **`spec/`**：作为主文件 `spec.md` 的关联子目录，按 User Story 一一对应建子目录，用于收拢该 User Story 的详细规格、实施产物（`artifacts/`）、与 `plan` / `tasks` 关联的文件（如流程图、任务备料/议定）及其他辅助文件（不含 Bug 与遗留问题）；目录名与 `spec.md` 中对应记录的标题保持一致。
