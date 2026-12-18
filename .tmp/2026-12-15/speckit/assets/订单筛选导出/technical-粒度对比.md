# 技术流程图粒度对比：前后端跨端异步流程（订单列表筛选导出）

> 对应场景：[scenario.md](./scenario.md) · 极简正例：[technical.md](./technical.md)。用于对照「合太粗 / 拆太细 / 卡边界」三种切分粒度。

## 反例 1：合太粗（跨端状态、拦截点和异常恢复全丢失）

```mermaid
flowchart TD
    Click["用户点击导出"] --> Export["后端查询并导出订单"]
    Export -->|成功| Download["下载表格文件"]
    Export -->|失败| Toast["提示导出失败"]
```

- **问题**：看不出前端怎么防重复点击、后端在哪拦 0 条或超 10,000 条上限、为什么导出不受分页限制，也看不出失败后按钮状态和筛选条件怎么恢复。

## 反例 2：拆太细（满屏代码步骤，重点被淹没）

```mermaid
flowchart TD
    Click["onClickExport()"] --> SetLock["loading.value = true"]
    SetLock --> BuildParams["复制 filters 并删除 page/pageSize"]
    BuildParams --> PostApi["$fetch('/api/orders/export')"]
    PostApi --> Auth["getSessionUser()"]
    Auth --> Scope["拼接门店权限 SQL"]
    Scope --> CountSql["SELECT COUNT(*)"]
    CountSql --> CheckZero{"count === 0?"}
    CheckZero -->|是| RetZero["返回 400"]
    CheckZero -->|否| CheckMax{"count > 10000?"}
    CheckMax -->|是| RetMax["返回 400"]
    CheckMax -->|否| SelectSql["SELECT 订单明细"]
    SelectSql --> NewBook["new ExcelJS.Workbook()"]
    NewBook --> FormatCol["格式化金额两位小数"]
    FormatCol --> WriteBuf["workbook.xlsx.writeBuffer()"]
    WriteBuf --> MakeBlob["new Blob() 创建下载链接"]
    MakeBlob --> TriggerA["a.click() 触发下载"]
    TriggerA --> Unlock["loading.value = false"]
```

- **问题**：`SetLock → BuildParams`、`Auth → Scope`、`NewBook → FormatCol → WriteBuf`、`MakeBlob → TriggerA` 都是顺着执行的代码明细，拆开只会拉长链路、淹没真正的边界与故障点。

## 正例：卡在边界上（前后端交接 + 关键拦截点 + 异常恢复闭环）

```mermaid
flowchart TD
    Click["前端：点击导出"] --> Guard{"前端：检查导出锁"}
    Guard -->|导出中| Ignore["忽略重复点击"]
    Guard -->|空闲| Send["前端：加锁并带筛选与排序参数发请求（剔除分页）"]
    Send --> Auth{"后端：校验门店权限与筛选参数"}
    Auth -->|无权或参数非法| FailUi["前端：释放锁并提示原因（保留筛选条件，支持重试）"]
    Auth -->|通过| Count{"后端：按条件统计命中总数"}
    Count -->|0 条| EmptyTip["前端：释放锁并提示无符合条件订单"]
    Count -->|超过 10000 条| LimitTip["前端：释放锁并提示上限与缩小范围"]
    Count -->|1 至 10000 条| Snapshot["后端：生成结果快照并流式写出表格"]
    Snapshot -->|生成或传输中断| FailUi
    Snapshot -->|流式传输完成| Done["前端：触发文件下载并释放锁"]
    Auth -. 权限或参数异常 .-> Log["服务端诊断"]
    Snapshot -. 导出中断异常 .-> Log
```

- **为什么这样拆**：前后端切换（前端发请求 / 后端校验统计 / 后端写出 / 前端接收下载与释放锁）、重复点击锁、权限拦截、0 条与超限分支、流式中断恢复，每一处要么跨端、要么流向不同。
- **为什么这样合**：“复制并清理分页参数”“拼门店 SQL”“建工作簿 + 格式化金额列 + 写缓冲”“建 Blob + 触发 `a.click()`”都在同一端无分叉顺跑，不单独拆框。
