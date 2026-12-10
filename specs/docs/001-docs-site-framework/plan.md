# Implementation Plan: Agent Foundry 文档站框架

**Branch**: `feature/init` | **Date**: 2026-11-26 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/docs/001-docs-site-framework/spec.md`

## Summary

现有 `apps/docs` Nuxt Content 文档站已具备五个模块入口、默认布局、样例文档包和桌面全局导航。按用户安排先完成首页的 SSR 静态章节和两个独立的客户端 Three.js 模型，再补齐手机菜单并验收整站导航。随后填充样例技能、Spec Kit 栏目及两类占位文档。正式集合说明依赖 `packages/skills` 的 `dist/docs`，Figma 转换已独立验收。

## Technical Context

**Language/Version**: TypeScript / Vue 3，沿用仓库 Node.js `>=22.20.0`、pnpm 12 与 ESM。

**Primary Dependencies**: 复用 `apps/docs` 的 Nuxt、Nuxt Content、UnoCSS 和已完成共存验收的 Nuxt UI。Three.js 在首页静态章节就绪后验证客户端渲染边界，验证通过后接入模型。 [Nuxt UI 实际验收](implementation/T001.md#实际验收)

**Storage**: 页面占位内容位于各自的模板。技能目录和文档由来源包构建，`apps/docs` 通过依赖安装文档包，Nuxt Content 扫描后供路由和导航查询。正式集合说明来自技能包的 `dist/docs`。

**Testing**: 使用 `pnpm --filter ./apps/docs run lint`、`pnpm --filter ./apps/docs run check-types` 和 `pnpm --filter ./apps/docs run build`。在桌面和手机先验收首页的两章内容与 3D 回退，再验收整站导航、直达、刷新和 404。手机全局菜单接通后补验模型失败时的手机文档入口。浏览器用例沿用验收指南。 [验收指南](quickstart.md)

**Target Platform**: Nuxt 文档站支持的现代桌面与手机浏览器；Node 构建环境符合仓库引擎要求。

**Project Type**: 现有 monorepo 中的 Nuxt Web 应用，源码位于 `apps/docs/`。

**Performance Goals**: 沿用规格 SC-001 至 SC-007；首屏文本、品牌与导航不依赖 3D 成功加载，模型失败不阻断阅读和链接操作。

**Constraints**: 保留 SSR 路由和现有文档地址，未知地址返回 404。Three.js/WebGL 仅在客户端运行，静态回退保留正文。正式集合说明使用真实并通过发布流程验收的 `dist/docs`。Figma 复用时重新核对原型、目标文件编辑权限及代表性批次结果。

**Scale/Scope**: 5 个模块、1 套默认布局、至少 2 个样例集合且每集合至少 1 个技能。Figma 全量覆盖实际原型的 15 个视图及相应视口和状态，共 165 块画板。 [全量验收](analysis/figma-conversion.md#t020-全量转换)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- **职责与产物**：本 Plan 记录方案、顺序与依赖，工程任务由 `tasks.md` 跟踪。闭环详情见 [mvu.md](mvu.md)。
- **闭环与技术前置**：复用 Nuxt UI 与 UnoCSS 的共存验收，在骨架阶段核对显式页面与既有 Nuxt Content 通配路由的匹配、刷新和 404。Three.js 的首次接入及 WebGL、资源失败在模型接入前验证。技能说明跨包输入须先用真实产物核对元数据和文件布局。
- **最小充分验证**：构建、lint、类型检查之外，规划浏览器流程验证桌面/手机操作、直达刷新、404 和强制模型失败；Figma 另按代表性批次、全量批次留证。通过。
- **范围控制与协作**：不改技能包未完成构建插件、不导入紧急版技能正文；不以 Figma 或 `dist/docs` 缺失冻结可独立交付的框架。通过。
- **结构复杂度**：沿用 `apps/docs` 单一 Nuxt 应用、Content 数据与现有工作区，不增服务、数据库或管理状态系统。通过，无例外。

## 推荐实施顺序与依赖

2026-11-30 确认先搭可复用骨架。已验收五个模块的入口、默认布局、样例文档包和桌面导航。2026-12-01 用户选择优先推进首页，接着补齐手机菜单与整站导航验收。

1. **填充首页章节。** 先验收 Skills、MCP 两个全屏章节的包名、占位正文和静态替代。随后以最小场景验证 Three.js 的客户端隔离，分别触发 WebGL 不可用及资源加载失败，检查错误捕获和资源释放。验证通过后沿用场景组件接入独立模型，逐章注入失败并核对正文、静态替代及另一章。
2. **补齐手机全局菜单并验收整站导航。** 以五个模块及兼容安装指南逐项直达和刷新、菜单互访回首页、样例集合可达及未知文档 404 验收 US1。同时核对模型失败时桌面和手机均可通过全局菜单访问文档，完成首页联验。
3. **填充技能样例内容。** 沿用路由和布局，先在共享样例上做集合说明区域及技能详情，再接侧栏两级目录，在桌面和手机核对两处入口、选中态、有效地址和 404。此阶段的展示范围为样例集合与技能。
4. **填充栏目和两类占位文档。** 在 Spec Kit 协作模块接两份可替换示例，使选中项、地址和正文同步。在 `/mcp`、`/development` 骨架内填入各自的标题和说明，验收切换、直达及刷新。
5. **接入已验收的正式集合说明。** 样例集合页完成且技能包提供可安装的真实文档产物后，核对包依赖、文档入口、元数据和文件布局。用 Nuxt Content 扫描所装文档包，再核对省略、`true`、指定文件、`false` 与缺文件五类生产端输入。缺文件仅影响对应集合，并产生可定位的告警。
6. **执行整体验收和清理。** 按验收指南执行 docs workspace 检查及适用的桌面和手机用例，记录通过、失败、未执行和缺前置的实际结果。最后核对开发过程中的临时产物及有效引用。 [验收指南](quickstart.md)

首页静态章节复用现有默认布局和根路由。Three.js 验证通过后接入模型，手机全局菜单就绪后完成首页导航联验。整站导航验收通过后，技能、栏目与占位文档可按文件隔离推进。正式集合说明可在样例集合页和已验收产物就绪后独立接入。

Figma 转换的代表性和全量批次已验收，方法已写入规格。复用时沿用原型和目标文件权限核对、代表性先行、全量完成留证的顺序。 [转换方法](spec.md#转换方法复用)

首页模型加载属于异步状态流：具体边界与低门槛说明见同目录 [diagrams.md](diagrams.md)。三维前置验证与实现任务须按实际代码位置同步该图。

## Project Structure

### Documentation (this feature)

```text
specs/docs/001-docs-site-framework/
├── spec.md
├── plan.md
├── mvu.md
├── research.md
├── data-model.md
├── diagrams.md
├── quickstart.md
├── contracts/
│   └── site-navigation.md
├── analysis/spec-analysis/README.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/docs/
├── app/
│   ├── components/       # 全局导航、技能目录、首页章节/模型
│   ├── layouts/          # default.vue
│   └── pages/            # 模块入口、集合/详情与兼容路径
├── content/              # 文档正文及可替换占位内容
├── content.config.ts     # 内容集合定义及未来 docs 产物输入
├── nuxt.config.ts        # Nuxt UI 配置与应用模块
└── package.json          # 经核实后声明新增依赖
```

**Structure Decision**: 保持现有单一 `apps/docs` Nuxt 应用和 `app/`、`content/` 目录组织。默认布局使用 Nuxt UI 的页面布局组件。业务组件按用途放在 `app/components/` 子目录，路径各段采用小写连字符。模板标签由目录和文件名拼接，交由 Nuxt 自动导入。页面和数据继续由该应用承载。

## Complexity Tracking

无宪章例外。
