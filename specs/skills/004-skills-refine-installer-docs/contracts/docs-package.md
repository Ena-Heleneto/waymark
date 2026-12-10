# 契约 3：动态 MDC 树形文档包与跨 Spec 协同契约（里程碑 M3）

**Applies to**: `packages/skills/README.md`、`packages/skills/src/**`、`packages/skills/build/docs/vite-plugin-docs/`、`packages/skills/build/core/vite-plugin-skill/`，以及关联规格 `specs/docs/001-docs-site-framework`

---

## 1. 树形输出映射契约

| 来源文件                                      | 纳入条件                                                  | 构建输出路径                         | `apps/docs` 访问路径            |
| --------------------------------------------- | --------------------------------------------------------- | ------------------------------------ | ------------------------------- |
| `packages/skills/README.md`                   | 必选（且须包含 `__SKILLS_INSTALL_URL__` 占位符）          | `dist/docs/index.md`                 | `/skills`                       |
| `packages/skills/src/<dir>/README.md`         | 当前构建模式下该集合 `enabled` 为真且文件存在             | `dist/docs/<packageName>/index.md`   | `/skills/<packageName>`         |
| `packages/skills/src/<dir>/<skill>/README.md` | 当前构建模式下所属集合与该技能均 `enabled` 为真且文件存在 | `dist/docs/<packageName>/<skill>.md` | `/skills/<packageName>/<skill>` |

说明：

- 原临时文件 `packages/skills/build/docs/vite-plugin-docs/guide.source.md` 废弃删除。
- 原硬编码 `placeholderDocuments` 映射废弃删除。
- 替换 `__SKILLS_INSTALL_URL__` 使用同次构建 `core/download-base.txt` 交付的 HTTPS 下载根拼接 `/install.sh`（单引号按 Bash 字面量转义）；若下载根缺失或首屏源缺少占位符，构建必须失败。

---

## 2. 启用过滤、静默跳过与归档隔离契约

- **启用过滤**：文档扫描复用 `scanCollections(mode, ...)` 与 `scanSkills(mode, ...)` 口径，确保 `development` / `release` / `production` 各模式的文档清单与技能清单严格一致。
- **缺失静默跳过**：已启用集合或已启用技能目录下若无 `README.md`，直接跳过该文档输出，不抛错、不输出警告日志。
- **安装归档隔离**：`vite-plugin-skill` 将技能目录复制到 `core/payload/skill/<collection>/<skill>` 时，必须过滤排除技能目录根下的 `README.md`，保证 `core/payload.gz` 与目标项目 `.agents/skills/` 中均不出现文档站专用 `README.md`。
- **Release 根说明一致性**：因 `vite-plugin-skill` 在构建插件链中先于 `vite-plugin-curl` 执行，不再由 `vite-plugin-skill` 静态复制原始 `README.md`；改由排在最后且持有 `core/download-base.txt` 的 `vite-plugin-docs` 在 `release` 模式下同步输出已完成 `__SKILLS_INSTALL_URL__` 替换的 `dist/docs/README.md`（仍由 `apps/docs/content.config.ts` 排除，避免交付含原始占位符的包元信息文件）。

---

## 3. MDC 语法与组件复用契约

- `packages/skills/README.md`、`packages/skills/src/coding/README.md` 以及 `packages/skills/src/coding/{ts-conventions,nuxt-conventions,nuxt-ui-styling}/README.md` 均包含有效 YAML frontmatter（至少含 `title`，首屏含 `description`）并使用 MDC 语法编写。
- **组件复用原则**：
  1. 优先直接使用 Nuxt UI 现有组件作为 MDC 组件标签（Nuxt UI 已存在对应组件时，不在 `apps/docs` 中重复编写包装组件）；
  2. 仅当 Nuxt UI 未提供所需文档展示组件时，在 `apps/docs` 中同步开发对应的 MDC 内容组件。

---

## 4. 与 `specs/docs/001-docs-site-framework` 的跨规格暂停与回流契约

当里程碑 M3 完成 `packages/skills` 侧文档包生产、自动化测试与契约核验，推进到以下依赖站点消费端的节点时，**必须暂停本规格**：

1. 切换至 `specs/docs/001-docs-site-framework` 处理相关站点需求：
   - 同步更新其旧 US5 / FR-010 中“按集合配置字段读取、缺失告警”的旧假设，对齐本契约的“按 `enabled` 过滤动态扫描 `README.md`、缺失静默跳过”；
   - 完成其 Phase 5（两级树形侧栏、集合页真实渲染、`/skills/[collection]/[skill]` 详情页与 404）及 Phase 7（正式 `@foundry/skills` 文档包消费接入）；
   - 在 `apps/docs` 中验证 Nuxt UI 现有 MDC 组件渲染，并同步补齐 Nuxt UI 未覆盖的自定义 MDC 内容组件。
2. 文档站侧验收完成后，回流至本规格 `004-skills-refine-installer-docs`，完成 M3 最终端到端联调验收与关闭。
