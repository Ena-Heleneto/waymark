# 主线安装契约

## 固定入口与选择

入口为目标环境下载根的 `install.sh`，字节取自同次构建的 `core/install.sh`。执行形式为 `bash install.sh [version] [--no-mount] [--hidden]`。技能安装到当前隔离或实际 Codex 项目的 `.agents/skills/`，适用的后置步骤由同包引擎执行。

Vite 用当次 mode 加载的 `VITE_SKILLS_DOWNLOAD_BASE_URL` 生成入口，配置值为对应环境的完整 HTTPS 下载根。测试发布以 `release` 构建，正式发布以 `production` 构建，各自的入口直接读取对应根下的 `release.json`。下载根为必填配置，缺少值或格式无效时构建失败。 [构建与定版交接](build-and-publish.md#入口配置与制品交接)

从对应环境的 `release.json` 读取版本表。默认及 `latest` 取数组第一条，显式标识按 `version` 字符串精确匹配唯一条目。索引结构无效、空表或版本未唯一匹配时提前报错。默认选中首条但不可用时报告该版本及失败步骤。

## 安装前置与结果

1. 读取并固定当次选中记录。核对非空 `version`、HTTPS `url` 和 64 位小写十六进制 `sha256`，按该记录的 `url` 获取归档。下载及重定向均保持 HTTPS 与证书校验。 [索引字段](../data-model.md#版本表与准备快照)
2. 在独占临时目录内核对下载归档的 SHA-256 与所选记录一致，按现有正式交付边界在独占目录解包并检查包结构。
3. 摘要及包结构检查通过后才进入项目安装。项目已有的同名内容沿用当前冲突保护。保留同包 engine/install.sh 与现行挂载、隐匿选项及退出语义，继续支持已有测试覆盖的包内旧隐匿路径。
4. 版本选择、所选记录字段、下载或摘要校验失败时，返回失败和明确原因，项目写入及后置脚本调用数为 0。部分技能安装和安装后挂载、隐匿失败继续按既有结果独立报告。

定版用同次构建的时间戳和下载根生成归档地址，并记录归档字节数 `bytes`，供发布与回读核对。按模式生成入口及隔离安装的本地证据见 [T012](../implementation/T012.md#收尾验收)。若发现实际旧公网消费者或旧根索引，保留其原数据和使用依据，由对应目标的维护者确定兼容处理，普通发布不替换已存在的旧入口路径。 [发布契约](build-and-publish.md#入口配置与制品交接) · [旧交付契约](../../001-skills-distribution/contracts/curl-delivery.md) · [现行入口](../../../../packages/skills/build/core/vite-plugin-curl/install.source.sh) · [验收指南](../quickstart.md)
