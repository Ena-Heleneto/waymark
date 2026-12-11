# Implementation Plan: 技能效果对照组 ACP 测试引擎

**Branch**: `feature/refine-skills-and-speckit-installer` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/skills/005-skills-acp-test-engine/spec.md`

## Summary

在 `@foundry/skills` 中新增与 `dist/core/`、`dist/docs/` 并列的第三条构建产物链路 `dist/test/`：通过 `scan-tests.ts` 与 `vite-plugin-test` 动态扫描已启用集合与已启用技能下的两级 `tests/<case-name>/` 目录（同时在 `vite-plugin-skill` 中彻底排除 `tests/` 避免污染 `dist/core/`），产出零第三方运行时依赖的纯 Node.js ACP v1 对照测试引擎包。引擎默认驱动 `agy acp --stdio --include-default-customizations=false --sandbox`，在仓库外部临时目录中隔离执行 `baseline` 与 `treatment` 对照，实施工作区范围权限自动放行/越界拒绝与 180 秒默认超时兜底，执行产物自动校验脚本并按 4 状态（生效提升、无差异、未生效、退化）生成汇总对比报告，同时 100% 归档两组原始工作区产物与日志至 `dist/test/runs/<run-id>/`。最后为 `coding` 集合三个技能分别编写触发类与规则类用例（附集合级组合用例）完成真实实测，并回流解除 `004` 里程碑 M1 门禁。

## Technical Context

**Language/Version**: TypeScript 6.0.3（Vite 构建插件与扫描工具） + Node.js >= 22.23 ESM JavaScript（`dist/test/` 独立测试引擎运行时与用例校验脚本，零外部运行时依赖）

**Primary Dependencies**: 仓库既有 `vite` 8.0.10、`yaml` 2.8.3、Node.js 内置模块（`node:child_process`、`node:fs/promises`、`node:os`、`node:path`、`node:readline`、`node:util`、`node:test`）；不引入新增第三方 npm 运行时依赖

**Storage**: 本地文件系统（静态用例与洁净技能快照位于 `packages/skills/dist/test/`；活工作区位于 `os.tmpdir()`；运行档案与报告默认归档于 `packages/skills/dist/test/runs/<run-id>/`）

**Testing**: Node.js 原生测试运行器 `node --test`（构建插件隔离测试 + 离线模拟 ACP 驱动端到端测试） + 宿主机真实 `agy acp` 对照实测

**Target Platform**: 跨平台 Node.js >= 22（Linux / macOS / Windows），脱离固定 Bash 终端环境

**Project Type**: `@foundry/skills` 包内构建插件 + 独立可执行 CLI 测试包

**Performance Goals**: 单次 `vite build` 增量开销 < 300ms；单组 ACP 会话默认超时上限 180s（可配置），超时清理宽限 < 2s 且保证 0 残留子进程

**Constraints**: 严格保持首版简洁（`FR-011`），不引入 AI 评委/历史数据库/Web 看板；`dist/core/` 必须 0 个 `tests/` 文件；活工作区必须隔离在仓库外部且禁用宿主全局默认自定义技能；全流程遵循用户一步一步参与确认（`FR-013`）

**Scale/Scope**: 首批覆盖 `coding` 集合 3 个技能（每技能至少 1 触发类 + 1 规则类共 6 个单技能用例）+ 1 个集合级组合用例，并支持未来任意新集合/新技能两级 `tests/` 零配置自动接入

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- **原则 I：ESLint 规则**（`.specify/memory/constitution.md`）
  - **Pre-Research Check**: PASS。所有新增或修改的 Spec Kit 文档、TS 构建插件、ESM 运行时脚本、测试文件与 `verify.mjs` 均受仓库统一 ESLint 覆盖，完成后即时运行 ESLint `--fix` 门禁（沙盒环境无 `pnpm` 时使用工作区 `./node_modules/.bin/eslint` 并如实留痕）。
  - **Post-Design Check**: PASS。需在 `packages/skills/eslint.config.ts` 中仅对用例夹具目录 `src/**/tests/*/workspace/**` 增补忽略项（与既有 `tests/fixtures/**` 忽略理由一致，因夹具刻意保留违规示例或 Vue 模板），同时保持 `build/**`、`utils/**`、`src/**/tests/*/verify.ts` 与 `tests/distribution/*.test.mjs` 全部接受完整 ESLint 校验，不放宽任何有效源码规则。

## Project Structure

### Documentation (this feature)

```text
specs/skills/005-skills-acp-test-engine/
├── spec.md                              # 功能规格说明书（含 5 项澄清结论）
├── plan.md                              # 本实现计划
├── research.md                          # Phase 0 调研与技术决策
├── data-model.md                        # Phase 1 数据模型与 4 状态效果定义
├── quickstart.md                        # Phase 1 端到端验证指南
├── checklists/
│   └── requirements.md                  # 规格质量检查清单（16/16 通过）
├── requirements/
│   └── README.md                        # 需求背景与关联 004 M1 暂停说明
└── contracts/
    ├── test-case-format.md              # 两级 tests/ 源目录与 dist/test/ 产物契约
    └── test-engine-cli.md               # CLI 参数、ACP 协议与运行档案契约
```

### Source Code (repository root)

```text
packages/skills/
├── vite.config.ts                                   # [修改] 置顶注册顶层 build/engine、并列注册 core/docs/test 与后置 minify-sh
├── eslint.config.ts                                 # [修改] 忽略 src/**/tests/*/workspace/** 夹具目录
├── tsconfig.json                                    # [修改] include 增补 src/**/tests/*/verify.ts
├── utils/
│   ├── define-collection-handle.ts                  # [既有] 集合配置包装器
│   ├── define-plugin-handle.ts                      # [新增/P001] 引擎子插件回调包装器
│   └── define-handle-test.ts                        # [新增/P001] 测试用例校验回调包装器
├── build/
│   ├── engine/                                      # [迁移/P003] 顶层统一构建引擎（configResolved 前置扫描注入 + applyToEnvironment 子插件挂载）
│   │   ├── index.ts
│   │   ├── install-script.ts
│   │   ├── install.source.sh
│   │   └── sub-plugins/
│   │       └── vite-plugin-hidden-install/          # [迁移/P003] 改用 definePluginHandle 消费注入快照
│   ├── core/
│   │   └── vite-plugin-skill/
│   │       └── index.ts                             # [修改/P004,P007,T007] 消费前置快照；writeBundle 复制技能时统一排除 tests/ 与 docs/ 并保留技能 README.md
│   ├── docs/
│   │   └── vite-plugin-docs/
│   │       └── index.ts                             # [修改/P007] 承接 004 移交：删除 guide.source.md，消费注入快照按 enabled 动态递归扫描各级 docs/ 目录
│   ├── utils/
│   │   ├── use-source-scanner.ts                    # [新增/P002] 纯发现层组合式扫描器（集合、技能、三层 docs/、两级 tests/，替代旧 scan-skills.ts）
│   │   ├── assert-source-security.ts                # [新增/P002] 纯安全校验层（目录名防穿越、递归禁软链接、大小写重名、docs/ 路径冲突）
│   │   └── vite-plugin-minify-sh.ts                 # [新增/P006] 统一构建期 .sh 压缩去注释后处理插件（或置于 build/core/）
│   └── test/
│       └── vite-plugin-test/
│           ├── index.ts                             # [新增/T009] 构建 dist/test/ 插件（清单、洁净技能快照、用例与运行时，产出零依赖 verify.mjs）
│           └── runtime/
│               ├── run.mjs                          # [新增] 独立可执行 CLI 入口与编排器
│               ├── acp-client.mjs                   # [新增] 标准 ACP v1 NDJSON 客户端（权限守卫与超时终止）
│               ├── workspace.mjs                    # [新增] 仓库外临时隔离工作区、技能挂载与产物归档
│               └── report.mjs                       # [新增] 4 状态对照效果归类、summary.md 与 results.json 生成
├── src/
│   └── coding/
│       ├── tests/
│       │   └── combo-nuxt-feature/                  # [新增] 集合级组合用例（case.json, prompt.txt, workspace/, verify.ts）
│       ├── ts-conventions/
│       │   └── tests/
│       │       ├── rule-comments-and-wrapper/       # [新增] 规则类用例
│       │       └── trigger-ts-refactor/             # [新增] 触发类用例
│       ├── nuxt-conventions/
│       │   └── tests/
│       │       ├── rule-declarative-no-watch/       # [新增] 规则类用例
│       │       └── trigger-nuxt-state/              # [新增] 触发类用例
│       └── nuxt-ui-styling/
│           └── tests/
│               ├── rule-ui-tw-and-unocss/           # [新增] 规则类用例
│               └── trigger-nuxt-ui-card/            # [新增] 触发类用例
└── tests/
    └── distribution/
        ├── vite-plugin-skill.test.mjs               # [修改] 补充 dist/core/ 排除 tests/ 断言
        ├── vite-plugin-test.test.mjs                # [新增] 两级扫描、静默跳过与禁用过滤构建测试
        ├── acp-test-engine.test.mjs                 # [新增] 离线模拟 ACP 驱动端到端测试（隔离/权限/超时/4状态/留档）
        └── helpers/
            └── mock-acp-agent.mjs                   # [新增] 离线单元测试专用模拟 ACP v1 进程
```

**Structure Decision**: 沿用 `packages/skills/build/{core,docs}/` 既有对称架构新增 `packages/skills/build/test/vite-plugin-test/`，使 `dist/test/` 与 `dist/core/`、`dist/docs/` 保持完全并列的构建与产出模型；运行时采用纯 Node.js ESM 模块（零第三方运行时依赖）直接交付至 `dist/test/`，既避免 Vite 浏览器打包干扰，又确保测试包完全独立可执行。

## Complexity Tracking

无宪章违规项，无需额外复杂度豁免。
