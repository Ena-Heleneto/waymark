# 欧洲站 Nitro 业务错误处理研究

**修订日期** 2026-12-01  
**证据范围** 当前工作副本、已安装框架、历史实施记录与 H3 内存探针。实际功能的运行证据在后续任务中按验收指南取得。 [验证指南](quickstart.md)

## 依赖基线

从欧洲站的包导入方逐级解析确认 Nuxt 与 `@nuxt/nitro-server` 为 4.6.4，实际服务端 Nitro 为 2.13.6，H3 为 1.15.11。研究环境 Node 24.22.2、pnpm 12.5.1，沿用 TypeScript、Vitest、Playwright 和 Zod。专用宿主已验证在生产构建中能在 `await` 后读取本次 Nitro 请求。 [欧洲站依赖](../../../apps/europe/package.json) · [Nuxt 宿主证据](implementation/T002.md)

## 由 Nitro 插件登记错误事件

**决定** `server/plugins/business-error.plugin.ts` 在 Nitro 启动时通过默认导出回调校验错误声明并挂载 `nitroApp.businessErrorTable`。包装器查阅该表，基类构造函数保存当前请求的参数和原因。

**依据** Nitro 在分发请求之前执行服务端插件。生产探针从 `NitroApp` 取类并构造实例，观测到元数据只在启动时读取一次。 [插件实施记录](implementation/T004.md#服务端插件登记) · [生产探针](implementation/T019.md#服务端插件用例)

## 错误声明的收集方式

**暂定实现** Nitro 2.13.6 自动扫描 `server/modules`。`business-errors.ts` 通过 `types:extend` 在构建目录生成 `server/errors/*.error.ts` 的静态导入。打包器和服务端 TypeScript 使用同一个生成文件，运行时插件按名称登记声明。 [Nitro 模块扫描源码](https://github.com/nitrojs/nitro/blob/v2.13.6/src/core/scan.ts) · [构建模块](../../../apps/europe/server/modules/business-errors.ts)

**插件内扫描实测** 在 Nuxt 4.6.4、Nitro 2.13.6 的独立宿主中，服务端插件调用 `import.meta.glob('../errors/*.error.ts', { eager: true, import: 'default' })`。构建成功，Node 启动时报 `TypeError: globalThis._importMeta_.glob is not a function` 并以状态 1 退出。Vite 将 `import.meta.glob` 定义为构建时处理的语法。临时宿主已清理。 [Vite Glob Import 说明](https://vite.dev/guide/features.html#glob-import-caveats)

**方案依据** 首版在 Nuxt 配置中生成虚拟模块，并为它手写类型声明。构建模块原型改为在生成类型时输出实际 TypeScript 文件，通过独立生产打包、服务端类型检查和两条声明的首次请求查表验证。2026-12-01 用户同意暂用该方案。 [续接点](plan.md#当前实现与续接点) · [模块实施记录](implementation/T004.md#nitro-构建模块收集声明)

## 两种触发路径共用驱动标记

**决定** 在单个默认导出的驱动类内用私有 `WeakMap` 将触发异常与名称和参数关联。Service 调用静态 `trigger()`，包装器提供的 `throwError` 委托给它。匹配时按身份读取记录，再用名称查表并创建本次声明实例。可选 `cause` 使用原生错误原因携带。

**依据** 同一个抛出值向上传播或被原样重抛时保有身份，驱动能取回同一笔触发信息。普通异常的消息、外加同名字段及公开业务码均可由调用路径产生，因此识别依据是驱动的标记。此前审阅版实际运行过逐表标记和路由分发，其用例覆盖的是当时的入口及 HTTP 500 契约。共用驱动标记、Service 路径和新兜底需要新的验证证据。 [首版历史证据](implementation/T004.md#首版验证记录)

## 包装器返回固定业务兜底

**决定** 包装器等待业务回调并直接返回其结果。匹配且处理成功时沿用现有响应状态和事件公开数据。未命中或实例创建、处理失败时重设 HTTP 200，返回 `{ rt_code: 60000, rt_msg: '请求处理失败', data: null }`。服务端记录原始异常或拒绝原因，响应保持三字段信封。用户确认此规则覆盖包装器捕获的原生 H3 异常。 [用户澄清](spec.md#clarifications)

**证据** H3 1.15.11 内存探针向未包装的 `readBody` 提交畸形 JSON `{`，得到 HTTP 400。随后在处理器先设置 422、捕获同样的原生 H3 400 后调用 `setResponseStatus(event, 200, 'OK')`，观察到 HTTP 200 和准确的 `60000` 信封。Node 探针确认 `new Error(message, { cause: false })` 的 `cause` 保留为 `false`。这些框架行为支持状态重设及原值保留，真实 Nuxt 的 HTTP 结果和诊断输出在生产宿主验收。 [验证指南](quickstart.md#核对真实生产错误边界)

**诊断设计** 复用欧洲站的服务端 `consola` 日志通道。按当前请求记录原始触发原因或处置失败原因，原值及已有消息、堆栈和原因链保留在服务端。处理失败时可同时定位原触发与本次处理失败。接入前验证普通错误、未知名称、原生 H3 错误、实例创建失败、设状态后失败及非 `Error` 拒绝的输出。 [欧洲站 Nitro 配置](../../../apps/europe/nuxt.config.ts)

## 从声明得到本次请求的公开数据

声明实例通过 `handle(event)` 读取当前请求和触发参数，返回契约允许公开的 JSON 值。包装器用 `result ?? null` 表达缺省数据，同时保留 `0`、`false` 和空字符串。声明负责从 `safeParse` 信息选择可公开字段。交叠请求应各自得到本次参数和当前 event 的结果。 [澄清记录](spec.md#clarifications) · [业务信封类型](../../../apps/europe/shared/types/request.d.ts)

## 以地址模板接口验证真实调用

**当前快照** 地址模板在有效国家码时返回成功和空字符串。字段失败及配置读取拒绝返回 `60001`、现有消息和 `null`，配置读到 `null` 时按成功路径处理，畸形 JSON 为原生 400。声明前重新核对当前生效契约。 [首轮接入基线](contracts/server-errors.md#首轮接入基线)

**规划变化** 路由通过 `throwError` 迁移 `safeParse` 失败，Service 用 `trigger()` 迁移已识别的读取拒绝并携带原原因。畸形 JSON 交由包装器捕获并返回新兜底。地址业务规格和旧单测包含模板结构及其他业务码预期，以真实路由的接入前记录判断当时生效的成功及已知业务失败契约。 [地址路由](../../../apps/europe/server/routes/v1/address/template.post.ts) · [地址业务契约](../002-requirement-placeholder/contracts/address-forms.md#模板查询)
