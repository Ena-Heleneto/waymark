# Phase 1 Data Model: 技能效果对照组 ACP 测试引擎

**Feature**: `specs/skills/005-skills-acp-test-engine` | **Date**: 2026-12-10

本文档定义 `dist/test/` 构建清单、测试用例实体、对照组运行态、4 状态规则效果分类与最终汇总档案的数据模型及校验约束。

## 1. 测试用例定义（`TestCaseDescriptor`）

每个测试用例对应源码中的 `<scopeDir>/tests/<case-name>/` 目录，并在构建期汇总进 `dist/test/manifest.json`。

| 字段            | 类型                      | 必填 | 约束与说明                                                                                                                |
| --------------- | ------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------- |
| `id`            | `string`                  | 是   | 全局唯一标识：单技能用例为 `<collection>/<skill>/<case-name>`；集合级用例为 `<collection>/<case-name>`                    |
| `scope`         | `'skill' \| 'collection'` | 是   | 测试作用域：单技能级或集合级                                                                                              |
| `collection`    | `string`                  | 是   | 所属集合 `packageName`（符合标识符正则 `^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$`）                                              |
| `skill`         | `string \| null`          | 是   | 单技能用例为技能目录名；集合级用例为 `null`                                                                               |
| `name`          | `string`                  | 是   | 用例目录名 `<case-name>`（符合目录名安全校验，禁止路径分隔符与软链接）                                                    |
| `type`          | `'trigger' \| 'rule'`     | 是   | 来自 `case.json`：`trigger` 为中性真实需求触发类，`rule` 为显式加载目标技能规则类                                         |
| `description`   | `string`                  | 否   | 用例简要说明，展示在汇总报告中                                                                                            |
| `timeoutMs`     | `number`                  | 否   | 单组会话超时覆盖值（正整数毫秒）；缺省时继承引擎默认 `180000`                                                             |
| `mountedSkills` | `string[]`                | 是   | `treatment` 组待挂载的技能键列表（格式 `<collection>/<skill>`）：单技能用例仅含目标技能；集合级用例为该集合全部已启用技能 |
| `caseDir`       | `string`                  | 是   | 相对 `dist/test/` 的用例产物目录（如 `cases/skills/coding/ts-conventions/rule-comments-and-wrapper`）                     |

### 源目录必备文件校验规则

- `case.json`：必须是普通 JSON 文件且声明合法的 `type`（`'trigger' | 'rule'`）。
- `prompt.txt`：必须是普通非空 UTF-8 文本文件。
- `workspace/`：必须是普通目录（可以为空目录，但不能是软链接）。
- `verify.ts`：必须是普通 TS 模块文件，使用 `defineHandleTest` 默认导出校验回调（构建至 `dist/test/` 时产出零外部依赖的纯 ESM `verify.mjs`）。

## 2. 构建清单（`TestManifest`, `dist/test/manifest.json`）

| 字段            | 类型                                                                | 说明                                                                                       |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `schemaVersion` | `1`                                                                 | 清单格式版本号                                                                             |
| `mode`          | `'development' \| 'production' \| 'release'`                        | 生成该测试包的 Vite 构建模式                                                               |
| `generatedAt`   | `string`                                                            | ISO 8601 构建时间戳                                                                        |
| `skills`        | `Record<string, { collection: string, name: string, dir: string }>` | 本次已启用技能的洁净快照索引（`dir` 相对 `dist/test/`，如 `skills/coding/ts-conventions`） |
| `cases`         | `TestCaseDescriptor[]`                                              | 按 `id` 字典序稳定排列的全部有效测试用例列表                                               |

## 3. 单组校验结果（`GroupVerifyResult`）

用例自带的 `verify.mjs` 仅面向最终工作区产物文件执行检查，返回以下结构：

| 字段     | 类型              | 必填 | 说明                    |
| -------- | ----------------- | ---- | ----------------------- |
| `checks` | `RuleCheckItem[]` | 是   | 至少 1 条原子规则检查项 |
| `notes`  | `string[]`        | 否   | 可选人工复核提示信息    |

### 规则检查项（`RuleCheckItem`）

| 字段     | 类型      | 必填 | 说明                                                                    |
| -------- | --------- | ---- | ----------------------------------------------------------------------- |
| `id`     | `string`  | 是   | 用例内唯一规则标识（用于精确配对 `baseline` 与 `treatment` 同名检查项） |
| `name`   | `string`  | 是   | 可读规则名称（中文简述）                                                |
| `passed` | `boolean` | 是   | 该条规则在当前组最终产物中是否通过                                      |
| `detail` | `string`  | 否   | 失败原因、违规行号或命中说明                                            |

## 4. 单组执行记录（`GroupRunRecord`）

| 字段               | 类型                                                                                     | 说明                                                                      |
| ------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `group`            | `'baseline' \| 'treatment'`                                                              | 实验分组                                                                  |
| `status`           | `'completed' \| 'timeout' \| 'driver_error' \| 'verify_error'`                           | 执行状态                                                                  |
| `mountedSkills`    | `string[]`                                                                               | 本组实际挂载进工作区 `.agents/skills/` 的技能列表（`baseline` 恒为 `[]`） |
| `durationMs`       | `number`                                                                                 | 本组 ACP 会话耗时（毫秒）                                                 |
| `stopReason`       | `string \| null`                                                                         | ACP `session/prompt` 返回的停止原因（如 `end_turn`、`cancelled`）         |
| `permissionEvents` | `{ total: number, approved: number, rejected: number }`                                  | 权限请求拦截统计                                                          |
| `error`            | `string \| null`                                                                         | 驱动异常、超时或校验脚本异常说明                                          |
| `verify`           | `GroupVerifyResult \| null`                                                              | 校验成功时的结果对象；发生异常时为 `null`                                 |
| `artifacts`        | `{ workspaceDir: string, traceFile: string, stderrLogFile: string, agentLogFile?: string, verifyFile: string }` | 相对本次运行目录 `<run-dir>` 的归档路径（默认 `agy` 驱动时独立写入 `agentLogFile`，避免与 `agent-stderr.log` 并发冲突） |

## 5. 4 状态规则对照效果（`RuleEffectOutcome`）

引擎按 `RuleCheckItem.id` 将同一用例的 `baseline` 与 `treatment` 逐条配对，归类为 4 种确定性状态（不采用百分比折算）：

| `baseline.passed` | `treatment.passed` | `effect` 枚举值    | 中文状态           | 是否导致退出码非 0 |
| ----------------- | ------------------ | ------------------ | ------------------ | ------------------ |
| `false`           | `true`             | `'improved'`       | 生效提升           | 否                 |
| `true`            | `true`             | `'unchanged_pass'` | 无差异（基线已过） | 否                 |
| `false`           | `false`            | `'ineffective'`    | 未生效             | 是                 |
| `true`            | `false`            | `'regressed'`      | 退化               | 是                 |

当任一组发生 `timeout`、`driver_error`、`verify_error` 或双组 `checks` ID 不匹配时，该用例标记为 `'error'` 并导致最终退出码非 0。

## 6. 单用例对照结果与整轮汇总档案（`RunSummary`, `results.json`）

```text
RunSummary
├── runId: string                      # 例：2026-12-10T13-20-00Z-a1b2
├── startedAt / finishedAt: string
├── driver: { command: string, args: string[] }
├── filters: { collection?: string, skill?: string, caseName?: string, type?: string, groups: ('baseline' | 'treatment')[] }
├── outputDir: string                  # 实际落盘路径（默认 <dist/test>/runs/<runId>）
├── totals: {
│     casesTotal: number,
│     casesPassed: number,
│     casesFailed: number,
│     casesErrored: number,
│     rulesImproved: number,
│     rulesUnchangedPass: number,
│     rulesIneffective: number,
│     rulesRegressed: number
│   }
├── exitCode: 0 | 1
└── cases: CaseComparisonRecord[]
      ├── descriptor: TestCaseDescriptor
      ├── verdict: 'pass' | 'fail' | 'error'
      ├── baseline?: GroupRunRecord
      ├── treatment?: GroupRunRecord
      └── ruleComparisons: {
            id: string,
            name: string,
            baselinePassed: boolean | null,
            treatmentPassed: boolean | null,
            effect: 'improved' | 'unchanged_pass' | 'ineffective' | 'regressed' | 'error',
            baselineDetail?: string,
            treatmentDetail?: string
          }[]
```

### 状态机与退出码不变量

- 单用例 `verdict === 'pass'` 当且仅当：
  - 所有请求执行的组状态均为 `'completed'`；
  - 双组对照模式下不存在任何 `effect === 'ineffective'` 或 `effect === 'regressed'` 或 `'error'`；
  - 单组调试模式（如 `--group treatment`）下该组全部检查项 `passed === true`。
- 整轮 `exitCode === 0` 当且仅当已筛选执行的用例数 > 0 且全部用例 `verdict === 'pass'`；否则 `exitCode === 1`。
- 任一用例失败、超时或报错均不阻断后续用例执行，且已执行的每组必须完成原始工作区与日志归档。
