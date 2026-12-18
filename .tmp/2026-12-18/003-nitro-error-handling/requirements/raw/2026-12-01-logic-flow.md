# 流程图

```mermaid
flowchart TD
    ErrorEventDriver["错误事件驱动"]
    ErrorEventDriver -->|派生出| ErrorEventClass["错误事件类"]
    ErrorEventDriver -->|生成| ErrorMappingTable["错误映射表"]
    ErrorEventClass -. 生成依据 .-> ErrorMappingTable

    subgraph BusinessApiWrapper ["业务接口包装器"]
        CatchError["catch 捕获异常"] --> IdentifyTrigger["按标记识别触发异常<br/>错误标识、参数、可选 cause"]
        IdentifyTrigger --> MatchError{"按错误标识查表<br/>是否命中？"}
        MatchError -->|命中| CreateErrorInstance["驱动创建错误声明实例"]
        MatchError -->|未命中| DefaultError["返回默认业务错误<br/>HTTP 200<br/>rt_code = 60000<br/>rt_msg = 请求处理失败<br/>data = null"]
        CreateErrorInstance --> HandleError["执行 handle(event)"]
        HandleError -->|处理成功| ErrorResponse["返回业务响应"]
        HandleError -->|处理失败| DefaultError
        DirectResponse["原样返回接口结果"]
    end

    Service["Service"] -->|"调用驱动静态 trigger() 抛错"| BusinessApiFile["接口文件（await Service）"]
    BusinessApiFile -->|"异常向上传播或 catch 后原样重抛"| CatchError
    BusinessApiFile -->|"调用包装器提供的 throwError(事件名)"| CatchError
    BusinessApiFile -->|"catch 后直接 return"| DirectResponse
    ErrorMappingTable -. 关联 .-> BusinessApiWrapper
    MatchError -. 触发 .-> ErrorEventClass
    CreateErrorInstance -. 保留原始 cause .-> ServerDiagnostics["服务端诊断"]
    DefaultError -. 保留失败原因 cause .-> ServerDiagnostics
```
