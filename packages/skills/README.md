# 主线技能安装

从目标环境下载 `install.sh`，在目标 Codex 项目根目录运行。安装需要 Bash、curl、Node.js、npm、tar 和 uv。

```text
bash install.sh [version] [--no-mount] [--hidden]
```

- 省略 `version` 或传入 `latest` 时，安装 `release.json` 的首条记录。传入版本标识时，按 `version` 精确匹配一条记录。
- `--no-mount` 跳过自动挂载。
- `--hidden` 为本次成功安装且符合隐匿条件的技能写入项目本地的 Git 排除规则，可与 `--no-mount` 一起使用。

安装器通过选中记录的 HTTPS 地址下载归档，在解包前核对同一条记录的 SHA-256，然后将技能安装到当前项目的 `.agents/skills/`。
