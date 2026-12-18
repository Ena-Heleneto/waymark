# 业务流程图：买家申请订单退款

> 对应场景：[scenario.md](./scenario.md) · 对应技术图：[technical.md](./technical.md)。

```mermaid
flowchart TD
    Start["买家：点击申请退款"] --> Shipped{"订单是否已发货"}
    Shipped -->|未发货，走仅退款免审核| RefundDone["原路退款并关闭订单"]
    Shipped -->|已发货| Within7{"签收是否在 7 天内"}
    Within7 -->|超过 7 天| ContactCS["不可在线申请，提示联系人工客服"]
    Within7 -->|7 天内| Submit["买家：填写原因提交退货退款"]
    Submit --> Audit{"商家客服：审核申请"}
    Audit -->|驳回并说明原因| CheckRetry{"重申是否未满 2 次"}
    CheckRetry -->|未满 2 次| EditResubmit["买家：修改原因重新提交"]
    EditResubmit --> Audit
    CheckRetry -->|已达上限| AppealCS["转人工申诉处理"]
    Audit -->|同意| ReturnGoods{"买家：3 天内寄回并填单号"}
    ReturnGoods -->|超时未寄回| AutoCancel["自动取消本次售后"]
    ReturnGoods -->|按期寄回| Inspect{"商家客服：收货验货"}
    Inspect -->|验货通过| RefundDone
    Inspect -->|验货不通过| RejectCS["拒收并转人工客服介入"]
```

本图仅描述买家与商家客服可感知的售后流转、时效与结果，不涉及售后表结构、定时任务、支付渠道回调或告警日志等技术实现。
