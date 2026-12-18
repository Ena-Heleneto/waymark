---
title: Skills 技能文档
description: 使用一键管道命令安装 Agent Foundry 技能集合，并按集合查阅各领域技能说明。
---

## 一键安装

在目标项目根目录执行以下命令，安装最新版本的已启用技能集合：

```bash
curl --proto '=https' --tlsv1.2 -fsSL '__SKILLS_INSTALL_URL__' | bash
```

::tip
重复执行一键安装命令会在归档校验通过后平滑覆盖同名技能目录，不会影响目标项目 `.agents/skills/` 中已有的其他无关技能。
::

## 常用参数

通过 `bash -s --` 向安装脚本透传可选参数（未识别选项与多余位置参数会被静默忽略）：

```bash
curl --proto '=https' --tlsv1.2 -fsSL '__SKILLS_INSTALL_URL__' | bash -s -- [-v|--version <version>] [--no-mount] [--hidden]
```

:::field-group
::field{name="-v, --version <version>" type="string"}
指定要安装的版本标识，默认安装 `latest`。
::

::field{name="--no-mount" type="boolean"}
跳过安装后的自动挂载步骤。
::

::field{name="--hidden" type="boolean"}
为本次安装成功的技能写入本地 Git 隐匿规则。
::

::field{name="-h, --help" type="boolean"}
打印安装脚本帮助信息并正常退出。
::
:::

## 技能集合

:::card-group
::card{title="Coding 编码规范集合" to="/skills/coding"}
覆盖 TypeScript / JavaScript、Nuxt / Vue 逻辑、Nuxt UI / UnoCSS 样式与 Bash / Shell 脚本四项领域规范。
::
:::
