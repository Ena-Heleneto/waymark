# 欧洲站 Nitro 错误处理流程

本图根据用户于 2026-12-01 提供的逻辑图整理。 [原始流程图](requirements/raw/2026-12-01-logic-flow.md)

```mermaid
flowchart TD
    Driver["错误事件驱动"] -->|派生| Decl["错误事件类"]
    Decl -->|构建模块收集| Boot["Nitro 启动插件校验并登记"]
    Boot --> Registry["NitroApp 的只读错误映射表"]
    Registry -->|包装器读取| Match

    Request["当前请求"] --> Route["包装器等待接口回调"]
    Route -->|正常返回| Direct["原样交付结果和当前状态"]
    Route -->|调用 throwError| Trigger["驱动静态 trigger()"]
    Route -->|await Service| Service["Service"]
    Service -->|"静态 trigger()"| Trigger
    Trigger --> Signal["标记异常：事件名称、参数、可选 cause"]
    Signal -->|异常传播或接口原样重抛| Catch["包装器捕获"]
    Signal -->|接口自行捕获并返回| Direct
    Route -->|其他异常| Catch

    Catch --> Match{"识别驱动标记并按名称查表"}
    Match -->|命中| Instance["驱动创建本次声明实例"]
    Instance -->|创建成功| Handle["handle(event)"]
    Handle -->|处理成功| Response["当前状态与声明业务信封"]
    Match -->|未命中，含原生 H3 异常| Fallback["HTTP 200，60000，请求处理失败，null"]
    Instance -->|创建失败| Fallback
    Handle -->|处理失败| Fallback
    Instance -. 保留原始 cause .-> Log["服务端诊断"]
    Fallback -. 保留失败原因 .-> Log
```

接口的 `throwError` 与 Service 的 `trigger()` 使用同一个驱动标记。路由使用 `defineBusinessEventHandler`，从 `nitroApp.businessErrorTable` 按事件名称查表。 [服务端契约](contracts/server-errors.md)
