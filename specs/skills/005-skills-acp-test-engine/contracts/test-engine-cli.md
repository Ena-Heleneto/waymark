# Contract: ACP 测试驱动引擎 CLI 与运行档案契约

**Feature**: `specs/skills/005-skills-acp-test-engine` | **Version**: 1.0

本契约定义独立可执行测试包入口 `dist/test/run.mjs` 的命令行参数、ACP 协议交互流程、权限与超时边界、退出码语义及运行档案目录格式。

## 1. CLI 调用入口与参数

```bash
node packages/skills/dist/test/run.mjs [options]
```

| 参数                                  | 类型               | 默认值                      | 说明                                                                                          |
| ------------------------------------- | ------------------ | --------------------------- | --------------------------------------------------------------------------------------------- |
| `--collection <name>`                 | `string`           | 全量                        | 仅运行指定集合（含该集合级与下属技能级用例）                                                  |
| `--skill <name>`                      | `string`           | 全量                        | 仅运行指定技能的用例（可与 `--collection` 组合）                                              |
| `--case <name>`                       | `string`           | 全量                        | 按用例目录名或完整 `id` 精准筛选                                                              |
| `--type <trigger\|rule>`              | `string`           | 全量                        | 仅运行触发类或规则类用例                                                                      |
| `--group <both\|baseline\|treatment>` | `string`           | `both`                      | 默认执行双组对照；支持单组排错                                                                |
| `--out <dir>`                         | `string`           | `<dist/test>/runs/<run-id>` | 自定义运行档案与报告归档目录                                                                  |
| `--timeout <ms>`                      | `number`           | `180000`                    | 单组 ACP 会话超时毫秒数（用例 `case.json` 可单独覆盖）                                        |
| `--driver-cmd <bin>`                  | `string`           | `agy`                       | 指定 ACP 驱动可执行命令（用于切换其他兼容 ACP 的智能体或离线 mock 驱动）                      |
| `--driver-arg <arg>`                  | `string`（可重复） | （见下）                    | 传给自定义 `--driver-cmd` 的参数；未指定且 `--driver-cmd` 为默认 `agy` 时使用内置安全隔离参数 |
| `--list`                              | `boolean`          | `false`                     | 仅列出筛选匹配的用例清单并退出（返回 0），不启动 ACP                                          |
| `--help`, `-h`                        | `boolean`          | `false`                     | 输出帮助说明并退出（返回 0）                                                                  |

### 默认 `agy` 驱动启动参数

当未显式覆盖 `--driver-cmd` 且未提供自定义 `--driver-arg` 时，引擎自动组装（`<groupAgentLogPath>` 指向独立文件 `<outputDir>/<safe-case-id>/<group>/agent.log`，避免与 `agent-stderr.log` 并发写入冲突）：

```text
agy acp --stdio --include-default-customizations=false --sandbox --log-file <groupAgentLogPath>
```

## 2. ACP 协议交互契约（标准 ACP v1 over stdio）

引擎为每组实验启动独立 ACP 子进程并顺序执行以下 JSON-RPC 2.0（NDJSON）流程：

1. **握手 `initialize`**：
   - 发送 `{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":1,"clientCapabilities":{},"clientInfo":{"name":"foundry-skills-test-engine","version":"1.0.0"}}}`。
   - 校验返回结果包含兼容的 `protocolVersion`。
2. **创建会话 `session/new`**：
   - 发送 `{"jsonrpc":"2.0","id":2,"method":"session/new","params":{"cwd":"<isolatedTempWorkspaceDir>","mcpServers":[]}}`。
   - 读取返回的 `sessionId`。
3. **下发任务 `session/prompt`**：
   - 发送 `{"jsonrpc":"2.0","id":3,"method":"session/prompt","params":{"sessionId":"<sessionId>","prompt":[{"type":"text","text":"<prompt.txt>"}]}}`。
   - 期间持续接收并记录 `session/update` 通知至 `acp-trace.jsonl`。
4. **处理权限回调 `session/request_permission`**：
   - 校验 `params.toolCall` 中涉及的写入路径是否全部严格位于 `<isolatedTempWorkspaceDir>` 之内；
   - 合法工作区内操作：选择首个 `allow_once`（次选 `allow_always`）选项返回 `{"outcome":{"outcome":"selected","optionId":"..."}}`；
   - 越界写入操作：选择首个 `reject_once`（次选 `reject_always`）选项返回（无拒绝项则返回 `{"outcome":{"outcome":"cancelled"}}`），并在轨迹日志中记录拒绝事件。
5. **超时与清理**：
   - 超过超时阈值时，先对所有挂起权限请求返回 `{"outcome":{"outcome":"cancelled"}}`，发送 `session/cancel` 通知，等待 1500ms 宽限期后依次 `SIGTERM` / `SIGKILL` 终止子进程树，确保 0 残留子进程。

## 3. 隔离工作区与归档档案结构

- **运行时隔离**：每组在 `os.tmpdir()` 下创建仓库外部的独立临时工作区并初始化空 `.git/` 标记，复制初始夹具；`baseline` 保持无 `.agents/skills/`，`treatment` 将目标技能快照复制到 `<tmp>/.agents/skills/<skill-name>/`。
- **运行后归档与校验顺序**：无论成功、失败或超时，均先将现场工作区快照（排除临时 `.git/` 标记，保留 `.agents/skills/` 以便人工核验挂载状态）、提示词与日志归档到输出目录（默认 `<dist/test>/runs/<run-id>/`，其中 `<safe-case-id>` 固定按 `descriptor.id.replaceAll('/', '__')` 生成），再对归档后的 `<group>/workspace/` 执行 `verify.mjs` 只读校验，最后清理系统临时目录：

```text
<outputDir>/
├── summary.md
├── results.json
└── <safe-case-id>/                          # 由 descriptor.id.replaceAll('/', '__') 生成
    ├── prompt.txt
    ├── baseline/
    │   ├── workspace/
    │   ├── acp-trace.jsonl
    │   ├── agent-stderr.log
    │   ├── agent.log                        # 仅默认 agy 驱动时由 --log-file 生成
    │   └── verify.json
    └── treatment/
        ├── workspace/
        ├── acp-trace.jsonl
        ├── agent-stderr.log
        ├── agent.log                        # 仅默认 agy 驱动时由 --log-file 生成
        └── verify.json
```

## 4. 退出码语义

| 退出码 | 含义                                                                                                                               |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `0`    | `--help` 或 `--list`（即便筛选结果为空）正常结束；或实际执行模式下已执行至少 1 条用例且全部用例为 `pass`（零“未生效”、零“退化”、零异常） |
| `1`    | 实际执行模式下筛选结果为空（未匹配任何用例）；任一用例存在“未生效”规则、“退化”规则、超时、驱动异常或校验脚本异常；或 CLI 参数非法    |
