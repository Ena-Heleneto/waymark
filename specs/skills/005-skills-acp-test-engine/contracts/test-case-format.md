# Contract: 两级测试用例源码与产物结构契约

**Feature**: `specs/skills/005-skills-acp-test-engine` | **Version**: 1.0

本契约定义 `@foundry/skills` 源码树中两级 `tests/` 目录的组织规范、单用例必备文件接口，以及构建输出 `dist/test/` 与 `dist/core/` 之间的隔离边界。

## 1. 源码目录层级（两级并存）

```text
packages/skills/src/
└── <collection>/
    ├── collection.config.ts
    ├── tests/                               # [可选] 集合级测试用例目录
    │   └── <case-name>/
    │       ├── case.json                    # [必选] 用例元数据
    │       ├── prompt.txt                   # [必选] 发送给 ACP 会话的任务提示词
    │       ├── workspace/                   # [必选] 初始夹具目录（复制到隔离 cwd）
    │       └── verify.mjs                   # [必选] 最终产物自动校验脚本
    └── <skill>/
        ├── SKILL.md
        ├── references/                      # [可选] 技能规则文件
        └── tests/                           # [可选] 单技能级测试用例目录
            └── <case-name>/
                ├── case.json
                ├── prompt.txt
                ├── workspace/
                └── verify.mjs
```

### 扫描与静默跳过规则

1. 仅扫描当前 Vite 构建模式下**已启用集合**及其下**已启用技能**的 `tests/` 目录；未启用集合或未启用技能下的 `tests/` 一律忽略。若某个已启用集合在当前模式下没有任何已启用技能（`mountedSkills` 为空），其集合级 `tests/` 亦静默跳过，避免 `treatment` 退化为零技能空白组。
2. 已启用集合或已启用技能不存在 `tests/` 目录、或 `tests/` 目录为空时，构建静默跳过（0 报错、0 告警）。
3. `tests/` 下仅将普通子目录识别为用例 `<case-name>`；若发现用例目录内存在软链接或缺少必选文件（`case.json`、`prompt.txt`、`workspace/`、`verify.mjs`），构建阶段直接报错终止，避免静默漏测。
4. `dist/core/` 技能安装归档构建 MUST 彻底排除所有技能目录下的 `tests/` 目录；`dist/core/payload.gz` 中不允许出现任何 `tests/` 路径。

## 2. `case.json` 格式契约

```json
{
  "type": "rule",
  "description": "显式加载 ts-conventions，校验 TSDoc 注释位置与函数块内零行注释",
  "timeoutMs": 180000
}
```

- `type`（必选）：枚举值 `'trigger'` 或 `'rule'`。
  - `'trigger'`：触发类用例，`prompt.txt` 必须为真实中性业务需求，禁止出现目标技能名称或直接复述技能规则条文。
  - `'rule'`：规则类用例，`prompt.txt` 可显式要求智能体在编码前先阅读并遵守目标技能（或目标集合技能）规范。
- `description`（可选）：单行中文说明，供汇总报告展示。
- `timeoutMs`（可选）：正整数毫秒，覆盖全局默认超时（180000ms）。

## 3. `verify.mjs` 产物自动校验接口契约

`verify.mjs` 为标准 ESM 模块，仅可依赖 Node.js 内置模块（`node:fs/promises`、`node:path` 等），默认导出异步或同步校验函数：

```js
/**
 * 仅检查最终工作区产物文件，返回原子规则检查列表。
 *
 * @param {{
 *   workspaceDir: string,
 *   group: 'baseline' | 'treatment',
 *   caseMeta: {
 *     id: string,
 *     scope: 'skill' | 'collection',
 *     collection: string,
 *     skill: string | null,
 *     name: string,
 *     type: 'trigger' | 'rule',
 *   }
 * }} context 当前测试组上下文信息。
 * @returns {Promise<{
 *   checks: Array<{ id: string, name: string, passed: boolean, detail?: string }>,
 *   notes?: string[]
 * }>} 原子规则检查结果与可选人工复核说明。
 */
export default async function verify({ workspaceDir }) {
  return {
    checks: [
      { id: 'example-rule', name: '示例规则说明', passed: true, detail: '符合预期' },
    ],
  }
}
```

### 校验函数约束

1. **只读产物**：校验函数不得修改被测工作区产物，不得发起外部网络请求或调用 AI 模型。
2. **对称稳定 ID**：同一用例在 `baseline` 与 `treatment` 上必须返回相同的 `checks[].id` 集合，确保引擎可准确生成 4 状态效果对照表。
3. **有效非空**：`checks` 必须为非空数组，每项必须提供非空字符串 `id`、`name` 与布尔值 `passed`；否则引擎将该组标记为 `verify_error` 并保留原始产物供人工复核。

## 4. `dist/test/` 构建产物布局契约

```text
packages/skills/dist/test/
├── run.mjs
├── manifest.json
├── runtime/
│   ├── acp-client.mjs
│   ├── report.mjs
│   └── workspace.mjs
├── skills/
│   └── <collection>/<skill>/...             # 洁净技能快照（已排除 tests/ 与顶层 README.md）
└── cases/
    ├── collections/<collection>/<case-name>/
    │   ├── case.json
    │   ├── prompt.txt
    │   ├── workspace/
    │   └── verify.mjs
    └── skills/<collection>/<skill>/<case-name>/
        ├── case.json
        ├── prompt.txt
        ├── workspace/
        └── verify.mjs
```
