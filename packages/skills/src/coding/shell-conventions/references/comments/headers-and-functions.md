# 文件头、逻辑分块头与函数头注释规则

## 适用场景

适用于 `.sh` 脚本顶部的 shebang 与协议头、按阶段划分的逻辑分块头注释、顶层声明式配置表，以及每个具名函数正上方的块注释。

## 注释位置与结构规则

1. **Shebang 与机器协议头（原位保留）**：
   - 文件首行保持 `#!/usr/bin/env bash`（或目标项目指定的解释器 shebang）。
   - 若脚本约定了供构建器或调度器识别的机器协议头（例如 `# <tool>-interface: 1`），必须紧贴第 2 行原样保留，不与业务说明混写。
2. **逻辑分块头注释（划分视觉区块）**：
   - 包含多个阶段的脚本，在每个逻辑区块顶部书写统一格式的 3 行分块头注释，清楚标明区块序号与阶段主题，使阅读者滚动即可定位全部阶段：
     ```bash
     # ==============================================================================
     # 1. 参数表与用法输出
     # ==============================================================================
     ```
   - 仅含 1 个短函数的小型脚本无需硬凑分块头，直接为该函数书写函数头注释即可。
3. **函数头多行块注释（明确契约边界）**：
   - 在每个本次新增或语义变化的具名函数正上方，书写多行简体中文 `#` 注释；
   - **首行**：一句简明准确的职责与边界概述；
   - **结构化字段行**（按该函数实际涉及的维度按需填写，不涉及则省略，禁止写空占位）：
     - `# 参数：` 列出接收的位置参数（如 `$1`、`"$@"`）；
     - `# 依赖：` 列出读取的共享全局变量或环境变量；
     - `# 产出：` 列出写入的共享状态变量、落盘文件或标准输出；
     - `# 退出：` 说明该函数可能主动终止进程的非零退出码与触发条件。
4. **主入口 `main` 注释**：
   - 在 `main()` 正上方用一句中文概括主流程职责与封装目的（如防断流半截执行），`main()` 内部通过阶段函数调用自解释，不再重复写行内注释。

## 正误对照示例

**推荐**（清晰的分块头 + 结构化函数头注释，函数体内部零注释）：

```bash
#!/usr/bin/env bash

# ==============================================================================
# 1. 远端版本解析与归档校验
# ==============================================================================

# 拉取版本表 release.json，校验并提取目标版本的下载地址与期望 SHA-256。
# 依赖：release_url、requested_version、download_dir、jq_cli
# 产出：version、download_url、expected_sha256
# 退出：版本不存在或版本表字段非法时返回 2
resolve_release_entry() {
  local release_entry

  curl --fail --silent --show-error --location \
    --proto '=https' --proto-redir '=https' \
    --output "$download_dir/release.json" \
    "${release_url%/}/release.json" </dev/null

  release_entry="$("$jq_cli" -ce --arg version "$requested_version" '.[0]' "$download_dir/release.json")" || exit 2
  version="$("$jq_cli" -er '.version' <<< "$release_entry")"
  download_url="$("$jq_cli" -er '.url' <<< "$release_entry")"
  expected_sha256="$("$jq_cli" -er '.sha256' <<< "$release_entry")"
}
```

**避免**（无分块层次、函数头只有含糊的一句话且把说明散落在函数体内部）：

```bash
#!/usr/bin/env bash

# 解析版本
resolve_release_entry() {
  # 下载 release.json
  curl -fsSL "$release_url/release.json" -o "$download_dir/release.json"
  # 读取第一个条目
  release_entry="$("$jq_cli" -ce '.[0]' "$download_dir/release.json")"
  # 提取三个字段
  version="$("$jq_cli" -er '.version' <<< "$release_entry")"
  download_url="$("$jq_cli" -er '.url' <<< "$release_entry")"
  expected_sha256="$("$jq_cli" -er '.sha256' <<< "$release_entry")"
}
```
