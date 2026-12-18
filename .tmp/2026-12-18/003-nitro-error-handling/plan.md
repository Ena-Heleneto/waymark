# 欧洲站 Nitro 业务错误处理实施计划

**Git 分支** `feature-europe-combine` · **功能目录** `specs/europe/003-nitro-error-handling`  
**修订日期** 2026-12-08 · **输入** [功能规格](spec.md) · [用户流程图](requirements/raw/2026-12-01-logic-flow.md)

## 摘要

Nitro 服务端插件在启动时登记错误事件类，将只读映射表挂到 `nitroApp.businessErrorTable`。站点的 `defineBusinessEventHandler` 读取这张表，等待业务回调，按标记和事件名称分发触发异常。接口通过 `throwError` 触发，Service 直接调用驱动静态 `trigger()`。命中时驱动创建实例，包装器执行 `handle(event)`。未命中或实例创建、处理失败时，以 HTTP 200 返回 `60000` 默认信封，并记录服务端原因。

先验证驱动与两种触发方式，再验证生产环境兜底，最后接入首条真实路由 `POST /v1/address/template`。 [服务端与 HTTP 契约](contracts/server-errors.md)

## 当前实现与续接点

2026-12-08 当前路由已接入包装器，登记逻辑已合入 `server/modules/business-errors.ts` 的虚拟启动插件；地址模板统一读取 `default.json`。已修复两份单测，按用户选择保持读取拒绝的 HTTP 200／`60000` 和原始日志。历史国家映射读取及拒绝转事件的步骤以现行契约替代。 [修复记录](implementation/T012.md) · [现行契约](contracts/server-errors.md#首轮接入基线)

随后完成 T008～T010：专用 `error-boundary` 项目真实生产构建后 12 个 HTTP 用例全部通过，77 个相关单测及定向类型、lint 检查通过。逐例诊断已落盘，正常与失败运行均确认宿主清理。现有包装器满足生产兜底契约，无需改动业务实现。下一步为 T011～T015，对当前实际地址模板路由做 Nitro HTTP 验收，并复核 T006 声明状态。 [生产验收记录](implementation/T010.md#验证记录)

### 2026-12-01 历史进度

2026-12-01 用户同意暂用 `server/modules` 收集声明，在错误表生成后要求实现包装器。登记、命名触发与包装器的 24 个 Vitest 用例通过。独立 Nuxt `node-server` 产物也已验证启动登记和八个兜底请求。 [登记验证](implementation/T019.md#服务端插件用例) · [包装器验证](implementation/T007.md#验收记录)

首条接入使用地址模板路由，已用实际路由和 Service 的 H3 内存请求复核迁移前回包。T006 声明 `address-template-unavailable`。按 T008 至 T010 完成专用生产项目验收后，T011 至 T015 记录实际 Nitro 基线、迁移路由及 Service，并对照接入结果。 [首轮接入基线](contracts/server-errors.md#首轮接入基线) · [任务清单](tasks.md)

`server/modules/business-errors.ts` 由 Nitro 自动加载。它扫描 `server/errors/*.error.ts`，在构建目录生成带静态导入的 TypeScript 列表，并为打包器和服务端 TypeScript 提供 `#business-error-declarations` 别名。Nitro 插件启动时读取列表、校验和挂载错误表。新增错误声明随下一次构建纳入。 [收集方式与实测](research.md#错误声明的收集方式)

## 技术背景

| 项目         | 采用的基线                                                                         |
| ------------ | ---------------------------------------------------------------------------------- |
| 语言与运行时 | TypeScript 6.0.3、ESM。核对环境为 Node 24.22.2、pnpm 12.5.1。                      |
| 应用及依赖   | Nuxt 与 `@nuxt/nitro-server` 4.6.4、Nitro 2.13.6、H3 1.15.11。沿用 Zod 3.25.76。   |
| 状态         | 进程内只读声明表。触发记录、实例及当前 event 随请求存续。                          |
| 测试         | Vitest 4.1.11 的站点 `unit` 项目和 Playwright 1.64.0 的专用 HTTP 验收入口。        |
| 适用范围     | 欧洲站 JSON 业务路由。本轮计划以地址模板为首条接入，保留 T001 与 T002 的验证入口。 |

## 总体设计

1. **登记和建表**。构建模块生成错误声明导入，Nitro 启动插件在默认导出回调中校验声明并挂载 `nitroApp.businessErrorTable`。构造错误事件实例时接收本次抛错的信息。 [建表研究](research.md#由-nitro-插件登记错误事件)
2. **触发和实例化**。错误事件类继承默认导出的 `BusinessErrorDriver`，以 `eventName` 声明内部名称。驱动静态 `trigger()` 产生带驱动标记、名称、参数和可选 `cause` 的异常。路由回调的 `throwError` 委托给同一个静态入口。包装器按名称查表后，由驱动创建本次声明实例。 [数据模型](data-model.md)
3. **返回和诊断**。回调完成时直接交付结果。命中且成功处理时沿用当前 HTTP 状态并组装业务信封。未匹配或处理失败时包装器重设 HTTP 200，返回 `60000` 信封，沿用欧洲站服务端日志通道记录原始原因。原生 H3 异常只要被包装器捕获也按该规则处理。 [兜底研究](research.md#包装器返回固定业务兜底)

## 宪章检查

| 条款                | 本轮复核                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| I、II、V 范围与产物 | 逻辑流程图按原文收入需求目录，以用户的 H3 兜底确认补齐边界。同步本功能规格、计划、契约、验收及受影响的任务。 |
| III、IV 闭环与验证  | 核对了已安装框架和 HTTP 状态重设探针。将共享触发标记、真实生产兜底及诊断取证纳入接入前验证。                 |
| VI、VII 任务与协作  | 保存已完成任务和历史证据，为新触发模型增加测试任务。本轮交付规划，实施方案由用户逐项参与确认。               |

[项目宪章](../../../.specify/memory/constitution.md)

## 项目结构

| 计划落点                                                                                                             | 职责                                                                         |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `apps/europe/server/utils/business-error-driver.ts`                                                                  | 默认导出一个驱动类，保存每次实例的参数与原因，并负责触发标记和创建声明实例。 |
| `apps/europe/server/modules/business-errors.ts`                                                                      | 构建时收集错误声明并生成虚拟插件，在 Nitro 启动时校验、登记和挂载只读表。   |
| `apps/europe/server/shims.d.ts`                                                                                      | 定义 `NitroApp` 错误表泛型及表项类型。                                       |
| `apps/europe/server/errors/address-template-unavailable.error.ts`                                                    | 声明首条地址模板业务失败。                                                   |
| `apps/europe/server/handlers/define-business-event-handler.ts`                                                       | 统一路由入口及其 `throwError`、按名分发、原样返回与默认业务错误。            |
| `apps/europe/server/routes/v1/address/template.post.ts` 与 `apps/europe/server/services/address/template.service.ts` | 首条接入，验证字段失败及模板不可用事件；读取拒绝原样传播后进入 60000 兜底。 |
| `apps/europe/test/unit/`、`test/fixtures/nitro-error-handling/`、`test/nitro/`、`test/tooling/`                      | 驱动和路由测试、本机生产宿主、真实地址模板验证及专用 Playwright 入口。       |

## 实施顺序与依赖

1. 验证构建模块收集、启动插件建表及重名校验，后续按用户确认推进跨路由和 Service 的触发标记。
2. 在确定首条声明前重查生效地址模板契约。包装器使用 `NitroApp` 的错误表，以隔离 H3 请求验证触发、原样返回、状态、数据和并发隔离。
3. 用独立 Nuxt 生产宿主加载实际包装器和受控声明表。验证未命中及处理失败固定回包、HTTP 状态重设和服务端诊断。通过后进入真实路由接入。
4. 复用历史接入前证据，对当前已接入的地址模板实际发起 Nitro 请求，核对默认模板成功、参数错误、模板不可用、读取拒绝及畸形 JSON，汇总证据并清理临时产物。

闭环职责、验证前置与对应任务见 [业务闭环](mvu.md)。执行命令见 [验证指南](quickstart.md)。
