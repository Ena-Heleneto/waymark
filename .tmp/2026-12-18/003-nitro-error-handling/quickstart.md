# 欧洲站错误处理验证指南

在仓库根目录运行。使用仓库锁文件及根配置的 pnpm 12.5.1。本功能沿用欧洲站现有 Nuxt、Vitest、Playwright 和本机资产。以下用例对应流程图修订后的验收。 [框架与基线证据](research.md)

## 先验证驱动与包装器

```bash
pnpm --filter europe exec vitest run --project unit test/unit/nitro-error-handling.test.ts --coverage.enabled=false
```

- 用启动插件的建表逻辑登记两个名称不同、公开业务码相同的声明。核对只读查表、同一类重复引用只登记一次及另一个同名类报错。用请求参数构造实例，核对各自参数和登记名称的读取次数。后续触发用例核对普通同名错误与附加相似字段的错误缺少驱动标记。
- 对同一事件执行路由 `throwError`、Service 静态 `trigger()` 直接传播、接口捕获后原样重抛。核对异常身份、当前 event、参数、可选原因、一次处理及等价输出。接口捕获并直接返回时校验回包与零次声明处理。
- 匹配处理成功时，分别核对框架默认 HTTP 200、已有 409 和声明设置 422。数据覆盖缺省 `null`、事件定义、触发传入的 `safeParse` 可公开字段及 `0`、`false`、空字符串。用测试屏障交叠同一声明的两次请求，核对各自参数和 event。
- 正常结果和带非空 `data` 的下游失败信封原样交付。 [对外响应](contracts/server-errors.md#对外响应)

## 核对真实生产错误边界

```bash
pnpm --filter europe exec playwright test --config test/tooling/nitro-error-handling.playwright.config.ts --project error-boundary
```

`test/nitro/production-host.ts` 将夹具复制到独占系统临时目录，再按原布局复制欧洲站当前驱动、包装器、`server/modules/business-errors.ts` 和类型，复用站点已安装依赖构建独立 Nuxt `node-server` 宿主。模块扫描受控 `server/errors/*.error.ts` 并生成虚拟启动插件，运行时校验及挂载真实错误表。启动产物时使用本机临时端口，设置 `NODE_ENV=production`、`NITRO_HOST=127.0.0.1`、相应的 `NITRO_PORT`，关闭 `DEBUG` 并捕获输出。只用 TCP 探测就绪，首个 HTTP 请求验证生产模式、只读错误表及四个声明；测试完成或失败时关闭进程并删除临时宿主。

- 发送 `Accept: application/json`。原生入口抛出的 H3 418 是对照。包装器内同样的 H3 418、普通异常、未知名称、实例创建失败、处理同步抛出及异步拒绝均应为 HTTP 200，响应精确等于默认三字段信封。同步处理失败前设置其他状态，异步拒绝至少覆盖一个可区分的非 `Error` 值。
- 用 Service 静态入口的成功匹配场景复核触发参数、当前请求及原始 `cause`。验证宿主的实际驱动标记和登记表可被包装器共同消费。
- 逐例用不同合成标记比对响应和服务端日志。对应原始消息、堆栈和原因链仅用于服务端诊断。记录非 `Error` 拒绝值及重设为 200 的实际证据。 [默认信封与诊断](contracts/server-errors.md#对外响应)

2026-12-08 已完成 12 个 HTTP 用例，另覆盖路由触发、普通同名异常和原始字节形式的畸形 JSON。实例创建及处理失败同时断言原始触发异常和处理阶段异常，诊断等待覆盖后续输出。构建、运行及生命周期保存在专用结果目录的 `host-0/`；每例的 `server-diagnostics.log` 保存在各自用例目录。 [实际结果与审查修正](implementation/T010.md#验证记录)

## 对照欧洲站真实地址模板路由

```bash
pnpm --filter europe exec playwright test --config test/tooling/nitro-error-handling.playwright.config.ts --project address-template
```

接入前事实沿用 T006 的历史记录，对当前已接入的欧洲站 Nitro 路由请求 `POST /v1/address/template`。非空白字符串国家码统一得到默认模板，字段无效 JSON 为 `60001`，默认模板不可用为 `70001`；畸形 JSON 为 HTTP 200 和默认 `60000` 信封。历史 H3 400 仅作为接入前对照，不通过回退当前代码重做迁移。

在隔离存储中复核 `templates/default.json` 读取次数：有效输入、模板不可用及读取拒绝各一次，字段失败和畸形 JSON 各零次。读取为 `null`、字段列表非数组或为空时为 `70001`。用户已确认读取拒绝保持 `60000`，核对原始异常对象、已有原因链及非 `Error` 拒绝值留在服务端诊断，对外仅返回默认信封。 [首轮接入基线](contracts/server-errors.md#首轮接入基线) · [本轮单测修复](implementation/T012.md)

## 记录实际结果

在原任务的实施记录保存命令、环境、具体输入、退出状态、通过数量及脱敏回包和诊断证据。依次确认驱动分发、真实生产宿主兜底、实际地址模板接入。 [业务闭环](mvu.md)
