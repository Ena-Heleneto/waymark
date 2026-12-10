# 验收指南：主线技能按环境构建与发布

按下列步骤复验，独立保存对象核对和公网安装结果。测试门禁已于 2026-12-08 移除，测试内容待重新设计；当前可复跑的是构建、定版与工作流回归。测试环境三 job 运行、三对象回读及公网 `--no-mount` 安装已验收，本地引擎与真实 `specify` 的 Spec Kit 挂载已实测。2026-12-10 已核对 PR #14 合并后的生产 `run 48303028525`，完成同次日志、Artifact、生产三对象回读及默认和显式版本 `--no-mount` 安装验收，T019 完成。PR #13 首跑失败保留为历史。公网端到端自动挂载、`--hidden` 和专门平台边界事件仍待验。 [生产验收](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过) · [范围与现状](spec.md) · [测试环境验收](implementation/T017.md#2026-12-08-三-job-实跑与测试桶公网验收t017--t018--t020)

当前入口按 `build → prepare-release → upload` 编排，只保留三个业务 job，结果汇总 Action/job 已移除。验收核对同次构建制品、版本 JSON、环境取值，以及所有发布按 ref 排队的配置；依赖、执行条件和 Shell 错误传播控制失败中断。恢复 main push 后的入口已通过生产实跑，不再产生生产合并前汇总检查。 [发布契约](contracts/build-and-publish.md#入口配置与制品交接)

## 1. 本地工具和基线

以待验证的明确提交建立干净工作区。准备 mise 工具链，生成本次锁文件并按它安装依赖。安装验收需要 Linux、Bash、curl、Node、npm、tar、jq、uv，真实挂载另需已初始化的隔离 Spec Kit 项目与 Specify。T008 用隔离 Vite 构建检查正式挂载产物及内存构建行为，不调用临时手动挂载脚本。技能归档由 Vite 在写盘构建时调用 GNU tar 生成。

运行实际构建前，在对应 Vite 模式提供有效的 HTTPS 下载根 `VITE_SKILLS_DOWNLOAD_BASE_URL`。测试配置使用 `packages/skills/.env.release`，生产配置使用 `packages/skills/.env.production`。 [模式与制品交接](contracts/build-and-publish.md#入口配置与制品交接)

```bash
git rev-parse HEAD
pnpm install --lockfile-only --no-frozen-lockfile --ignore-scripts
pnpm install --frozen-lockfile --ignore-scripts
pnpm --filter @foundry/preset-config run build
pnpm --filter @foundry/skills run check-types
pnpm --filter @foundry/skills run lint
pnpm --filter @foundry/skills run test
node --test packages/skills/tests/distribution/{vite-plugin-skill,vite-plugin-engine,speckit-mount}.test.mjs
node --test packages/skills/tests/distribution/{pipeline-workflow,vite-plugin-version}.test.mjs
```

预期满足目标包的类型检查和相关回归。验证实际动态加载的挂载子插件也进入类型检查。此前基线为 Node 64 项和 Python 39 项，Node 运行前需具备 jq。工作流与归档回归读取现行 YAML，核对真实 Vite 构建、构建制品交接和组装失败信号。

## 2. 本地回归与门禁现状

测试门禁已于 2026-12-08 按用户决定移除：工作流 `test` job、`.github/actions/skill/test`、技能包 `test:release` 脚本和它调用的三组用例（环境选择、安装器选包、隔离连续发布）都已删除。测试内容重新设计前不设自动门禁，发布链不产生放行记录。 [决定记录](implementation/T017.md#2026-12-08-移除测试门禁)

当前可复跑的回归是构建插件、挂载和发布入口本身：上一节的 `node --test` 命令覆盖 Vite 构建、版本文件与工作流结构。构建与定版用真实产物核对；上传顺序和失败路径的夹具随三组用例一并删除，重新设计测试时需重建。历史结果保留在 T008、T011、T012、T015 的实施记录中，只证明当时的实现。

<a id="容器构建与产物导出"></a>

### Vite 构建归档验收

构建 job 用 mise 管理环境并执行技能包的 Vite 构建。依赖就绪后，从仓库根以相同命令验证隔离目录中的归档。

```bash
(
  set -euo pipefail
  archive_check_dir="$(mktemp -d)"
  mise exec -- pnpm --filter @foundry/skills run build --mode release --outDir "$archive_check_dir"
  archive="$archive_check_dir/core/payload.gz"
  test -d "$archive_check_dir/core/payload/engine"
  test -d "$archive_check_dir/core/payload/skill"
  test -d "$archive_check_dir/docs"
  tar -tzf "$archive" engine/install.sh skill/coding/document-changed-symbols/SKILL.md >/dev/null
  mkdir "$archive_check_dir/extracted"
  tar -xzf "$archive" -C "$archive_check_dir/extracted"
  diff -qr "$archive_check_dir/core/payload" "$archive_check_dir/extracted"
  archive_sha="$(sha256sum < "$archive")"
  jq -e --arg sha256 "${archive_sha%% *}" '
    (.packageVersion | type == "string" and length > 0)
    and (.releaseTimestamp | type == "string" and test("^[0-9]{8}T[0-9]{9}Z$"))
    and (.sha256 == $sha256)
  ' "$archive_check_dir/core/VERSION.JSON" >/dev/null
  test -s "$archive_check_dir/core/install.sh"
)
```

记录构建输入、实际归档成员、`VERSION.JSON` 中的归档摘要和入口字节。构建 job 将归档及版本文件随 `dist/` 交接，定版直接采用版本文件的时间戳和摘要，并用同一归档的字节长度生成 `versionJson` 输出。上传取得同次 `dist/` 和这条记录。

## 3. 比较同源构建与交接候选

用两个干净输出目录及同一已确认的源码 SHA、依赖和构建模式。下例仅在隔离验收的 Node 进程中固定测试时钟，版本插件读取当次时间并写入 `VERSION.JSON`。

```bash
(
  set -euo pipefail
  comparison_dir="$(mktemp -d)"
  cat > "$comparison_dir/clock.cjs" <<'JS'
Date.now = () => Date.parse('2026-11-25T12:09:05.123Z')
JS
  export NODE_OPTIONS="--require=\"$comparison_dir/clock.cjs\""
  pnpm --filter @foundry/skills run build --mode release --outDir "$comparison_dir/first"
  pnpm --filter @foundry/skills run build --mode release --outDir "$comparison_dir/second"
  diff -qr "$comparison_dir/first" "$comparison_dir/second"
  jq -e '.releaseTimestamp == "20261125T120905123Z"' "$comparison_dir/first/core/VERSION.JSON" >/dev/null
)
```

预期两份输出的文件相对路径和原字节一致。准备发布时核对 `core/VERSION.JSON` 的 `releaseTimestamp` 与候选对象键及版本表条目同值，并比较同次版本文件的 `sha256`、归档实算摘要和定版 `versionJson` 输出的 `sha256`。再核对定版记录的字节长度及入口原字节。Vite 按稳定路径顺序打包并统一成员时间，定版和上传复用本次生成的归档原字节。

## 4. 从测试桶回读同次对象

在已有适用授权的情况下，将本轮工作流、构建改动和旧文件删除随目标提交推送到远端分支，由 `skills-pipeline-release.yml` 的推送事件触发。该入口不筛选 push 分支，非 `main` 分支进入测试目标（`release` 模式、`release` 环境、测试桶），`main` push 进入生产，步骤见下节。`release` 构建的工作区须具备 `packages/skills/.env.release` 的真实 HTTPS 下载根配置 `VITE_SKILLS_DOWNLOAD_BASE_URL`。上传使用 GitHub `release` 环境的 R2 配置。 [推送入口](../../../.github/workflows/skills-pipeline-release.yml) · [配置约定](contracts/build-and-publish.md#入口配置与制品交接)

在同次 GitHub 运行中记录触发与实际构建 SHA、实际目标和上传步骤（测试门禁和结果汇总 job 均已移除）。下载同次 `skills-build-dist`，从 `core/VERSION.JSON` 取得发布时间戳和摘要，以 `core/download-base.txt` 的下载根和固定归档键得到 `CANDIDATE_ARCHIVE_URL`。用 `core/payload.gz` 与 `core/install.sh` 作为归档和入口的回读对照。上传成功后用已有授权配置的 AWS CLI 独立回读三个对象。以下操作只读取 R2。

```bash
(
  set -euo pipefail
  : "${RELEASE_BUCKET:?需要本次实际测试桶}"
  : "${RELEASE_R2_ENDPOINT:?需要本次实际 R2 S3 地址}"
  : "${RELEASE_VERSION:?需要本次实际发布时间戳}"
  : "${CANDIDATE_ARCHIVE:?需要本次原始归档路径}"
  : "${CANDIDATE_ENTRY:?需要本次安装脚本路径}"
  : "${CANDIDATE_ARCHIVE_URL:?需要本次候选的固定归档地址}"
  readback_dir="$(mktemp -d)"
  aws --endpoint-url "$RELEASE_R2_ENDPOINT" s3api get-object \
    --bucket "$RELEASE_BUCKET" --key "release/$RELEASE_VERSION/skills.tar.gz" "$readback_dir/skills.tar.gz"
  aws --endpoint-url "$RELEASE_R2_ENDPOINT" s3api get-object \
    --bucket "$RELEASE_BUCKET" --key install.sh "$readback_dir/install.sh"
  aws --endpoint-url "$RELEASE_R2_ENDPOINT" s3api get-object \
    --bucket "$RELEASE_BUCKET" --key release.json "$readback_dir/release.json"
  archive_sha256="$(sha256sum "$CANDIDATE_ARCHIVE" | cut -d ' ' -f 1)"
  archive_bytes="$(wc -c < "$CANDIDATE_ARCHIVE")"
  readback_sha256="$(sha256sum "$readback_dir/skills.tar.gz" | cut -d ' ' -f 1)"
  readback_bytes="$(wc -c < "$readback_dir/skills.tar.gz")"
  [[ "$readback_sha256" == "$archive_sha256" ]] || { printf '%s\n' '归档 SHA-256 不匹配' >&2; exit 1; }
  [[ "$readback_bytes" == "$archive_bytes" ]] || { printf '%s\n' '归档字节长度不匹配' >&2; exit 1; }
  cmp "$CANDIDATE_ENTRY" "$readback_dir/install.sh"
  jq -e --arg version "$RELEASE_VERSION" --arg url "$CANDIDATE_ARCHIVE_URL" \
    --arg sha256 "$archive_sha256" --argjson bytes "$archive_bytes" \
    '.[0] | .version == $version and .url == $url and .sha256 == $sha256 and .bytes == $bytes' \
    "$readback_dir/release.json"
)
```

在该次发布完成后单独回读。若已发生后续发布，当前根对象可能属于随后运行，使用已有的同次验收证据或另作授权验收。预期归档实际 SHA-256 和字节数一致，入口原字节一致，首条的 version、url、bytes、sha256 全部对应实际候选和归档键。任一读取或比对失败即结束本次验收并返回失败。第一次明确缺表、第二次含历史及故障结果各按实际过程记录。

## 5. 公网验证与生产接入

测试桶对象验证、T022 清理核查和 T019 生产验收已完成。2026-12-10 已独立核对 PR #14 合并后成功运行 `48303028525` 的日志、制品与生产对象，版本 `20261209T123516828Z` 的三对象与同次候选一致，公网默认及显式该版本 `--no-mount` 安装通过。以下步骤用于后续发布复验；失败中断规则的既有代码核对和回归，不记为本次成功运行中的故障场景实跑。 [生产验收证据](implementation/T019.md#2026-12-10-生产发布与公网安装验收通过) · [历史首跑失败](implementation/T019.md#2026-12-09-生产首跑验收未通过)

1. 核对远端 Main Ruleset 已移除 `skills-production-ready` 作为生产合并前门禁的要求；其他分支保护规则按维护者配置执行。核对 production Environment 允许 main 分支引用、生产桶变量与凭据可用；生产桶缺失时中断，不回退测试桶。2026-12-10 已只读确认 Main Ruleset 无旧必需检查，main 的生产环境许可与实际输入可用性由同次成功运行证明；未读取环境策略配置详情或修改远端配置。
2. 按适用授权将 PR 合并到 main，由该次 push 启动生产发布。入口不监听 PR 或自动合并事件；`build.if` 仅要求首次运行、分支引用且非删除。复用调用保留 `target: test`（缺省）或 `target: production`，同样受构建条件约束。
3. 核对 `build → prepare-release → upload`、production 模式与环境、同次 `sourceRevision`/`github.sha` 比对和 Artifact。按集合配置核对生产材料；当前为 `frontend` 与 `coding`，不在工作流固定集合名单。
4. 核对入口仅有三个业务 job，不再调用 `publish-result` 或产生 `skills-production-ready`。检查构建失败阻止定版、定版失败或空 `versionJson` 阻止上传，以及 Shell 非零状态中断当前步骤。构建与上传保留 `run_attempt == 1`，直接重跑旧运行不能完成发布。
5. 记录 main push、生产目标、同次提交与发布结果；生产失败不撤销已完成的合并。按上一节的方法独立回读生产三对象，比较同次候选摘要、入口原字节和版本表首条；公网安装单独留证。

现有工作流的依赖、条件与 Shell 错误传播继续用适用回归核对，不另建故障注入流程。构建或定版失败、提交不符、`versionJson` 为空均应阻止后续上传；上传中途失败停止剩余写入。发布发生在 main push 后，已完成的合并及已写对象不自动回滚。本地代码核对不能替代远端实跑。 [发布与合并边界](contracts/build-and-publish.md#github-合并后发布配置)

测试桶公网下载安装在实际 HTTPS 根和授权具备后独立执行。以测试环境的完整下载根作为 `PUBLIC_DOWNLOAD_ROOT`，运行同次 `release` 构建生成的入口，再核对实际版本表。历史条目若存认证 S3 地址，备份版本表并按对象键逐项核对归档长度和摘要。取得维护者授权后迁移必要 URL，确认回读只改变下载地址，版本、顺序和固定归档保持一致。记录迁移及缓存核对结果。 [下载根与切换](contracts/build-and-publish.md#下载根与切换)

```bash
(
  set -euo pipefail
  : "${PUBLIC_DOWNLOAD_ROOT:?需要测试环境完整的 HTTPS 下载根}"
  : "${ISOLATED_SPEC_KIT_PROJECT:?需要已准备的隔离项目}"
  : "${CANDIDATE_ENTRY:?需要对应公网发布的原始入口路径}"
  if [[ -n "${HISTORICAL_RELEASE_VERSION:-}" ]]; then
    : "${HISTORICAL_SPEC_KIT_PROJECT:?需要另一个隔离项目}"
    [[ ! "$ISOLATED_SPEC_KIT_PROJECT" -ef "$HISTORICAL_SPEC_KIT_PROJECT" ]] || {
      printf '%s\n' '默认与历史版本验收须使用不同项目' >&2
      exit 1
    }
  fi
  public_check_dir="$(mktemp -d)"
  curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
    "${PUBLIC_DOWNLOAD_ROOT%/}/install.sh" --output "$public_check_dir/install.sh"
  cmp "$CANDIDATE_ENTRY" "$public_check_dir/install.sh"
  (
    cd "$ISOLATED_SPEC_KIT_PROJECT"
    bash "$public_check_dir/install.sh" --no-mount
  )
  if [[ -n "${HISTORICAL_RELEASE_VERSION:-}" ]]; then
    cd "$HISTORICAL_SPEC_KIT_PROJECT"
    bash "$public_check_dir/install.sh" "$HISTORICAL_RELEASE_VERSION" --no-mount
  fi
)
```

入口字节比对失败时，安装器不执行。对照实际索引首条、HTTPS 下载对象、安装摘要和项目文件。发生历史地址迁移时，将 HISTORICAL_RELEASE_VERSION 设为其中一个受影响的版本，在另一个隔离项目显式安装，并将实际地址、校验值和安装结果与迁移后版本表对应。适用挂载和隐匿另核对真实调用及其输出。公网状态不足时记录缺前置，S3 校验结果保留自身判定。

## 6. 文档包与站点渲染

T021 的临时安装使用指南由技能包构建，站点只引用产物。按需要选择构建模式：默认 `build` 生成生产入口的指南；测试入口使用 `release`。

```bash
pnpm --filter @foundry/skills exec vite build --mode release
pnpm --filter docs build
```

核对 `packages/skills/dist/docs/index.md` 的命令地址与同次 `core/download-base.txt` 一致，且没有未替换的占位符。在站点打开 `/skills`，核对包内标题、描述、正文和命令均被渲染，桌面及窄屏没有页面横向溢出。源码模板位于文档插件目录，不直接修改 `dist/`；文档内容更新后重新构建来源包和站点。 [T021 实施与验收](implementation/T021.md)
