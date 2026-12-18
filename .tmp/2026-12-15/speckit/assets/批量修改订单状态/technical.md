# 技术流程图：运营批量修改订单状态

> 对应场景：[scenario.md](./scenario.md) · 对应业务图：[business.md](./business.md)。

```mermaid
flowchart TD
    Click["前端：选择目标状态并点击批量修改"] --> Empty{"前端：校验是否已勾选订单"}
    Empty -->|未勾选| TipEmpty["前端：提示先勾选订单"]
    Empty -->|已勾选| DryRun["后端：按订单状态机预检目标列表"]
    DryRun --> CheckEligible{"是否存在允许流转的订单"}
    CheckEligible -->|全部不可流转| ShowNone["前端：提示无可修改订单及原因"]
    CheckEligible -->|含可流转订单| Modal{"前端：展示预检统计弹窗待确认"}
    Modal -->|取消| Abort["结束操作（不发起写请求）"]
    Modal -->|确认| BatchExec["后端：逐条校验并发版本号并更新状态"]
    BatchExec -->|全部更新成功| Refresh["前端：刷新订单列表并提示成功"]
    BatchExec -->|部分成功或含跳过| ReportPart["前端：展示成功与失败/跳过明细（支持仅重试失败 ID）"]
    BatchExec -->|批次执行异常中断| ReportBreak["前端：展示中断原因及已提交与未处理列表"]
    BatchExec -. 记录批量操作审计与失败原因 .-> Log["服务端审计日志"]
```

写操作前先经预检接口确认影响范围；实际执行时逐条复核状态机与并发版本号，防止预检到确认期间订单被并发修改。
