---
title: shell-conventions
description: Bash / Shell 业务与工程脚本的阶段分块、函数编排与中文注释规范。
---

## 适用范围

编写或修改 Bash / Shell（`.sh`）业务脚本、安装脚本与工程自动化脚本时使用。

::note
本技能不适用于测试脚本、夹具或构建压缩生成的 Shell 产物。
::

## 核心规则索引

| 规则主题 | 规则文件 | 关注重点 |
| --- | --- | --- |
| 注释格式与禁令 | `comments/format-and-prohibitions.md` | 简体中文 `# ` 注释格式、函数体零注释与禁用 Linter 屏蔽指令 |
| 文件头、分块头与函数头注释 | `comments/headers-and-functions.md` | 保护顶部 shebang 与机器协议头，规范 3 行阶段分块头与函数头多行注释 |
| 逻辑分块与函数编排 | `structure/logical-blocks-and-functions.md` | 按阶段拆分顶层具名函数、表驱动参数声明、末尾 `main "$@"` 防断流封装 |

## 使用方式

修改 `.sh` 脚本前先按场景查阅对应规则文件，完成后对照检查注释与结构，并执行 `bash -n <script>` 验证语法通过。
