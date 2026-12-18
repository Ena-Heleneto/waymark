# 技术流程图粒度对比：后端单接口（`POST /v1/address/template`）

> 对应场景：[scenario.md](./scenario.md) · 极简正例：[technical.md](./technical.md)。用于对照「合太粗 / 拆太细 / 卡边界」三种切分粒度。

## 反例 1：合太粗（看不出分支和失败在哪发生）

```mermaid
flowchart TD
    Req["POST /v1/address/template"] --> Handle["校验参数并读取默认模板"]
    Handle -->|成功| Ok["返回模板数据"]
    Handle -->|失败| Err["返回错误"]
```

- **问题**：整段逻辑被压成一个黑盒，看不出哪一步报 `60001`、哪一步报 `70001`、哪一步走 `60000` 兜底，也看不出路由与 Service 的职责边界。

## 反例 2：拆太细（把内部代码逐行翻成方块）

```mermaid
flowchart TD
    Req["收到请求"] --> ReadBody["readBody()"]
    ReadBody --> CallZod["调用 schema.safeParse()"]
    CallZod --> CheckRes{"success === true?"}
    CheckRes -->|false| MapIssues["提取 Zod issues"]
    MapIssues --> CallThrow["throwError('invalid-params')"]
    CheckRes -->|true| CallSvc["调 templateService"]
    CallSvc --> ReadFile["读 default.json"]
    ReadFile --> ParseJson["JSON.parse()"]
    ParseJson --> CheckFields["检查 template 字段数组"]
    CheckFields --> WrapObj["拼装 { countryId, template }"]
    WrapObj --> Ret["return"]
```

- **问题**：`CallZod → CheckRes → MapIssues`、`ReadFile → ParseJson`、`WrapObj → Ret` 都是同一模块内一路顺跑的内部小步骤，拆成这么多框反而把真正关键的故障分支埋掉了。

## 正例：卡在边界上（只拆“换模块 / 有不同分支或失败出口”的地方）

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

- **为什么这样拆**：`解析请求体`、`Zod 校验`、`Service 读文件`、`校验模板` 这几步分别跨了模块（路由 → Service）或对应不同的失败出口（`60000` vs `60001` vs `70001`）。
- **为什么这样合**：“提取 Zod issues 组装参数”“`JSON.parse` 与拼装返回对象”都在同一模块内无分叉顺跑，不单独拆框。
