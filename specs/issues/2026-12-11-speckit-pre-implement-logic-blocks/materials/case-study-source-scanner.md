# 参考资料：2026-12-11 `005` 扫描器与安全校验拆分案例及 Spec Kit 切入点

## 1. 真实案例还原（`005-skills-acp-test-engine`）

### 演进过程

1. **初始单体写入（返工点 1）**：
   - 在 `005` 前置重构阶段编写统一扫描器 `use-source-scanner.ts` 时，直接按 `tasks.md` 一次性生成 350+ 行代码，把集合扫描、技能扫描、两级测试扫描、目录名安全校验、软链接递归检查、大小写重名检查与 `verify.ts` 品牌导入全部塞进同一个组合式函数。
   - 结果：单文件过于臃肿，难以逐步审阅，随即清空重写。
2. **过度拆分子函数（返工点 2）**：
   - 改为逐步编写“第 1 步：扫描已启用集合”时，又在主流程外围拆出了 3 个仅调用 1 次的微小辅助函数（`assertDirectoryName`、`isCollectionEnabled`、`readCollection`）。
   - 结果：由此沉淀了客观的局部编码规范 `packages/skills/src/coding/ts-conventions/references/structure/avoid-single-use-helpers.md`（禁止一次性微小辅助函数），将集合扫描精简至 56 行、1 个主函数。
3. **跨关注点混写（核心痛点）**：
   - 推进到“第 2 步：扫描已启用技能”时，路径穿越检查（`assertDirectoryName`）、递归禁软链接（`assertNoSymlinks`）与跨集合大小写重名检查被直接写进了 `scanEnabledSkills()` 中。
   - 纠偏拆分后的结构：
     - `packages/skills/build/utils/use-source-scanner.ts`（72 行）：只做纯发现（`scanEnabledCollections`、`scanEnabledSkills`）；
     - `packages/skills/build/utils/assert-source-security.ts`（67 行）：只做纯安全断言（目录名安全、禁软链接、大小写重名冲突）。

### 结论提炼

| 问题类型 | 适用治理手段 | 原因 |
| --- | --- | --- |
| 注释格式、单行对象字面量、外部纯净、禁一次性小函数 | 编码 Skill（`ts-conventions`） | 存在客观可机械判定的语法/局部结构判准 |
| 如何将一段业务/工程需求切分为若干逻辑块（如发现 vs 安全校验 vs 契约校验） | Spec Kit 实施前「逻辑块定位与确认」流程 | 依赖具体数据流与变化原因，无法在 `plan` 过早猜死，也无法写进通用语言 Skill |

---

## 2. 相关编码规范边界参考

以下 4 份位于 `packages/skills/src/coding/ts-conventions/references/structure/` 的规则文件共同定义了局部代码组织红线，新流程设计的“逻辑块拆分”应与之配合而非冲突：

- `avoid-single-use-helpers.md`：同一职责内仅调用 1 次的简短逻辑禁止拆碎为独立函数；
- `wrapper-file-purity.md`：单主导出文件（`export default` 或单一 `export function`）外部零私有运行时声明；
- `compact-object-literal.md`：组合式函数返回对象与扁平对象字面量单行紧凑写法；
- `inline-object-type-layout.md`：嵌套内联对象类型单行紧凑写法。

---

## 3. 现有 Spec Kit 流程扩展点摘录

当前仓库中 `.agents/skills/speckit-implement/SKILL.md` 已原生包含 `Pre-Execution Checks` 扩展钩子机制：

- 读取项目根目录 `.specify/extensions.yml` 中的 `hooks.before_implement`；
- 支持按 `enabled`（默认启用）与 `optional: false`（强制前置钩子）触发前置命令（例如 `/speckit-<name>`）；
- 同时 `.specify/templates/tasks-template.md` 与 `.specify/templates/plan-template.md` 为本仓库本地维护的模板，可直接同步治理条款。

此外，仓库既有规格 `specs/skills/20261029-speckit-workflow-foundation/` 已系统梳理过协作模式与工作流基线（参见 `collaboration-modes-spec-prompt.md` 与 `spec.md`），后续设计本 Issue 方案时应先对照该规格保持术语与协作治理风格一致。
