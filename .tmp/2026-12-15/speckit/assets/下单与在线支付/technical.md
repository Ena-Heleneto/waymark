# 技术流程图：买家提交订单与在线支付

> 对应场景：[scenario.md](./scenario.md) · 对应业务图：[business.md](./business.md)。

```mermaid
flowchart TD
    Submit["前端：提交订单结算信息"] --> PreCheck{"订单 Service：校验地址与实时库存"}
    PreCheck -->|地址缺失或库存不足| BackFix["前端：高亮缺项并停留在结算页"]
    PreCheck -->|通过| LockCreate["订单 Service：预占库存、建待支付单并投递 15 分钟延时关单"]
    LockCreate -->|库存并发扣减冲突| BackFix
    LockCreate -->|创建成功| Cashier{"前端：收银台选择支付方式或取消"}
    Cashier -->|用户主动取消| CloseRelease["订单 Service：关闭订单并释放预占库存"]
    Cashier -->|15 分钟延时任务触发且未支付| CloseRelease
    Cashier -->|发起支付| PayGateway["支付网关：拉起支付并等待异步回调"]
    PayGateway -->|支付失败或余额不足| FailTip["前端：提示失败原因并留在收银台换方式重试"]
    FailTip --> Cashier
    PayGateway -->|支付成功回调| MarkPaid["订单 Service：幂等校验并更新为待发货"]
    MarkPaid --> SuccessPage["前端：跳转下单成功页"]
    CloseRelease -. 记录关单原因与库存回滚 .-> Log["服务端诊断日志"]
    PayGateway -. 记录支付渠道异常 .-> Log
```

下单时预占库存防超卖；主动取消与 15 分钟延时关单走同一库存释放逻辑；支付网关异步回调须做幂等校验防重复改单。
