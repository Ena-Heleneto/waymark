# `@foundry/skills` 技能规范重构、一键安装与文档包构建需求依据

## 2026-12-10 需求摘要

本期围绕 `@foundry/skills` 交付三个独立验收的里程碑：

1. **里程碑 M1（P1）**：重构并规范化技能结构，将原 `vue-reactivity`、`nuxt-ui-styling`、`document-changed-symbols` 合并为统一 Nuxt 领域技能 `nuxt-conventions`，移除 `business-node-delivery` 与 `coding` 集合，修复注释风格规则在函数块内失效的问题。
2. **里程碑 M2（P2）**：将技能安装方式从两步下载执行升级为 `curl` 一键管道安装与 CLI 参数透传（不保留环境变量兜底及旧两步式向后兼容）。
3. **里程碑 M3（P3）**：重写 `@foundry/skills` 首屏 `README.md` 并实现基于 MDC 语法的动态 `README.md` 树形文档包构建；推进到依赖文档站框架规格的节点时暂停，先完成文档站侧相关需求后再回流收口。

整个实施过程遵循里程碑逐步验收与用户一步一步参与确认的协作机制。

## 原始材料

- 本轮原始需求从 `.tmp/2026-12-10/a.md` 移入，保留归档时原文。 [原始需求](raw/2026-12-10-original-request.md)
- 本轮 Spec Kit 规格提示词从 `.tmp/2026-12-10/speckit-prompt.md` 移入，保留归档时原文。 [Spec Kit 提示词](prompts/speckit-prompt.md)
- 关联文档站规格与导航契约。 [文档站框架规格](../../../docs/001-docs-site-framework/spec.md) · [站点导航契约](../../../docs/001-docs-site-framework/contracts/site-navigation.md)
