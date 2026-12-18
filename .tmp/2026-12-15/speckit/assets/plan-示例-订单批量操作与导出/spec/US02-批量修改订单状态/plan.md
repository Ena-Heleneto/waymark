# 方案补充：US02-批量修改订单状态

> - **上级方案**：[根级 plan.md](../../plan.md)
> - **故事规格与流程图**：[业务流程图](../../../批量修改订单状态/business.md) · [技术流程图](../../../批量修改订单状态/technical.md)

---

## 涉及源码目录

```text
server/
├── routes/api/orders/
│   ├── batch-status-preview.post.ts  # 批量修改状态机预检接口
│   └── batch-status.post.ts          # 批量修改执行接口
└── services/orders/
    └── order-batch.service.ts        # 状态机校验、并发版本号复核与逐条更新
app/
└── components/orders/
    └── OrderBatchStatusModal.vue     # 预检弹窗、二次确认与成功/跳过明细
```
