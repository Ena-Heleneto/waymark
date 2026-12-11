# Phase 1 数据模型与状态流转：`@foundry/skills` 技能规范重构、一键安装与动态文档包

**Feature**: `004-skills-refine-installer-docs` | **Date**: 2026-12-10

本文件定义本规格涉及的核心实体、属性约束、实体关系与里程碑状态流转。

---

## 1. 核心实体定义

### 1.1 技能集合（Skill Collection）

| 字段          | 类型 / 约束                             | 说明                                                                       |
| ------------- | --------------------------------------- | -------------------------------------------------------------------------- |
| `directory`   | 目录路径（单段目录名）                  | 集合源码目录，位于 `packages/skills/src/<dir>`                             |
| `packageName` | `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`     | 集合稳定标识，用于文档包路径与安装归档路径                                 |
| `enabled`     | `boolean \| ((mode) => boolean)`        | 当前 Vite 构建模式（`development` / `release` / `production`）下的启用状态 |
| `skill`       | `Record<string, CollectionSkillOption>` | 集合下声明的技能列表与各自启用开关                                         |
| `docsDir`     | 可选目录路径                            | `packages/skills/src/<dir>/docs/`；不存在或为空时文档构建静默跳过          |

**校验规则**：

- `frontend` 集合及 `coding` 下的 `business-node-delivery`、`document-changed-symbols` 彻底移除；`coding` 集合启用 `ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling` 三项领域技能。
- 未启用集合在对应构建模式下既不进入安装归档，也不生成文档包输出。

### 1.2 领域路由技能（Domain Hub Skill：`ts-conventions` / `nuxt-conventions` / `nuxt-ui-styling`）

| 字段                | 类型 / 约束                                                               | 说明                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `name`              | `ts-conventions` / `nuxt-conventions` / `nuxt-ui-styling`（与目录名一致） | 唯一技能标识符，遵循 `agentskills.io` 命名约束                                                                                    |
| `description`       | 非空字符串（<= 1024 字符）                                                | 供编码助手启动时发现与触发路由的核心描述                                                                                          |
| `frontmatterFields` | 仅限标准顶层字段（`name`、`description` 等）                              | 严禁包含非标准顶层字段（如 `destructive`）                                                                                        |
| `entryFile`         | `SKILL.md`                                                                | 薄入口文件，仅负责总纲与按场景路由至 `references/<topic>/<rule>.md`                                                               |
| `ruleFiles`         | `references/<topic>/*.md` 集合                                            | 遵循 `agentskills.io` 标准目录（`references/`、`scripts/`、`assets/`，模板归 `assets/`，按需创建），规则按主题子目录拆分          |
| `docsDir`           | 可选 `docs/` 目录                                                         | 面向文档站的 MDC 文档目录（不固定文件名，递归扫描）；仅进入 `dist/docs/`，排除于安装归档之外；技能自身 `README.md` 保留于安装归档 |

**校验规则**：

- `SKILL.md` 中所有指向 `references/`、`assets/`、`scripts/` 的链接必须指向实际存在的普通文件（无软链接、无死链）。
- 每个规则文件只承担单一职责，不将多条无关规则混写在同一文件。

### 1.3 代码单元（Code Unit，仅本规格适用）

本概念用于 `ts-conventions` 的注释与代码组织规则，明确划分“容器壳”与“注释归属单元”：

| 语法形态                                                                       | 归类                                                    | 正上方是否写多行中文 JSDoc | 内部是否写注释       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------- | -------------------------- | -------------------- |
| 普通函数 / 顶层独立变量与常量                                                  | 代码单元                                                | 是                         | 否                   |
| `interface` / `type` / `enum` 整体                                             | 代码单元                                                | 是（成员语义收拢到上方）   | 否                   |
| 非包装器的纯数据对象常量                                                       | 代码单元                                                | 是                         | 否                   |
| 组合式函数（`export [default] function useXxx()`）                             | 外层为容器壳；内部状态与函数为代码单元                  | 外层不写；内部各代码单元写 | 代码单元内部不写     |
| 函数形态包装器（`defineStore(..., () => {})`、`defineEventHandler` 等）        | 外层为容器壳；内部平铺状态与函数为代码单元              | 外层不写；内部各代码单元写 | 代码单元内部不写     |
| 类（`class`）                                                                  | 外层 `class` 为容器壳；内部字段/构造函数/方法为代码单元 | 外层不写；内部各代码单元写 | 方法体内部不写       |
| Vue SFC `<script setup>`                                                       | `<script setup>` 为容器壳；顶层状态与函数为代码单元     | 顶层各代码单元写           | 代码单元内部不写     |
| 纯对象形态包装器（`defineNuxtConfig({...})`、`defineCollectionHandle({...})`） | 无业务逻辑配置包装器                                    | 不写（查阅包装器定义）     | 否（简短回调亦不写） |
| 代码单元内部嵌套局部变量 / 分支块 / 临时回调                                   | 非代码单元                                              | 否                         | 否                   |

**联动组织约束**：

- 默认导出包装器文件的外部禁止声明任何变量、函数或泛型。
- 对象属性内仅允许简短回调；复杂回调在普通文件中提取为外部命名函数（成为代码单元），在默认导出包装器文件中改为回调函数组装并返回对象且将复杂逻辑平铺于包装器体内（第三方包装器不支持函数参数时拆至独立模块导入）。
- 实际业务代码中禁止工具指令注释（`eslint-disable`、`@ts-expect-error` 等）；仅测试等附属文件在必要时允许。

### 1.4 一键安装请求与目标状态（Piped Install Request）

| 字段               | 类型 / 默认值                           | 解析规则                                                                                  |
| ------------------ | --------------------------------------- | ----------------------------------------------------------------------------------------- |
| `showHelp`         | `boolean`（默认 `false`）               | 命中 `--help` 或 `-h` 时置 `true`，输出用法并退出 `0`                                     |
| `requestedVersion` | `string`（默认 `latest`）               | 通过 `--version <ver>` / `-v <ver>` / `--version=<ver>` 解析；缺值时静默忽略回退 `latest` |
| `autoMount`        | `boolean`（默认 `true`）                | 命中 `--no-mount` 时置 `false`                                                            |
| `hidden`           | `boolean`（默认 `false`）               | 命中 `--hidden` 时置 `true`                                                               |
| `ignoredArgs`      | 其余未知 `-*` / `--*`、空串与裸位置参数 | 静默过滤忽略，不报错、不当作版本号                                                        |
| `overwritePolicy`  | 固定为同名覆盖                          | 校验通过后，仅覆盖归档中同名的 `.agents/skills/<name>`，保留其他无关技能                  |

### 1.5 树形技能文档包（Skills Docs Package）

| 节点层级         | 源目录（递归动态扫描，不固定文件名）           | 构建输出路径                            | 文档站路由映射                            | 缺失处理                                                                    |
| ---------------- | ---------------------------------------------- | --------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------- |
| 根节点（包级）   | `packages/skills/docs/<rel>`                   | `dist/docs/<rel>`                       | `/skills`（`index.md`）及 `/skills/<rel>` | 目录必须存在且至少含 1 份带 `__SKILLS_INSTALL_URL__` 的 `.md`，否则构建失败 |
| 一级节点（集合） | `packages/skills/src/<dir>/docs/<rel>`         | `dist/docs/<packageName>/<rel>`         | `/skills/<packageName>` 及子页            | 仅扫已启用集合；缺目录或为空静默跳过                                        |
| 二级节点（技能） | `packages/skills/src/<dir>/<skill>/docs/<rel>` | `dist/docs/<packageName>/<skill>/<rel>` | `/skills/<packageName>/<skill>` 及子页    | 仅扫已启用技能；缺目录或为空静默跳过                                        |

---

## 2. 实体关系与里程碑门禁状态流转

```text
[M1: 技能规范重构]
  ├─ 单步实施 + 用户逐项确认
  └─ M1 独立验收门禁（构建 + 附件校验 + 注释/组织样例校验 + 用户放行）
        │ 通过后解锁
        ▼
[M2: curl 一键安装与覆盖升级]
  ├─ 单步实施 + 用户逐项确认
  └─ M2 独立验收门禁（管道透传 + 参数过滤 + 帮助 + 同名覆盖 + 断流安全 + 用户放行）
        │ 通过后解锁
        ▼
[M3: 动态 MDC 文档包构建]
  ├─ Phase 3A: packages/skills 生产端（首屏重写 + 动态扫描 + 归档隔离）
  ├─ [跨 Spec 暂停点] ──▶ 切换至 specs/docs/001-docs-site-framework
  │                        完成 Phase 5/7、Nuxt UI 复用及补充 MDC 组件、契约同步
  └─ Phase 3B: 回流联调与 M3 最终验收门禁（用户放行）
```
