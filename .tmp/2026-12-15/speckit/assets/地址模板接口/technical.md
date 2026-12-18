# 技术流程图：地址模板接口（`POST /v1/address/template`）

> 对应场景：[scenario.md](./scenario.md) · 对应业务图：[business.md](./business.md) · 粒度正反例：[technical-粒度对比.md](./technical-粒度对比.md)。

```mermaid
flowchart TD
    Req["POST /v1/address/template"] --> Parse["路由：读取并解析请求体"]
    Parse -->|"畸形 JSON（H3 异常）"| Fallback["包装器兜底：HTTP 200 / 60000"]
    Parse -->|解析成功| Validate{"路由：Zod 校验入参"}
    Validate -->|不通过| ErrParam["throwError('invalid-params') → 60001"]
    Validate -->|通过| Svc["Service：读取 default.json"]
    Svc -->|读取抛异常| Fallback
    Svc -->|读取成功| CheckTpl{"Service：校验默认模板有效"}
    CheckTpl -->|缺失或字段无效| ErrTpl["trigger('address-template-unavailable') → 70001"]
    CheckTpl -->|有效| Ok["原样交付 { countryId: 'default', template }"]
    Fallback -. 记录原始异常 .-> Log["服务端诊断"]
```

路由入口使用 `defineBusinessEventHandler`，与 Service 共用驱动标记；详细契约见 [003-nitro-error-handling/contracts/server-errors.md](../../../../2026-12-18/003-nitro-error-handling/contracts/server-errors.md)。
