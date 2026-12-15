# 逻辑分块处理与函数编排规则

## 适用场景

适用于所有包含多步骤流程、参数解析、外部命令调用或文件落盘逻辑的 Bash / Shell（`.sh`）业务与工程脚本。

## 核心规则

1. **按阶段逻辑分块，禁止顶层流水账直铺**：
   - 严禁将参数解析、依赖检查、下载校验、文件落盘与收尾调度混写在顶层连续执行。
   - 按清晰职责将脚本划分为若干逻辑区块（例如：`参数表与用法` → `环境与运行时准备` → `数据获取与校验` → `落盘与后置处理` → `主流程入口`），每个独立步骤封装为单一职责的顶层具名函数。
2. **主流程集中于 `main()`，末行仅调用 `main "$@"`**：
   - 顶层仅保留函数定义（不放任何产生副作用的顶层执行语句），由末尾的 `main()` 初始化共享状态并按执行顺序串联各阶段函数，文件最后一行仅写 `main "$@"`。
   - `main()` 内部按阶段顺序调用具名函数，使阅读者通过 `main()` 即可快速掌握完整执行路径，同时确保通过管道（如 `curl ... | bash`）执行时在读完脚本前不触发半截执行。
3. **函数保持短小、局部状态显式声明 `local`**：
   - 仅在函数内部使用的临时变量与循环变量一律声明为 `local`，避免污染外层共享状态。
   - 跨函数传递的共享状态集中于 `main()` 初始化并在各函数头注释的 `依赖：` / `产出：` 中明确标出；若单个函数混合多个独立失败边界或职责，应继续拆分为子函数。
4. **重复规则优先使用声明式配置表**：
   - 命令行选项解析与帮助说明、必需依赖清单等同类枚举规则，优先抽象为单一声明式配置表（数组或表驱动循环匹配），避免在帮助文本与解析分支中维护两份重复定义，严禁使用 `eval` 解析外部参数。
5. **管道与子命令输入隔离**：
   - 在可能通过标准输入管道执行的脚本中，对外部子命令（如 `curl`、`npm`、子脚本调用）显式附加 `</dev/null`，防止子命令误消费脚本所在标准输入。

## 正误对照示例

**推荐**（按阶段逻辑分块 + 顶层具名函数 + 表驱动参数 + 末尾 `main()` 编排）：

```bash
#!/usr/bin/env bash

# ==============================================================================
# 1. 参数定义与解析
# ==============================================================================

# 初始化选项配置表，统一驱动参数解析与帮助输出。
# 产出：option_specs、option_flags
init_option_table() {
  option_specs=(
    '--dry-run||dry_run|仅预览不写入磁盘'
    '--help|-h|show_help|显示此帮助信息并退出'
  )
  declare -gA option_flags=(
    [dry_run]=false
    [show_help]=false
  )
}

# 基于 option_specs 解析命令行选项并忽略未注册参数。
# 参数："$@" 原始命令行参数
# 依赖：option_specs
# 产出：option_flags
parse_arguments() {
  local argument spec long_flag short_flag state_key description

  for argument in "$@"; do
    [[ "$argument" == -* ]] || continue
    for spec in "${option_specs[@]}"; do
      IFS='|' read -r long_flag short_flag state_key description <<< "$spec"
      if [[ "$argument" == "$long_flag" ]] || [[ -n "$short_flag" && "$argument" == "$short_flag" ]]; then
        option_flags["$state_key"]=true
        break
      fi
    done
  done
}

# ==============================================================================
# 2. 主流程入口
# ==============================================================================

# 主流程入口：所有执行逻辑均封装于函数内，确保管道调用时不会半截执行。
main() {
  set -euo pipefail

  init_option_table
  parse_arguments "$@"
  [[ "${option_flags[show_help]}" == true ]] && exit 0
}

main "$@"
```

**避免**（顶层直接执行、逻辑混杂无分块、参数分支与帮助文案重复硬编码）：

```bash
#!/usr/bin/env bash
set -euo pipefail

dry_run=false
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run=true ;;
    --help|-h) echo "usage: --dry-run --help"; exit 0 ;;
  esac
done

mkdir -p /tmp/work
curl -fsSL https://example.com/data.tgz -o /tmp/work/data.tgz
tar -xzf /tmp/work/data.tgz -C /tmp/work
```
