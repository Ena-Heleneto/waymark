---
description: 欧洲站 Nitro 业务错误处理任务清单
---

# 欧洲站 Nitro 业务错误处理任务清单

**输入** [功能规格](spec.md) · [实施计划](plan.md) · [研究记录](research.md) · [数据模型](data-model.md) · [接口契约](contracts/server-errors.md)

**验收依据** [验证指南](quickstart.md) · [业务闭环](mvu.md)

按依赖逐步实施，用户参与各任务方案。路径相对仓库根目录，`[P]` 表示共同前置具备后可独立准备。T001 至 T003 的完成事实按原验收留存，命名触发及新兜底由本轮任务验证。 [需求流程图](requirements/raw/2026-12-01-logic-flow.md)

**本轮范围** 2026-12-08 已完成 T008～T010 专用生产错误边界验收：12 个 HTTP 用例和 77 个相关单测通过，诊断与清理证据已记录。接下来按 T011～T015 验收当前真实地址模板路由，并复核 T006 声明状态。 [续接点](plan.md#当前实现与续接点) · [生产验收记录](implementation/T010.md#验证记录)

## 阶段 1 · 准备验证入口

- [x] T001 [P] 在 `apps/europe/test/tooling/nitro-error-handling.playwright.config.ts` 配置 `error-boundary` 与 `address-template` 项目，分别收集对应的 API 测试文件。测试结果写入 `apps/europe/test-results/nitro-error-handling/` 下各自的目录。 [实施方案](implementation/T001.md)
- [x] T002 [P] 在 `apps/europe/test/fixtures/nitro-error-handling/nuxt.config.ts` 配置专用 Nuxt 宿主，复用欧洲站的兼容级别和 Nitro 异步上下文，供独立的 Node 生产构建使用。 [实施方案](implementation/T002.md)

## 阶段 2 · 驱动、登记与触发标记

**验收** Nitro 启动插件按名称登记并提供只读表。同一类只登记一次，两个名称可共用公开码，两个类同名明确失败。标记携带本次参数和可选原因。

- [x] T003 在 `apps/europe/test/unit/nitro-error-handling.test.ts` 写错误表契约用例，覆盖不同标识、重复登记同一类或同标识类、普通错误和未登记子类的匹配结果。 [实施方案](implementation/T003.md)
- [x] T019 在 `apps/europe/test/unit/nitro-error-handling.test.ts` 和独立生产宿主验证插件启动登记、同类重复引用、同名不同类冲突及 NitroApp 首次查表。覆盖同业务码独立条目、静态 `trigger()` 的标记、参数、原原因和查名命中，验证普通同名错误无法取得触发记录。 [成表用例方案](implementation/T019.md)
- [x] T004 用 `apps/europe/server/modules/business-errors.ts` 在构建时收集声明，在 `apps/europe/server/plugins/business-error.plugin.ts` 校验声明及重名并挂载应用级错误表。在 `apps/europe/server/utils/business-error-driver.ts` 用单个默认导出类实现静态 `trigger()`、标记识别及命中后实例构造，执行 T019 用例。 [驱动设计草案](implementation/T004.md#驱动设计草案)

## 阶段 3 · 用户故事 1 接口和 Service 触发同一事件

**验收** 接口触发、Service 自然传播与原样重抛命中同一声明。核对当前请求、已有状态、声明设置及公开数据。 [验证入口](quickstart.md#先验证驱动与包装器)

- [x] T005 [US1] 在 `apps/europe/test/unit/nitro-error-handling.test.ts` 写 H3 隔离用例，覆盖 `throwError`、Service 静态触发传播及原样重抛、每次处理一次、HTTP 200／409／422、三种数据来源和并发隔离。验证带 `data` 的失败、正常结果及接口捕获后返回均原样交付。 [实施记录](implementation/T005.md)
- [ ] T006 [US1] 复核 `apps/europe/server/routes/v1/address/template.post.ts` 生效契约与接入前 H3 回包，按证据在 `apps/europe/server/errors/address-template-unavailable.error.ts` 声明对应事件，并验证 Nitro 启动后可按名称查表。 [声明试用方案](implementation/T006.md)
- [x] T007 [US1] 在 `apps/europe/server/handlers/define-business-event-handler.ts` 提供单一包装器入口与 `throwError`，从 `useNitroApp().businessErrorTable` 按名称查表。等待回调，原样交付其返回值。匹配后用驱动创建实例、执行一次 `handle(event)` 并交付业务信封。执行 T005 的匹配和返回用例。 [实施记录](implementation/T007.md)

## 阶段 4 · 用户故事 3 固定业务兜底与诊断

**验收** 在独立 Nuxt 生产宿主对照原生 H3 418，验证包装范围内的六类故障精确返回 HTTP 200／`60000`，逐例保留原始诊断。 [验证入口](quickstart.md#核对真实生产错误边界)

- [x] T008 [P] [US3] 在 `apps/europe/test/fixtures/nitro-error-handling/server/` 的 `errors/` 和 `routes/error-boundary.post.ts` 准备受控声明、Service 触发、原生对照及兜底场景。复用实际包装器和驱动，验证宿主启动时加载受控声明并挂载 NitroApp 错误表。场景包括 `ready`、`native-http`、`wrapped-http`、`unexpected`、`unregistered`、`constructor-throw`、`handler-throw`、`handler-reject`、`service-cause`。 [实施方案](implementation/T008.md)
- [x] T009 [P] [US3] 在 `apps/europe/test/nitro/error-boundary.spec.ts` 编写生产构建、就绪和 HTTP 用例。逐例核对精确默认信封与服务端原因，覆盖实例创建失败、设状态后抛出、非 `Error` 拒绝、同名普通错误和 Service 匹配时的原因。对照入口仍为原生 418。 [实施方案](implementation/T009.md)
- [x] T010 [US3] 在 `apps/europe/server/handlers/define-business-event-handler.ts` 实现未匹配、实例创建或处理失败的 HTTP 200／`60000` 返回与诊断。运行专用生产项目，记录状态重设、准确回包和原始原因证据。 [验收方案与记录](implementation/T010.md)

## 阶段 5 · 用户故事 2 首条真实路由及原样返回

**验收** 按 `POST /v1/address/template` 对照现行成功和已知业务失败契约，验证畸形 JSON 采用新兜底，隔离核对读取次数与路由自行返回。 [首轮接入基线](contracts/server-errors.md#首轮接入基线)

- [ ] T011 [P] [US2] 在 `apps/europe/test/nitro/address-template.spec.ts` 写真实成功、字段失败和畸形 JSON 用例，先运行未接入的实际 Nitro 路由记录状态及回包。若与 T006 复核不同，以生效契约同步声明和断言。
- [ ] T012 [P] [US2] 在 `apps/europe/test/unit/nitro-error-handling.test.ts` 用可控存储核对默认模板的读取次数、缺失及字段列表无效分支。按 2026-12-08 用户确认验证读取拒绝原样传播、包装器返回 `60000` 并记录原值，覆盖下游失败信封和路由捕获后返回。本轮先修复单测入口及断言，完整验收仍待复核。 [本次修复方案与记录](implementation/T012.md)
- [ ] T013 [US2] 复核 `apps/europe/server/services/address/template.service.ts` 的默认模板读取：缺失或字段列表无效通过驱动静态 `trigger()` 触发模板不可用事件；读取拒绝按 2026-12-08 用户确认原样传播，由包装器返回 `60000` 并记录原异常。保留统一默认模板的成功语义。 [确认与验证范围](implementation/T012.md)
- [ ] T014 [US2] 在 `apps/europe/server/routes/v1/address/template.post.ts` 使用统一包装器。在包装范围内读取请求体，字段校验失败由 `throwError` 触发。Service 的异常由 `await` 向包装器传播，畸形 JSON 按默认信封交付。
- [ ] T015 [US2] 运行 `apps/europe/test/nitro/address-template.spec.ts` 与 `apps/europe/test/unit/nitro-error-handling.test.ts` 相关用例。对照成功和业务失败的有效基线，记录畸形 JSON 从原生 400 转为 HTTP 200／`60000` 的实际结果及读取次数。

## 阶段 6 · 用户故事 4 新声明登记

- [ ] T016 [US4] 用同业务码的新名称验证插件启动时增加一条表项，并在 `apps/europe/test/unit/nitro-error-handling.test.ts` 验证包装器按名称命中各自的处理规则。复用 T019 的冲突断言。

## 阶段 7 · 综合验收与清理

- [ ] T017 依据 `specs/europe/003-nitro-error-handling/quickstart.md` 核对 SC-001 至 SC-005 真实证据，运行欧洲站类型与涉及文件的 lint 检查，保存命令、退出状态和结果。
- [ ] T018 对照 `apps/europe/test/tooling/nitro-error-handling.playwright.config.ts` 核对并清理本功能产生的宿主 `.nuxt/`、`.output/`、`apps/europe/test-results/nitro-error-handling/` 与临时调试件，记录处置与保留证据的引用。

## 依赖与执行顺序

```mermaid
flowchart TD
  Setup["准备验证入口 T001–T002"] --> Red["命名触发用例 T019"]
  Red --> Base["驱动 T004"]
  Base --> Dispatch["按名分发 T005–T007"]
  Dispatch --> Boundary["生产兜底 T008–T010"]
  Boundary --> Address["真实地址模板 T011–T015"]
  Dispatch --> Add["新增声明 T016"]
  Address --> Verify["综合验收 T017"]
  Add --> Verify
  Verify --> Clean["清理 T018"]
```

- T019 承接 T003 的新接口测试，先于 T004。T005 至 T007 形成使用同一表的匹配与原样返回路径。
- T008 与 T009 共用受控场景接口，可分别准备。T010 待宿主、用例和包装器就绪后验收生产兜底，再推进真实地址路由。
- T011 与 T012 可分别准备，接入改动按 T013、T014、T015 推进。T016 依赖可用驱动和包装器，与真实路由验收可分别安排。更新同一 Vitest 文件的任务顺序执行。

首个可验收增量为按名分发及原样交付。生产兜底诊断通过后，再接入真实路由。闭环结果由真实请求和控制用例共同证明。 [业务闭环](mvu.md)
