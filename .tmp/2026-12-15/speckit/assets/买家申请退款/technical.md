# 技术流程图：买家申请订单退款

> 对应场景：[scenario.md](./scenario.md) · 对应业务图：[business.md](./business.md)。

```mermaid
flowchart TD
    Req["买家端：提交退款申请"] --> LoadOrder["售后 Service：查询订单与历史售后记录"]
    LoadOrder --> CheckShip{"校验发货状态与签收时效"}
    CheckShip -->|未发货| RefundPay["支付渠道：发起原路退款"]
    CheckShip -->|已发货且超 7 天| Reject7d["返回不可在线申请（引导人工客服）"]
    CheckShip -->|已发货且 7 天内| CreateAS["售后 Service：创建退货单（待审核）"]
    CreateAS --> AuditApi["商家端：提交审核结果"]
    AuditApi --> AuditBranch{"审核判定"}
    AuditBranch -->|驳回| RetryCheck{"校验历史重申次数"}
    RetryCheck -->|未满 2 次| Reapply["买家端：更新原因并重置为待审核"]
    Reapply --> AuditApi
    RetryCheck -->|已达 2 次上限| CreateTicket["工单服务：创建人工申诉单"]
    AuditBranch -->|同意| WaitReturn["售后 Service：置为待寄回并投递 3 天延时取消任务"]
    WaitReturn -->|延时任务触发超时| CancelAS["售后 Service：自动关闭售后单"]
    WaitReturn -->|买家端回填物流单号| InspectApi["商家端：提交收货验货结果"]
    InspectApi --> InspectBranch{"验货判定"}
    InspectBranch -->|通过| RefundPay
    InspectBranch -->|不通过| CreateTicket
    RefundPay -->|退款成功| CloseOrder["订单 Service：更新退款完成并关闭订单"]
    RefundPay -->|渠道退款失败| RefundRetry["写入退款异常队列并触发告警"]
    CreateTicket -. 推送工单通知 .-> Notify["消息通知与服务端日志"]
    RefundRetry -. 记录渠道失败原因 .-> Notify
```

退货寄回超时由延时任务驱动自动关单；支付渠道退款失败独立落入异常重试队列并告警，防止售后状态与资金状态脱节。
