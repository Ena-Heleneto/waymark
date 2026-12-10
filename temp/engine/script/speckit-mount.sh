#!/usr/bin/env bash
# 在已初始化的目标项目根运行；注册 hooks 和命令，不执行技能业务。
set -euo pipefail
[[ -d .specify ]] || { printf "%s\n" "请在已初始化的 Spec Kit 项目根运行" >&2; exit 1; }
[[ -f '.agents/skills/task-increment/SKILL.md' ]] || { printf '%s\n' '缺少已安装技能：.agents/skills/task-increment/SKILL.md' >&2; exit 1; }
temporary_root="$(mktemp -d "${TMPDIR:-/tmp}/foundry-hooks-XXXXXXXX")"
trap 'rm -rf -- "$temporary_root"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
mkdir -- "$temporary_root/artifact-project-description"
printf '%s\n' '{"schema_version":"1.0","extension":{"id":"artifact-project-description","name":"artifact-project-description","version":"1.0.0","description":"工作流技能挂载"},"requires":{"speckit_version":">=1.2.6"},"provides":{},"hooks":{"after_converge":{"prompt":"当前功能目录经 .specify/feature.json 的 feature_directory 解析并校验为仓库内 FD；输入=FD/spec.md、plan.md、tasks.md、实际验收与交付；目标=FD/descriptions/project-description.md；旧候选=FD/project-description.md；仅真正结案后幂等更新；新路径优先、缺失兼容旧根候选，双路径内容不同报告冲突并停止写入，旧快照保留；调用方提供治理与授权，Markdown 保存后执行 pnpm exec eslint --fix <实际目标> 并读回核对。","optional":false,"priority":20,"command":"artifact-project-description"}}}' > "$temporary_root/artifact-project-description/extension.yml"
specify extension add --dev "$temporary_root/artifact-project-description"
mkdir -- "$temporary_root/artifact-spec-analysis"
printf '%s\n' '{"schema_version":"1.0","extension":{"id":"artifact-spec-analysis","name":"artifact-spec-analysis","version":"1.0.0","description":"工作流技能挂载"},"requires":{"speckit_version":">=1.2.6"},"provides":{},"hooks":{"after_tasks":{"prompt":"以当前任务生成操作的目标 Spec 为准，完整读取 artifact-spec-analysis 并传入所属 Spec 最新需求及确认、spec、plan、同级 mvu、tasks、必要证据、已有分析索引和目标位置，沿目标项目现行治理及格式要求创建或刷新分析、检查并读回；Increment 规划保存后显式复用同一能力，不注册 after_increment。","enabled":true,"optional":false,"priority":20,"condition":null,"command":"artifact-spec-analysis"}}}' > "$temporary_root/artifact-spec-analysis/extension.yml"
specify extension add --dev "$temporary_root/artifact-spec-analysis"
mkdir -- "$temporary_root/implementation-preparation"
printf '%s\n' '{"schema_version":"1.0","extension":{"id":"implementation-preparation","name":"implementation-preparation","version":"1.0.0","description":"工作流技能挂载"},"requires":{"speckit_version":">=1.2.6"},"provides":{},"hooks":{"before_implement":{"prompt":"以用户明确的目标项目和 Spec 为准，完整读取 implementation-preparation skill，依目标项目现行工作流治理核对拟实施的原 Task、相关材料、认可范围、保存结果、必要前置及授权；返回本次实际可继续范围、待讨论或恢复部分，不用一次准备放行其他 Task。","enabled":true,"optional":false,"priority":20,"condition":null,"command":"implementation-preparation"}}}' > "$temporary_root/implementation-preparation/extension.yml"
specify extension add --dev "$temporary_root/implementation-preparation"
mkdir -- "$temporary_root/modes"
mkdir -- "$temporary_root/modes/commands"
printf '%s' '---
description: 用户在已有 Spec Kit 方案上需要规划或增量调整业务闭环、任务拆分、依赖或推进顺序时使用。仅修订 Spec
  的需求定义、业务规则或验收表述且不涉及实施规划变化时不使用。
---

完整读取项目内的 .agents/skills/task-increment/SKILL.md，遵循该技能及其所需附件处理本次请求。

本入口只调用已安装技能一次，不复制另一套业务；若本次调用已执行该技能则沿用结果，源技能不得再次调用本入口。

用户输入：$ARGUMENTS
' > "$temporary_root/modes/commands/increment.md"
printf '%s\n' '{"schema_version":"1.0","extension":{"id":"modes","name":"modes","version":"1.0.0","description":"工作流技能挂载"},"requires":{"speckit_version":">=1.2.6"},"provides":{"commands":[{"name":"speckit.modes.increment","file":"commands/increment.md","description":"用户在已有 Spec Kit 方案上需要规划或增量调整业务闭环、任务拆分、依赖或推进顺序时使用。仅修订 Spec 的需求定义、业务规则或验收表述且不涉及实施规划变化时不使用。"}]},"hooks":{}}' > "$temporary_root/modes/extension.yml"
specify extension add --dev "$temporary_root/modes"
