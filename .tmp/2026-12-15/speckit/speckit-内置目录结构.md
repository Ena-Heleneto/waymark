# Spec Kit 内置目录结构调研（原始资料）

> 调研来源：当前仓库已安装的 Spec Kit `1.4.1.dev0`（`.specify/` 脚本、模板及 `.agents/skills/speckit-*` 内置技能）。
> 用途：作为后续在项目宪章中定义 Spec 目录规范与扩展子目录的原始参考资料。

## 一、特性 Spec 目录总览

Spec Kit 默认将每个特性的全部产物放在仓库根目录的 `specs/<feature-dir>/` 下，内部原生占用 **6 个根文件 + 2 个子目录**：

```text
specs/
└── <feature-dir>/
    ├── spec.md              # 规格文档（核心必填）
    ├── plan.md              # 实现方案（核心必填）
    ├── research.md          # Phase 0 调研结论（可选）
    ├── data-model.md        # Phase 1 数据模型（可选）
    ├── quickstart.md        # Phase 1 端到端验证指南（可选）
    ├── tasks.md             # 任务清单（核心必填）
    ├── checklists/          # 需求质量检查表目录
    │   ├── requirements.md  # 内置规格质量检查表
    │   └── <domain>.md      # 自定义领域检查表（如 ux.md、api.md、security.md）
    └── contracts/           # Phase 1 对外接口契约目录（可选）
```

## 二、目录命名与定位规则

### 1. `<feature-dir>` 命名规则

- 格式：`<prefix>-<short-name>`
- `<prefix>` 取决于 `.specify/init-options.json` 中的 `feature_numbering`：
  - `sequential`（默认）：3 位及以上递增数字前缀，如 `001-user-auth`。脚本扫描 `specs/` 下匹配 `^[0-9]{3,}-`（且排除时间戳格式 `^[0-9]{8}-[0-9]{6}-`）的目录取最大值加 1。
  - `timestamp`：时间戳前缀 `YYYYMMDD-HHMMSS`，如 `20260319-143022-user-**auth**`。
- `<short-name>`：2-4 个词的短名称，全名按 UTF-8 字节长度截断在 244 字节以内。
- 目录名与 Git 分支名相互独立，互不强制绑定。

### 2. 当前特性目录解析优先级

`.specify/scripts/bash/common.sh` 中的 `get_feature_paths()` 按以下优先级解析 `FEATURE_DIR`：

1. 环境变量 `SPECIFY_FEATURE_DIRECTORY`（显式指定时生效，默认同时回写 `.specify/feature.json`）。
2. `.specify/feature.json` 中的 `feature_directory` 字段（由 `/speckit-specify` 创建目录后持久化，供下游命令定位）。
3. 均不存在时报错退出。

## 三、内置文件与子目录职责清单

| 路径（相对 `FEATURE_DIR`） | 脚本变量 / 标识            | 必填性       | 写入阶段                                                                                                             | 读取阶段                                                 | 说明                                                                                                |
| -------------------------- | -------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `spec.md`                  | `FEATURE_SPEC`             | 必填         | `/speckit-specify` 创建，`/speckit-clarify` 增量更新                                                                 | `plan`、`tasks`、`checklist`、`analyze`、`converge`      | 需求规格单一事实来源，使用 `spec-template` 初始化                                                   |
| `plan.md`                  | `IMPL_PLAN`                | Plan 起必填  | `/speckit-plan`（`setup-plan.sh` 初始化）                                                                            | `tasks`、`checklist`、`analyze`、`implement`、`converge` | 技术上下文、宪章检查、项目结构与方案设计                                                            |
| `research.md`              | `RESEARCH`                 | 可选         | `/speckit-plan` Phase 0                                                                                              | `tasks`、`implement`                                     | 调研结论（Decision / Rationale / Alternatives）                                                     |
| `data-model.md`            | `DATA_MODEL`               | 可选         | `/speckit-plan` Phase 1                                                                                              | `tasks`、`implement`                                     | 实体、字段约束、关系与状态流转                                                                      |
| `quickstart.md`            | `QUICKSTART`               | 可选         | `/speckit-plan` Phase 1                                                                                              | `tasks`、`implement`                                     | 端到端可运行验证指南（不含完整实现代码）                                                            |
| `tasks.md`                 | `TASKS`                    | Tasks 起必填 | `/speckit-tasks` 创建，`/speckit-converge` 追加，`/speckit-implement` 勾选 `[X]`                                     | `checklist`、`analyze`、`implement`、`converge`          | 按阶段与用户故事组织的任务清单                                                                      |
| `checklists/`              | 无独立变量（命令直接拼接） | 按需创建     | `/speckit-specify` 生成 `requirements.md`；`/speckit-clarify` 重验更新；`/speckit-checklist` 生成/追加 `<domain>.md` | `/speckit-implement`（只读门禁）                         | 需求质量检查表；`implement` 会扫描该目录下**所有文件**的 `- [ ]` 复选框，有未勾选项会暂停并询问确认 |
| `contracts/`               | `CONTRACTS_DIR`            | 可选         | `/speckit-plan` Phase 1                                                                                              | `tasks`、`implement`                                     | 对外接口契约（API、CLI Schema、UI 契约等）；仅在目录存在且非空时计入 `AVAILABLE_DOCS`               |

## 四、在宪章中扩展目录的约束边界

1. **核心根文件不可改名或移动**：`common.sh`、`check-prerequisites.sh`、`setup-plan.sh`、`setup-tasks.sh` 均按 `$FEATURE_DIR/<filename>` 硬编码读写上述 6 个根文件。
2. **避免与原生子目录重名**：`specs/<feature-dir>/` 下已保留 `checklists/` 与 `contracts/`；自定义扩展子目录（如原始需求、提示词、流程图、议定/验收记录等）应避开这两个名称。
3. **不要向 `checklists/` 放入非需求质量检查类文档**：`/speckit-implement` 会扫描 `checklists/` 下全部文件中的 Markdown 复选框作为实施前门禁；若混入其他含 `- [ ]` 的文档，会误触发阻塞提示。
4. **`specs/` 根下可放非编号目录**：`create-new-feature.sh` 仅扫描 `^[0-9]{3,}-` 目录计算下一个顺序号，不匹配该规则的目录不会被误判为特性目录。

## 五、相关 `.specify/` 框架路径（速查）

- `.specify/memory/constitution.md`：项目宪章正文（各工作流命令运行时自动读取）。
- `.specify/templates/` 与 `.specify/templates/overrides/`：内置模板及最高优先级项目覆盖层。
- `.specify/presets/`、`.specify/extensions/`、`.specify/extensions.yml`：预设、扩展与 `before_*` / `after_*` Hook 配置。
- `.specify/scripts/bash/`：路径解析与前置检查脚本。
- `.specify/init-options.json` / `.specify/integration.json` / `.specify/feature.json`：初始化选项、集成配置与当前激活特性指针。

## 六、核对依据

- `.specify/scripts/bash/common.sh`
- `.specify/scripts/bash/create-new-feature.sh`
- `.specify/scripts/bash/check-prerequisites.sh`
- `.specify/scripts/bash/setup-plan.sh`
- `.specify/scripts/bash/setup-tasks.sh`
- `.specify/templates/plan-template.md`
- `.agents/skills/speckit-specify/SKILL.md`
- `.agents/skills/speckit-clarify/SKILL.md`
- `.agents/skills/speckit-plan/SKILL.md`
- `.agents/skills/speckit-tasks/SKILL.md`
- `.agents/skills/speckit-checklist/SKILL.md`
- `.agents/skills/speckit-analyze/SKILL.md`
- `.agents/skills/speckit-implement/SKILL.md`
- `.agents/skills/speckit-converge/SKILL.md`
