# 业务流程图：订单列表筛选导出

> 对应场景：[scenario.md](./scenario.md) · 对应技术图：[technical.md](./technical.md)。

```mermaid
flowchart TD
    Start["运营：在订单列表设置筛选并翻至任意页"] --> Click["点击“导出”按钮"]
    Click --> CheckCount{"符合当前筛选与门店权限的订单数"}
    CheckCount -->|0 条| Empty["按钮不可点或提示“无可导出订单”（不生成空文件）"]
    CheckCount -->|超过 10000 条| OverLimit["提示当前命中条数与 10000 条上限，引导缩小范围"]
    CheckCount -->|1 至 10000 条| Wait["页面展示导出进度（防止重复点击）"]
    Wait -->|网络或导出中断| Fail["提示失败原因，支持保留筛选条件直接重试"]
    Wait -->|导出完成| Download["下载包含全部符合条件订单的表格（排序与列表一致）"]
```

本图仅描述运营人员可感知的操作、业务判断与页面结果，不涉及前后端划分、接口协议、快照或日志等技术实现。
