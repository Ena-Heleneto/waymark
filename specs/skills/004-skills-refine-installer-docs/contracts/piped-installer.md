# 契约 2：`curl` 一键管道安装与参数透传契约（里程碑 M2）

**Applies to**: `packages/skills/build/core/vite-plugin-curl/install.source.sh` 与输出资产 `dist/core/install.sh`

---

## 1. 对外调用接口

### 默认安装（最新版本 + 自动挂载）

```bash
curl --proto '=https' --tlslv1.2 -fsSL '<SKILLS_INSTALL_URL>' | bash
```

### 透传参数安装

```bash
curl --proto '=https' --tlslv1.2 -fsSL '<SKILLS_INSTALL_URL>' | bash -s -- [-v|--version <version>] [--no-mount] [--hidden]
```

### 查看帮助

```bash
curl --proto '=https' --tlslv1.2 -fsSL '<SKILLS_INSTALL_URL>' | bash -s -- --help
curl --proto '=https' --tlslv1.2 -fsSL '<SKILLS_INSTALL_URL>' | bash -s -- -h
```

说明：本期不提供环境变量传参兜底，亦不维护旧版两步下载执行与裸位置参数版本号契约。

---

## 2. 参数解析与过滤契约

| 输入形态                                                        | 处理行为                                                                                       | 退出码影响 |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------- |
| `--help` 或 `-h`（任意位置出现）                                | 优先输出清晰用法说明并立即终止，不执行后续安装动作                                             | `0`        |
| `--version <ver>` / `-v <ver>` / `--version=<ver>` / `-v=<ver>` | 解析为目标版本标识（`requested_version`）；缺值、空值或紧跟 `-*` 选项时静默忽略并回退 `latest` | 正常继续   |
| `--no-mount`                                                    | 跳过安装后自动挂载（`auto_mount=false`）                                                       | 正常继续   |
| `--hidden`                                                      | 启用成功安装技能的本地 Git 隐匿规则（`hidden=true`）                                           | 正常继续   |
| 其他未知 `-*` / `--*` 选项、空字符串与裸位置参数                | **静默忽略**，不报错、不当作版本标识                                                           | 正常继续   |

---

## 3. 管道流安全与防半截执行契约

- 全部可执行逻辑必须封装在顶层函数与 `main() { ... }` 函数内，文件最后一行仅调用 `main "$@"`。
- 若网络传输中途断开导致脚本未到达 `main "$@"`，Bash 不得执行已读取的前半段逻辑。
- 管道执行期间，任何内部子命令（如 `npm install`、`curl`、`jq`、`engine/install.sh`）不得误消费脚本自身所在标准输入。
- 经 `minifyShellScript` 压缩后，输出产物 `dist/core/install.sh` 必须通过 `bash -n` 语法检查且保留末行 `main "$@"` 调用语义。

---

## 4. 同名覆盖升级与安全边界契约

- 下载版本表、解析目标记录、下载归档、SHA-256 校验与解压全部通过**之前**，严禁删除或修改目标项目 `.agents/skills/` 中任何已有内容。
- 校验通过进入复制落盘阶段后，针对本次归档中每个技能 `<name>`：
  - 若目标 `.agents/skills/<name>` 已存在（目录或符号链接），先移除该同名条目，再复制新版目录完成覆盖升级；
  - 不编写针对特定历史旧技能名称的硬编码删除逻辑；
  - 严禁清空整个 `.agents/skills/`，目标项目中其他无关技能目录必须完整保留。
- 退出码语义保持清晰：缺少依赖、版本不存在、SHA-256 校验失败或归档结构无效返回非零（如 `2`）；安装成功且无需挂载或挂载/隐匿成功返回 `0`。
