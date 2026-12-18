# 技术流程图：订单列表筛选导出

> 对应场景：[scenario.md](./scenario.md) · 对应业务图：[business.md](./business.md) · 粒度正反例：[technical-粒度对比.md](./technical-粒度对比.md)。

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

前端请求显式剥离分页参数；后端复用现有订单筛选口径与门店权限判定，导出期间基于查询快照流式输出防错位。
