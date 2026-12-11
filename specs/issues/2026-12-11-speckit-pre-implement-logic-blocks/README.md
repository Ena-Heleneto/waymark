---
title: "优化 Spec Kit 流程：在实施前增加「逻辑块定位与确认」环节"
status: todo
created: 2026-12-11
source_spec: specs/skills/005-skills-acp-test-engine
related_specs:
  - specs/skills/005-skills-acp-test-engine
  - specs/skills/004-skills-refine-installer-docs
  - specs/skills/20261029-speckit-workflow-foundation
---

# Issue：优化 Spec Kit 流程，在实施前留出「逻辑块定位与确认」环节

## 1. 问题描述

在现有 Spec Kit 流程（`specify → clarify → plan → tasks → analyze → implement`）中，存在一个介于 `tasks` 与 `implement` 之间的真实工程断层：

1. **`plan` 阶段过早**：规划阶段往往只能确定宏观文件与目标功能，尚未看清具体实现会演化出哪些内部逻辑阶段，无法提前把全部职责边界划死。
2. **`implement` 直接落代码容易混层或过度拆分**：按任务直接编写实现时，AI 容易将不同职责混写在同一函数中（如把「目录发现」与「路径安全/软链接/重名校验」塞进同一个扫描器），或把一次性几行逻辑拆成大量碎片函数，造成返工。
3. **不宜用模糊架构口号污染编码 Skill**：像 `ts-conventions` 这类编码规范应聚焦客观可判定的局部规则；硬加空泛的“单一职责原则”反而会与 `avoid-single-use-helpers.md`（禁止一次性微小辅助函数）产生边界拉扯。

> 完整触发案例与对比分析见本目录资料：[materials/case-study-source-scanner.md](materials/case-study-source-scanner.md)。

## 2. 期望目标

在 `tasks` 已明确“做什么”之后、真正动手写模块代码之前，引入一个轻量的 **「逻辑块定位与确认（Pre-Implementation Logic Block Alignment）」** 环节：

- **轻量呈现**：每次开写新模块/阶段前，仅用 3～5 行列出本次涉及的逻辑块清单（定位、输入 → 产出/保障、文件/函数归属），经用户确认后再写代码。
- **3 问定块启发**：
  1. **数据形态变化**：数据从输入到输出在哪些节点发生角色/形态质变？
  2. **独立说明与可测性**：单独拎出来能否一句话说清输入与保障、能否独立测试或替换？
  3. **变化原因是否正交**：不同逻辑是否会因为不同业务/工程原因独立修改？

## 3. 待评估的 Spec Kit 落地切入点

1. **方案 A：扩展 `speckit-implement` 技能指令** —— 在进入具体代码实现循环前增加「逻辑块确认」门禁步骤。
2. **方案 B：接入 `hooks.before_implement` 扩展钩子或独立前导技能** —— 复用 `.specify/extensions.yml` 既有的 `hooks.before_implement` 机制。
3. **方案 C：微调 `.specify/templates/tasks-template.md` / `plan-template.md`** —— 在模板中预留「实施前逻辑块确认点」治理提示。

### 待决策问题

- 触发粒度：按 **Phase / 用户故事级** 还是按 **单个核心模块/文件** 触发？
- 跳过阈值：哪些简单任务（改配置、补单条测试断言等）默认跳过，避免流程繁琐？
- 回流范围：是否同步沉淀回仓库自维护的 Spec Kit 定制模板与分发链路？

## 4. 目录资料与外部参考索引

### 本 Issue 目录资料

- [materials/case-study-source-scanner.md](materials/case-study-source-scanner.md) —— 2026-12-11 `005` 扫描器与安全校验拆分真实案例、规范边界分析与现有 `speckit-implement` 钩子参考

### 仓库内相关规格与资产

- `specs/skills/005-skills-acp-test-engine/tasks.md`
- `specs/skills/004-skills-refine-installer-docs/spec.md`、`tasks.md`
- `specs/skills/20261029-speckit-workflow-foundation/`
- `.agents/skills/speckit-implement/SKILL.md`、`.agents/skills/speckit-tasks/SKILL.md`、`.agents/skills/speckit-plan/SKILL.md`
- `.specify/templates/plan-template.md`、`.specify/templates/tasks-template.md`、`.specify/memory/constitution.md`
