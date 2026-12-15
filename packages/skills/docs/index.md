---
title: Skills 安装指南
description: 使用一键管道命令安装 Agent Foundry 技能集合。
---

# Skills 安装指南

## 一键安装

在目标项目根目录执行以下命令安装最新版本技能：

```bash
curl --proto '=https' --tlsv1.2 -fsSL '__SKILLS_INSTALL_URL__' | bash
```

## 常用参数

通过 `bash -s --` 向安装脚本传入可选参数：

```bash
curl --proto '=https' --tlsv1.2 -fsSL '__SKILLS_INSTALL_URL__' | bash -s -- [-v|--version <version>] [--no-mount] [--hidden]
```

- `-v, --version <ver>`：指定要安装的版本标识（默认 `latest`）。
- `--no-mount`：跳过安装后的自动挂载。
- `--hidden`：为本次安装成功的技能写入本地 Git 隐匿规则。
- `-h, --help`：显示帮助信息并退出。
