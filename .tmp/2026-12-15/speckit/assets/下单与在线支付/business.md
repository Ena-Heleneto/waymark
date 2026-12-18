# 业务流程图：买家提交订单与在线支付

> 对应场景：[scenario.md](./scenario.md) · 对应技术图：[technical.md](./technical.md)。

```mermaid
flowchart TD
    Start["买家：核对商品与地址后点击提交订单"] --> CheckValid{"核对收货地址与商品库存"}
    CheckValid -->|地址缺失或库存不足| FixOrder["提示具体缺项并留在结算页修改"]
    CheckValid -->|核对通过| CreateOrder["生成待支付订单并进入收银台（15 分钟有效）"]
    CreateOrder --> PayAction{"买家：选择支付方式或取消订单"}
    PayAction -->|主动取消订单| Closed["订单关闭并释放占用库存"]
    PayAction -->|超过 15 分钟未支付| Closed
    PayAction -->|发起支付| PayResult{"支付结果"}
    PayResult -->|支付失败或余额不足| RetryTip["提示失败原因，允许更换方式重新支付"]
    RetryTip --> PayAction
    PayResult -->|支付成功| Paid["订单转为待发货并展示下单成功页"]
```

本图仅描述买家下单与支付过程中的可见状态与结果，不涉及库存锁、延时队列或支付回调幂等校验等技术实现。
