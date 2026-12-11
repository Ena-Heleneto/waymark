#!/usr/bin/env bash

# ==============================================================================
# 1. 参数定义、用法输出与参数解析
# ==============================================================================

# 初始化选项配置表与默认状态，使帮助文案与参数解析共享同一份定义。
# 产出：option_specs、option_values
init_option_table() {
  option_specs=(
    '--version|-v|value|requested_version|指定要安装的版本标识（默认：latest）'
    '--no-mount||flag|no_mount|跳过安装后自动挂载'
    '--hidden||flag|hidden|为本次安装成功的技能写入本地 Git 隐匿规则'
    '--help|-h|flag|show_help|显示此帮助信息并退出'
  )
  declare -gA option_values=(
    [requested_version]='latest'
    [no_mount]=false
    [hidden]=false
    [show_help]=false
  )
}

# 基于 option_specs 向标准输出打印一键管道安装用法与支持的参数说明。
# 依赖：release_url、option_specs
# 产出：标准输出帮助文案
print_usage() {
  local spec long_flag short_flag kind state_key description flag_label

  printf '%s\n' \
    '用法：' \
    "curl --proto '=https' --tlslv1.2 -fsSL '${release_url%/}/install.sh' | bash" \
    "curl --proto '=https' --tlslv1.2 -fsSL '${release_url%/}/install.sh' | bash -s -- [-v|--version <version>] [--no-mount] [--hidden]" \
    '参数：'

  for spec in "${option_specs[@]}"; do
    IFS='|' read -r long_flag short_flag kind state_key description <<< "$spec"
    if [[ -n "$short_flag" ]]; then
      flag_label="$short_flag, $long_flag"
    else
      flag_label="$long_flag"
    fi
    if [[ "$kind" == 'value' ]]; then
      flag_label="$flag_label <ver>"
    fi
    printf '%-19s  %s\n' "$flag_label" "$description"
  done
}

# 按 option_specs 查表解析具名选项（支持 flag 与 value，含 --key=value）：
# 未注册选项、裸位置参数及缺值取值选项均静默忽略，缺值时保持默认 latest。
# 参数："$@" 经管道透传的全部命令行参数
# 依赖：option_specs、option_values
# 产出：requested_version、show_help、hidden、auto_mount
parse_arguments() {
  local argument flag_name inline_value has_inline
  local spec long_flag short_flag kind state_key description

  while (($# > 0)); do
    argument="$1"
    if [[ -z "$argument" || "$argument" != -* ]]; then
      shift
      continue
    fi

    if [[ "$argument" == *=* ]]; then
      flag_name="${argument%%=*}"
      inline_value="${argument#*=}"
      has_inline=true
    else
      flag_name="$argument"
      inline_value=''
      has_inline=false
    fi

    for spec in "${option_specs[@]}"; do
      IFS='|' read -r long_flag short_flag kind state_key description <<< "$spec"
      if [[ "$flag_name" != "$long_flag" ]] && [[ -z "$short_flag" || "$flag_name" != "$short_flag" ]]; then
        continue
      fi

      if [[ "$kind" == 'flag' && "$has_inline" == false ]]; then
        option_values["$state_key"]=true
      elif [[ "$kind" == 'value' ]]; then
        if [[ "$has_inline" == true ]]; then
          if [[ -n "$inline_value" && "$inline_value" != -* ]]; then
            option_values["$state_key"]="$inline_value"
          fi
        elif (($# >= 2)) && [[ -n "$2" && "$2" != -* ]]; then
          option_values["$state_key"]="$2"
          shift
        fi
      fi
      break
    done

    shift
  done

  requested_version="${option_values[requested_version]}"
  show_help="${option_values[show_help]}"
  hidden="${option_values[hidden]}"
  if [[ "${option_values[no_mount]}" == true ]]; then
    auto_mount=false
  fi
}

# ==============================================================================
# 2. 运行环境检查与临时工作区准备
# ==============================================================================

# 校验宿主环境是否已安装必需的命令行工具。
# 退出：缺失任一必需命令时输出中文提示并返回 2
verify_dependencies() {
  local required_tools=(curl node npm tar uv)
  local tool

  for tool in "${required_tools[@]}"; do
    if ! command -v "$tool" >/dev/null 2>&1; then
      printf '缺少依赖：%s，请先安装。\n' "$tool" >&2
      exit 2
    fi
  done
}

# 创建本次安装独占临时目录并注册退出清理，同时在临时前缀与缓存内安装隔离版 node-jq。
# 依赖：HOME
# 产出：download_dir、jq_cli
prepare_runtime() {
  local download_root="$HOME/.cache/agent-foundry/tmp"

  mkdir -p -- "$download_root"
  download_dir="$(mktemp -d "$download_root/install.$(date +%Y%m%d-%H%M%S).XXXXXX")"
  trap 'rm -rf -- "$download_dir"' EXIT

  npm install --global=false \
    --prefix "$download_dir/deps" \
    --cache "$download_dir/npm-cache" \
    --no-save --no-package-lock --no-audit --no-fund \
    node-jq </dev/null

  jq_cli="$download_dir/deps/node_modules/node-jq/bin/jq"
}

# ==============================================================================
# 3. 远端版本解析、归档校验与解压
# ==============================================================================

# 拉取数组形态的 release.json（首条为 latest），严格校验目标版本的 HTTPS 下载地址与 64 位小写 SHA-256。
# 依赖：release_url、requested_version、download_dir、jq_cli
# 产出：version、download_url、expected_sha256
# 退出：下载失败、版本不存在/重复或字段格式非法时返回 2
resolve_release_entry() {
  local release_entry

  version="$("$jq_cli" -nr --arg version "$requested_version" '$version')"
  printf '请求版本：%s\n' "$version"

  curl \
    --fail --silent --show-error --location \
    --proto '=https' --proto-redir '=https' \
    --connect-timeout 10 --max-time 120 \
    --output "$download_dir/release.json" \
    "${release_url%/}/release.json" </dev/null

  if ! release_entry="$("$jq_cli" -ce --arg version "$version" '
    if type != "array" then error("版本表必须是数组") else . end
    | (if $version == "latest" then .[:1] else map(select(.version == $version)) end)
    | if length == 1 then .[0] else error("版本不存在或重复") end
    | select((.version | type) == "string" and (.version | length) > 0)
    | select((.url | type) == "string" and (.url | startswith("https://")) and (.url | test("[[:space:][:cntrl:]]") | not))
    | select(.sha256 | type == "string" and test("\\A[0-9a-f]{64}\\z"))
    | { version, url, sha256 }
  ' "$download_dir/release.json")"; then
    printf '版本不存在或版本表无效（需包含有效的 HTTPS url 和 64 位小写十六进制 sha256）：%s\n' "$version" >&2
    exit 2
  fi

  version="$("$jq_cli" -er '.version' <<< "$release_entry")"
  download_url="$("$jq_cli" -er '.url' <<< "$release_entry")"
  expected_sha256="$("$jq_cli" -er '.sha256' <<< "$release_entry")"
}

# 下载目标归档、用 Node 校验 SHA-256 并解压扫描 skill/<集合>/<技能> 列表，全部通过前不触碰目标项目。
# 依赖：download_dir、download_url、expected_sha256
# 产出：downloaded_content、extract_dir、skill_directories
# 退出：摘要不匹配、缺少 skill/ 目录或技能列表为空时返回 2
download_and_extract_archive() {
  local actual_sha256
  local skills_source

  downloaded_content="$download_dir/content"
  curl \
    --fail --silent --show-error --location \
    --proto '=https' --proto-redir '=https' \
    --connect-timeout 10 --max-time 120 \
    --output "$downloaded_content" \
    "$download_url" </dev/null

  actual_sha256="$(node --input-type=commonjs -e 'const crypto = require("node:crypto"); const fs = require("node:fs"); process.stdout.write(crypto.createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex"))' "$downloaded_content")"
  if [[ "$actual_sha256" != "$expected_sha256" ]]; then
    printf '下载内容 SHA-256 校验失败：期望 %s，实际 %s\n' "$expected_sha256" "$actual_sha256" >&2
    exit 2
  fi

  extract_dir="$download_dir/extracted"
  mkdir -p -- "$extract_dir"
  tar -xzf "$downloaded_content" -C "$extract_dir"

  skills_source="$extract_dir/skill"
  [[ -d "$skills_source" ]] || { printf '技能包缺少 skill/ 目录\n' >&2; exit 2; }
  skill_directories="$download_dir/skill-directories"
  find "$skills_source" -mindepth 2 -maxdepth 2 -type d -print0 > "$skill_directories"
  [[ -s "$skill_directories" ]] || { printf '技能包中没有技能目录\n' >&2; exit 2; }
}

# ==============================================================================
# 4. 技能覆盖落盘与后置安装引擎
# ==============================================================================

# 拍平集合层级逐项落盘至 .agents/skills/<技能名>：同名旧目录或软链接先删后拷覆盖升级，保留无关技能并记录成功名单。
# 依赖：working_directory、skill_directories、version、download_url、downloaded_content、extract_dir
# 产出：successful_skills、install_status、auto_mount
install_extracted_skills() {
  local skills_root="$working_directory/.agents/skills"
  local skill_directory skill_name installed_path

  mkdir -p -- "$skills_root"
  successful_skills=()
  install_status=0

  while IFS= read -r -d '' skill_directory; do
    skill_name="${skill_directory##*/}"
    if [[ -z "$skill_name" || "$skill_name" == '.' || "$skill_name" == '..' ]]; then
      printf '技能目录名称无效：%s\n' "$skill_directory" >&2
      install_status=2
      break
    fi

    installed_path="$skills_root/$skill_name"
    if [[ -e "$installed_path" || -L "$installed_path" ]]; then
      if ! rm -rf -- "$installed_path"; then
        install_status=$?
        break
      fi
    fi

    if cp -R -- "$skill_directory" "$installed_path"; then
      successful_skills+=("$installed_path")
    else
      install_status=$?
      break
    fi
  done < "$skill_directories"

  if ((install_status != 0)); then
    auto_mount=false
    if (("${#successful_skills[@]}" > 0)); then
      printf '技能部分安装成功：%s 项。\n' "${#successful_skills[@]}" >&2
    fi
  else
    printf '请求版本：%s\n下载地址：%s\n下载文件：%s\nSHA-256 校验：通过\n解压目录：%s\n安装目录：%s\n' "$version" "$download_url" "$downloaded_content" "$extract_dir" "$skills_root"
  fi
}

# 根据 --hidden 生成本次成功技能名单，并结合 --no-mount 调度包内 engine/install.sh 完成挂载或本地 Git 隐匿。
# 依赖：hidden、auto_mount、successful_skills、download_dir、jq_cli、working_directory、extract_dir
# 产出：engine_status
run_install_engine() {
  local engine_args=()
  local successful_file

  engine_status=0
  if [[ "$hidden" == true ]] && (("${#successful_skills[@]}" > 0)); then
    successful_file="$download_dir/successful-skills.json"
    if "$jq_cli" -n --args '
      $ARGS.positional | map(. as $installedPath | (split("/") | last) as $name
        | {name: $name, installRelativeDirectory: $name, installedPath: $installedPath, complete: true})
    ' -- "${successful_skills[@]}" > "$successful_file"; then
      engine_args=(
        --hidden
        --project "$working_directory"
        --agent-root .agents/skills
        --successful-skills-file "$successful_file"
        --result-file "$download_dir/hidden-result.json"
      )
    else
      printf '隐匿失败：无法保存本次安装的成功名单。\n' >&2
      engine_status=1
    fi
  fi

  if [[ "$auto_mount" == true ]] || (("${#engine_args[@]}" > 0)); then
    if [[ "$auto_mount" == false ]]; then
      engine_args=(--no-mount "${engine_args[@]}")
    fi
    FOUNDRY_ENGINE_JQ="$jq_cli" bash -- "$extract_dir/engine/install.sh" "${engine_args[@]}" </dev/null || engine_status=$?
  fi
}

# ==============================================================================
# 5. 主流程入口
# ==============================================================================

# 主流程入口：所有可执行逻辑均封装于函数内，确保经管道调用时网络断流不触发半截执行。
main() {
  set -euo pipefail

  release_url='__VITE_SKILLS_DOWNLOAD_BASE_URL__'
  requested_version='latest'
  hidden=false
  auto_mount=true
  show_help=false
  working_directory="$PWD"

  init_option_table
  parse_arguments "$@"
  if [[ "$show_help" == true ]]; then
    print_usage
    exit 0
  fi

  verify_dependencies
  prepare_runtime
  resolve_release_entry
  download_and_extract_archive
  install_extracted_skills
  run_install_engine

  ((install_status == 0)) || exit "$install_status"
  exit "$engine_status"
}

main "$@"
