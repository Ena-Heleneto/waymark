# 契约 3：动态 MDC 树形文档包与跨 Spec 协同契约（里程碑 M3）

**Applies to**: `packages/skills/docs/`、`packages/skills/src/**`、`packages/skills/build/docs/vite-plugin-docs/`、`packages/skills/build/core/vite-plugin-skill/`，以及关联规格 `specs/skills/005-skills-acp-test-engine`（`P007` 承接构建插件实现）与 `specs/docs/001-docs-site-framework`（站点消费端）

---

## 1. 动态递归树形输出映射契约

不固定文档文件名，按三层 `docs/` 目录动态递归扫描全部普通文件，并保持相对目录结构输出至 `dist/docs/`：

| 来源目录（递归扫描）                           | 纳入条件                                                              | 构建输出路径                            | `apps/docs` 访问路径样例                                               |
| ---------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------- |
| `packages/skills/docs/<rel>`                   | 必选目录（且至少含 1 份包含 `__SKILLS_INSTALL_URL__` 占位符的 `.md`） | `dist/docs/<rel>`                       | `/skills`（`index.md`）、`/skills/<rel>`                               |
| `packages/skills/src/<dir>/docs/<rel>`         | 当前构建模式下该集合 `enabled` 为真且 `docs/` 存在非空                | `dist/docs/<packageName>/<rel>`         | `/skills/<packageName>`、`/skills/<packageName>/<rel>`                 |
| `packages/skills/src/<dir>/<skill>/docs/<rel>` | 当前构建模式下所属集合与该技能均 `enabled` 为真且 `docs/` 存在非空    | `dist/docs/<packageName>/<skill>/<rel>` | `/skills/<packageName>/<skill>`、`/skills/<packageName>/<skill>/<rel>` |

说明：

- 原临时文件 `packages/skills/build/docs/vite-plugin-docs/guide.source.md` 废弃删除。
- 原硬编码 `placeholderDocuments` 映射废弃删除。
- 替换 `__SKILLS_INSTALL_URL__` 使用同次构建 `core/download-base.txt` 交付的 HTTPS 下载根拼接 `/install.sh`（单引号按 Bash 字面量转义）；对全部扫描到的 `.md` 文件执行占位符替换；若下载根缺失、包级 `docs/` 缺失或包级 `docs/` 中未出现 `__SKILLS_INSTALL_URL__`，构建必须失败并保留旧产物。
- `development`、`production` 与 `release` 模式执行**完全一致**的 `vite-plugin-docs` 扫描与输出逻辑，仅按当前构建模式对应的集合与技能启用状态过滤；包根 `packages/skills/README.md` 保持普通包说明定位，不参与文档站首屏构建。

---

## 2. 启用过滤、安全校验、静默跳过与归档隔离契约

- **启用过滤**：文档扫描复用 `scanCollections(mode, ...)` 与 `scanSkills(mode, ...)` 口径，确保 `development` / `release` / `production` 各模式的文档清单与技能清单严格一致。
- **缺失或空目录静默跳过**：已启用集合或已启用技能目录下若无 `docs/` 目录或 `docs/` 为空，直接跳过，不抛错、不输出警告日志。
- **符号链接与路径冲突门禁**：各级 `docs/` 目录内禁止出现符号链接（由 `assertNoSymlinks` 校验并在清理旧输出前报错）；若不同来源映射到同一个 `dist/docs/<path>` 输出路径，构建必须报错阻断。
- **安装归档隔离（保留技能 `README.md`）**：`vite-plugin-skill` 将技能目录复制到 `core/payload/skill/<collection>/<skill>` 时，必须过滤排除技能目录下的 `docs/` 目录及其全部子路径，同时**完整保留**技能目录自身的 `README.md`、`SKILL.md`、`references/`、`assets/`、`scripts/`（与 005 排除 `tests/` 目录保持对称）。

---

## 3. MDC 语法与组件复用契约

- 首批 MDC 文档源涵盖包级 `packages/skills/docs/`、集合级 `packages/skills/src/coding/docs/` 以及 `coding` 下四项领域技能（`ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling`、`shell-conventions`）各自的 `docs/` 目录；每份 Markdown/MDC 文档均包含有效 YAML frontmatter（至少含 `title`，首屏含 `description`）。
- **组件复用原则**：
  1. 优先直接使用 Nuxt UI 现有组件作为 MDC 组件标签（Nuxt UI 已存在对应组件时，不在 `apps/docs` 中重复编写包装组件）；
  2. 仅当 Nuxt UI 未提供所需文档展示组件时，在 `apps/docs` 中同步开发对应的 MDC 内容组件。

---

## 4. 与 `specs/docs/001-docs-site-framework` 的跨规格暂停与回流契约

当里程碑 M3 完成 `packages/skills` 侧文档包生产、自动化测试与契约核验，推进到以下依赖站点消费端的节点时，**必须暂停本规格**：

1. 切换至 `specs/docs/001-docs-site-framework` 处理相关站点需求：
   - 同步更新其旧 US5 / FR-010 中“按集合配置字段读取、缺失告警”的旧假设，对齐本契约的“按 `enabled` 过滤动态递归扫描 `docs/`、缺失静默跳过”；
   - 完成其 Phase 5（两级树形侧栏、集合页真实渲染、`/skills/[collection]/[skill]` 详情页与 404）及 Phase 7（正式 `@foundry/skills` 文档包消费接入）；
   - 在 `apps/docs` 中验证 Nuxt UI 现有 MDC 组件渲染，并同步补齐 Nuxt UI 未覆盖的自定义 MDC 内容组件。
2. 文档站侧验收完成后，回流至本规格 `004-skills-refine-installer-docs`，完成 M3 最终端到端联调验收与关闭。
