# 业务流程图：获取默认地址模板

> 对应场景：[scenario.md](./scenario.md) · 对应技术图：[technical.md](./technical.md)。

```mermaid
flowchart TD
    Start["调用方：请求获取地址模板"] --> CheckReq{"请求内容与参数是否合法"}
    CheckReq -->|格式损坏无法识别| DefaultErr["返回默认失败提示（60000）"]
    CheckReq -->|参数不合法| ParamErr["返回参数错误提示与不合法字段明细（60001）"]
    CheckReq -->|参数合法| LoadTpl{"默认地址模板是否可用"}
    LoadTpl -->|模板缺失或字段无效| Unavailable["返回模板不可用提示（70001）"]
    LoadTpl -->|读取过程异常| DefaultErr
    LoadTpl -->|模板可用| Success["返回默认地址模板数据"]
```

本图仅描述调用方可观察到的请求校验与返回结果，不涉及包装器、Zod、文件读取或日志等技术实现。
