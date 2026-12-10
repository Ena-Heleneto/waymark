# Quickstart Validation Guide: 技能效果对照组 ACP 测试引擎

**Feature**: `specs/skills/005-skills-acp-test-engine` | **Date**: 2026-12-10

本指南提供端到端可执行的验收命令，用于分步核验 `dist/test/` 构建隔离、离线模拟 ACP 引擎自测，以及针对 `coding` 集合 3 个技能的真实 `agy acp` 对照实测。

> 说明：如在沙盒环境中找不到 `pnpm` 命令，可将下文中 `pnpm exec eslint` / `pnpm exec tsc` / `vite build` 对应替换为工作区本地二进制 `./node_modules/.bin/eslint`、`./node_modules/.bin/tsc` 与 `./node_modules/.bin/vite`。

## 1. 前置准备与构建验证（US1）

在 `packages/skills` 下执行构建与静态检查：

```bash
cd packages/skills
./node_modules/.bin/vite build
../../node_modules/.bin/tsc --noEmit
../../node_modules/.bin/eslint src build tests utils types vite.config.ts eslint.config.ts
```

**预期结果**：

- `packages/skills/dist/test/` 目录生成，包含 `run.mjs`、`manifest.json`、`runtime/`、`skills/` 与 `cases/`；
- `node packages/skills/dist/test/run.mjs --list` 准确列出已启用集合（`coding`）及已启用技能下的全部两级用例，且不含未启用集合/技能的用例；
- 检查 `dist/core/payload.gz`（`tar -tzf packages/skills/dist/core/payload.gz | grep '/tests/'`）返回空，确认 0 个测试文件进入技能安装归档。

## 2. 离线模拟 ACP 引擎自动化验证（US2）

无需联网或调用远端模型，执行分发与引擎单元测试：

```bash
node --test \
  packages/skills/tests/distribution/vite-plugin-test.test.mjs \
  packages/skills/tests/distribution/acp-test-engine.test.mjs \
  packages/skills/tests/distribution/vite-plugin-skill.test.mjs
```

**预期结果**：

- 模拟 ACP 驱动测试全部通过，覆盖：`baseline` 零技能挂载、`treatment` 单技能与集合级精准挂载、工作区越界写入被 `session/request_permission` 拒绝、超时强制终止无残留子进程、4 状态效果归类（生效提升 / 无差异 / 未生效 / 退化）与退出码 0/1 判定、原始产物完整归档至 `<out>` 或 `<dist/test>/runs/<run-id>/`。

## 3. 真实 `agy acp` 对照实测与人工复核（US3，宿主机执行）

确认宿主机 `agy` 已登录并可访问模型后，按需从单技能局部验证开始，再运行完整 `coding` 集合实测：

```bash
# 仅列出 coding 集合全部用例（确认触发类 + 规则类完整）
node packages/skills/dist/test/run.mjs --collection coding --list

# 逐技能实测（便于快速定位与微调单个技能）
node packages/skills/dist/test/run.mjs --collection coding --skill ts-conventions
node packages/skills/dist/test/run.mjs --collection coding --skill nuxt-conventions
node packages/skills/dist/test/run.mjs --collection coding --skill nuxt-ui-styling

# 运行 coding 集合全量实测（含集合级组合用例）
node packages/skills/dist/test/run.mjs --collection coding
```

**预期结果与人工复核步骤**：

1. 终端打印本次运行归档路径（默认 `packages/skills/dist/test/runs/<run-id>/`）与 4 状态统计摘要；
2. 打开 `<run-dir>/summary.md`，确认全部首批用例实现 0 条“未生效”且 0 条“退化”；
3. 打开各用例目录下的 `baseline/workspace/` 与 `treatment/workspace/` 对比原始产出代码，由维护者逐项人工抽检认可；
4. 若某条触发类或规则类用例暴露措辞问题，修订对应技能 `SKILL.md` 或 `references/`，重新 `vite build` 并用 `--case <case-name>` 单用例快速回归；
5. 全部确认达标后，记录实测报告路径与结论，切回 `specs/skills/004-skills-refine-installer-docs` 完成 `T017` M1 门禁放行。
