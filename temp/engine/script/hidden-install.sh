#!/usr/bin/env bash
# foundry-hidden-interface: 1
set -euo pipefail
candidate_paths='["@@AGENT_SKILLS_ROOT@@/document-changed-symbols","@@AGENT_SKILLS_ROOT@@/nuxt-ui-styling","@@AGENT_SKILLS_ROOT@@/vue-reactivity","@@AGENT_SKILLS_ROOT@@/conversation-recording","@@AGENT_SKILLS_ROOT@@/artifact-project-description","@@AGENT_SKILLS_ROOT@@/artifact-spec-analysis","@@AGENT_SKILLS_ROOT@@/implementation-preparation","@@AGENT_SKILLS_ROOT@@/task-increment"]'
read_options(){
local -A options=()
while (($#));do
case "$1" in
--project|--agent-root|--successful-skills-file|--result-file)[[ -n ${2-}
&& -z ${options[$1]+present} ]]||return 1
options["$1"]=$2
;;
*)return 1
esac
shift 2
done
project=${options[--project]-}
agent_root=${options[--agent-root]-}
successful_file=${options[--successful-skills-file]-}
result_file=${options[--result-file]-}
}
open_result_file(){
local previous_umask
previous_umask=$(umask)
umask 077
set -o noclobber
if [[ -e $result_file || -L $result_file ]]||! exec 3> "$result_file";then
printf '无法独占创建隐匿结果文件：%s\n' "$result_file" >&2
return 1
fi
set +o noclobber
umask "$previous_umask"
}
is_plain_directory(){
[[ -d $1 && ! -L $1 ]]
}
git_for_project(){
GIT_COMMON_DIR="$git_dir" GIT_INDEX_FILE="$git_dir/index" git -C "$project" --git-dir="$git_dir" --work-tree="$project" "$@"
}
collect_paths(){
local records relative record tracked
local -A seen_paths=()
records=$("$jq_cli" -rs --arg project "$project_root" --arg agentRoot "$agent_root" --argjson candidates "$candidate_paths" $'\n      def valid_record:\n        type == "object"\n        and (.name | type == "string" and length > 0)\n        and (.installRelativeDirectory | type == "string")\n        and (.installedPath | type == "string")\n        and (.complete | type == "boolean");\n\n      def invalid_directory:\n        . == "" or . == "." or . == ".."\n        or any(explode[]; . < 32 or . == 47 or . == 127);\n\n      ($candidates | map(ltrimstr("@@AGENT_SKILLS_ROOT@@/"))) as $names\n      | if length == 1 and (.[0] | type == "array" and all(.[]; valid_record))\n        then .[0][]\n        else error("技能成功名单格式无效")\n        end\n      | .installRelativeDirectory as $name\n      | ($agentRoot + "/" + $name) as $relative\n      | (if .complete == false then "incomplete"\n         elif ($name | invalid_directory) or ($names | index($name)) == null then "not-a-candidate"\n         elif .installedPath != ($project + "/" + $relative) then "not-a-local-skill-directory"\n         else null end) as $reason\n      | if $reason == null then $relative + "\\t" + (.installedPath | tojson)\n        else "skip\\t" + ({path: .installedPath, reasonCode: $reason} | tojson)\n        end\n    ' -- "$successful_file")||return 1
while IFS=$'\t' read -r relative record;do
[[ -n $relative ]]||continue
if [[ $relative == skip ]];then
skipped+=("$record")
elif ! is_plain_directory "$project_root/.agents"||! is_plain_directory "$project_root/$agent_root"||! is_plain_directory "$project_root/$relative";then
skipped+=("{\"path\":$record,\"reasonCode\":\"not-a-local-skill-directory\"}")
elif ! tracked=$(git_for_project --literal-pathspecs ls-files -- "$relative");then
return 1
elif [[ -n $tracked ]];then
skipped+=("{\"path\":$record,\"reasonCode\":\"tracked\"}")
elif [[ -z ${seen_paths[$relative]+present} ]];then
seen_paths["$relative"]=1
paths+=("$relative")
fi
done <<< "$records"
}
append_rules()(local info="$git_dir/info" exclude="$git_dir/info/exclude"
local lock="$git_dir/info/exclude.lock"
local relative rule existing=''
local -a additions=()
local -A existing_rules=()
if [[ -L $info || (-e $info && ! -d $info) ]];then
printf '本地排除目录必须是普通目录\n' >&2
exit 1
fi
mkdir -p -- "$info"||exit 1
mkdir -m 0700 -- "$lock"||exit 1
trap 'rmdir -- "$lock"' EXIT
if [[ -L $exclude || (-e $exclude && (! -f $exclude || $(stat -c '%h' -- "$exclude") != 1)) ]];then
printf '本地排除文件必须是普通文件\n' >&2
exit 1
fi
if [[ -f $exclude ]];then
while IFS= read -r existing;do
existing=${existing%$'\r'}
[[ -z $existing ]]||existing_rules["$existing"]=1
done < "$exclude"||exit 1
if [[ -n $existing ]];then
existing_rules["$existing"]=1
fi
fi
for relative in "${paths[@]}";do
rule=$(printf '/%s/\n' "$relative"|sed 's/[][\\*?]/\\&/g')||exit 1
if [[ -z ${existing_rules[$rule]+present} ]];then
additions+=("$rule")
fi
done
(("${#additions[@]}"))||exit 0
{
if [[ -s $exclude ]]&&! tail -c 1 -- "$exclude"|cmp -s - <(printf '\n');then
printf '\n'||exit 1
fi
printf '%s\n' "${additions[@]}"
} >> "$exclude"||exit 1
exit 0)
hide_skills(){
local relative
IFS= read -r -d '' project < <(realpath -msz -- "$project")||return 1
project_root=${project%/}
git_dir="$project_root/.git"
if ! is_plain_directory "$git_dir"||[[ -e "$git_dir/commondir" || -L "$git_dir/commondir" ]];then
reason_code=no-local-git-directory
return 0
fi
collect_paths||return 1
if (("${#paths[@]}"==0));then
reason_code=no-applicable-skills
return 0
fi
if ! append_rules;then
reason_code=exclude-write-failed
for relative in "${paths[@]}";do
failed+=("exclude-write-failed"$'\t'"$relative")
done
return 1
fi
for relative in "${paths[@]}";do
if git_for_project check-ignore --quiet -- "$relative/";then
processed+=("$relative")
elif (($?==1));then
failed+=("rule-ineffective"$'\t'"$relative")
else
failed+=("git-query-failed"$'\t'"$relative")
fi
done
if (("${#failed[@]}"));then
reason_code=verification-failed
return 1
fi
status=success
reason_code=rules-verified
}
write_report(){
local entry
{
for entry in "${processed[@]}";do
printf 'processed\t%s\n' "$entry"
done
for entry in "${skipped[@]}";do
printf 'skipped\t%s\n' "$entry"
done
for entry in "${failed[@]}";do
printf 'failed\t%s\n' "$entry"
done
}|"$jq_cli" -cRn --arg status "$status" --arg reasonCode "$reason_code" $'\n    reduce inputs as $row (\n      {$status, $reasonCode, processed: [], skipped: [], failed: []};\n      ($row | split("\\t")) as [$key, $value, $path]\n      | .[$key] += [if $key == "skipped" then ($value | fromjson)\n                    elif $key == "failed" then {path: $path, reasonCode: $value}\n                    else $value end]\n    )\n  ' >&3
}
if ! read_options "$@";then
printf '隐匿参数缺失、重复或无效\n' >&2
exit 1
fi
if [[ $project != /* || $agent_root != .agents/skills || $successful_file != /* || $result_file != /* ]];then
printf '隐匿需指定绝对路径和 .agents/skills 安装根\n' >&2
exit 1
fi
jq_cli="${FOUNDRY_HIDDEN_JQ:-jq}"
if ! command -v -- "$jq_cli" > /dev/null 2>&1;then
printf '缺少隐匿依赖：jq\n' >&2
exit 1
fi
open_result_file||exit 1
paths=()
processed=()
skipped=()
failed=()
status=skipped
reason_code=hidden-failed
if ! hide_skills;then
status=failed
fi
write_report
[[ $status != failed ]]
