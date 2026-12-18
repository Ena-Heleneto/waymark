# 业务流程图：运营批量修改订单状态

> 对应场景：[scenario.md](./scenario.md) · 对应技术图：[technical.md](./technical.md)。

```mermaid
flowchart TD
    Start["运营：勾选订单并选择目标状态"] --> CheckEmpty{"是否勾选至少 1 条订单"}
    CheckEmpty -->|未勾选| TipEmpty["提示请先勾选订单"]
    CheckEmpty -->|已勾选| Preview{"核对可流转与状态不符订单"}
    Preview -->|全部不可流转| AllSkip["提示无可修改订单及原因"]
    Preview -->|存在可修改订单| Confirm{"弹窗展示可改与跳过条数，等待确认"}
    Confirm -->|取消| Cancel["保持原状态不变"]
    Confirm -->|确认修改| Execute{"批量更新允许流转的订单"}
    Execute -->|全部成功| DoneAll["刷新列表并提示全部修改成功"]
    Execute -->|部分成功或有跳过| DonePart["展示成功与失败/跳过明细（支持查看原因与重试）"]
    Execute -->|更新异常中断| Fail["提示中断原因并说明已生效与未处理范围"]
```

本图仅描述运营人员可感知的勾选、确认与结果反馈，不涉及预检接口、并发锁或审计日志等技术实现。
