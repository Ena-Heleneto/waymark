# Quickstart 验证指南：`@foundry/skills` 技能规范重构、一键安装与动态文档包

**Feature**: `004-skills-refine-installer-docs` | **Date**: 2026-12-10

本指南提供按里程碑（M1 / M2 / M3）独立复现与核验交付结果的端到端检查路径。具体接口与数据结构定义见 [data-model.md](data-model.md) 与 [contracts/](contracts/skill-structure.md)。

---

## 环境前置

- Node.js >= 22.20.0、pnpm 12、Bash 5.x、curl、tar、Python 3（及本地测试依赖已通过 `pnpm install` 安装）。
- 所有验证命令默认在仓库根目录执行；若在沙箱中 `pnpm` 不在 `PATH`，对应工具可通过工作区 `./node_modules/.bin/` 调用并如实记录环境差异。

---

## 里程碑 M1 验证：技能重构、规范化与注释规则修复

### 1. 目录与元数据核验

按 [contracts/skill-structure.md](contracts/skill-structure.md) 检查：

- `packages/skills/src/frontend/`、`packages/skills/src/coding/business-node-delivery/`、`packages/skills/src/coding/document-changed-symbols/` 已移除。
- `packages/skills/src/coding/` 下三项领域技能（`ts-conventions`、`nuxt-conventions`、`nuxt-ui-styling`）的 `SKILL.md` 均仅包含标准开放规范顶层字段（无 `destructive`），并以标准 Markdown 相对链接引用各自 `references/<topic>/` 下的独立规则文件（合计 9 份）。
- `packages/skills/src/coding/collection.config.ts`、`AGENTS.md` 与 `packages/skills/tests/distribution/` 中无旧集合/旧技能无效残留。

### 2. 自动化构建与检查

```bash
pnpm --filter @foundry/skills run build
pnpm --filter @foundry/skills run check-types
pnpm --filter @foundry/skills run lint
node --test packages/skills/tests/distribution/vite-plugin-skill.test.mjs
pnpm --filter @foundry/skills run test
```

**预期结果**：

- 构建退出码为 `0`，`vite-plugin-skill` 附件链接检查全部通过，`dist/core/payload/skill/coding/{ts-conventions,nuxt-conventions,nuxt-ui-styling}/` 各自包含 `SKILL.md` 与全部 `references/` 规则文件。
- ESLint 与类型检查 0 错误。

### 3. 规则有效性样例核验（SC-002）

准备覆盖以下形态的验证样例并依据 `ts-conventions` 进行编辑检查：

- 普通函数、组合式函数、`class`、Vue SFC `<script setup>`、类型定义、纯对象包装器、带复杂回调的包装器文件、测试文件。

**预期结果**：

- 全部改动「代码单元」正上方具备准确的多行中文 JSDoc（100% 覆盖）。
- 容器壳上方、函数体/代码块内部、对象/类型内部均无过程性行注释或局部变量注释（违规数为 0）。
- 实际业务代码中无工具指令注释（测试文件按需允许）；默认导出包装器文件外部无变量/函数/泛型声明；对象内无复杂内联回调。

---

## 里程碑 M2 验证：`curl` 一键管道安装与参数透传

### 1. 构建与语法检查

```bash
pnpm --filter @foundry/skills run build
bash -n packages/skills/dist/core/install.sh
```

**预期结果**：

- `dist/core/install.sh` 经 `minifyShellScript` 压缩后通过 `bash -n`，且保留 `main "$@"` 整体封装结构。

### 2. 管道安装自动化测试

```bash
node --test packages/skills/tests/distribution/piped-installer.test.mjs
node --test packages/skills/tests/distribution/vite-plugin-skill.test.mjs
```

对照 [contracts/piped-installer.md](contracts/piped-installer.md) 核验 6 类端到端场景：

1. **默认管道安装**：通过标准输入喂入安装脚本（`bash < install.sh`），成功将 `nuxt-conventions` 落盘到目标项目 `.agents/skills/`。
2. **参数透传**：通过 `bash -s -- -v <version> --no-mount --hidden`（及 `--version <version>` / `--version=<version>` 与乱序组合）透传参数，对应版本与选项均生效。
3. **帮助输出**：通过 `bash -s -- --help` 与 `bash -s -- -h` 输出清晰用法并以退出码 `0` 结束。
4. **有效参数过滤**：透传未知选项（如 `-x`、`--unknown`）、裸位置参数或缺值 `--version`/`-v` 时，均被静默过滤忽略并回退 `latest`，不误判版本号也不报错阻断。
5. **同名覆盖升级**：目标 `.agents/skills/` 预置旧版同名 `nuxt-conventions` 与无关技能 `custom-local-skill`；重复执行安装后，同名技能更新为新版，`custom-local-skill` 完好保留。
6. **截断流防护**：仅向 `bash` 喂入截断后的前半段脚本流，目标项目无任何文件改动。

---

## 里程碑 M3 验证：动态 MDC 文档包构建与跨 Spec 联调

### 1. 文档包构建与隔离验证（暂停前）

```bash
pnpm --filter @foundry/skills run build
node --test packages/skills/tests/distribution/vite-plugin-skill.test.mjs
```

对照 [contracts/docs-package.md](contracts/docs-package.md) 核验：

- `packages/skills/dist/docs/` 动态递归输出 `packages/skills/docs/` 下的全部文档，`__SKILLS_INSTALL_URL__` 已替换为同次构建的实际 HTTPS 安装地址且无占位符残留。
- `packages/skills/dist/docs/coding/...` 与 `packages/skills/dist/docs/coding/{ts-conventions,nuxt-conventions,nuxt-ui-styling,shell-conventions}/...` 按启用状态动态递归生成；禁用集合/技能不生成；已启用但缺少 `docs/` 或 `docs/` 为空的项静默跳过且无告警日志。
- 解压或列出 `packages/skills/dist/core/payload.gz`，确认技能目录完整保留自身 `README.md` 且均不含 `docs/` 目录。

### 2. 跨 Spec 暂停与回流联调（衔接 `001-docs-site-framework`）

1. 完成上述 M3 生产端核验后，暂停本规格并切换至 `specs/docs/001-docs-site-framework`，完成站点侧树形侧栏、集合页/详情页渲染、Nuxt UI 组件复用与缺失 MDC 组件补充及旧 US5 契约更新。
2. 回流后在仓库执行文档站联调验证：

```bash
pnpm --filter @foundry/skills run build
pnpm --filter ./apps/docs run build
```

**预期结果**：

- 文档站成功索引 `@foundry/skills/dist/docs`，`/skills`、`/skills/coding`、`/skills/coding/ts-conventions`、`/skills/coding/nuxt-conventions`、`/skills/coding/nuxt-ui-styling` 页面及 MDC 组件渲染正常，未启用或未知路径返回 404。
