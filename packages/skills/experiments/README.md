# 对话精炼实验

每个场景使用独立子目录。复制真实物料时，把主记录、所用详情和可取得的附件一起放进场景的 `materials/`，保留它们之间的相对路径。构造样例也放在对应的 `materials/`。执行、计量和回查从场景内的物料副本读取。选择物料时登记输入版本及实际缺档。

- `materials/` 保存固定版本的实验输入。
- `process/` 保存准备记录、对照条件、实际步骤、提示词和计量输入。
- `results/` 保存精炼候选、回查观察、字符数比较和实验结论。候选和复核记录使用相对路径回查本场景的物料。

跨场景的汇总、首版逻辑和范围复核随规格的实验任务保存。 [实验与复核步骤](../../../specs/skills/002-conversation-to-skill/quickstart.md#对话精炼场景实验)

## 已运行场景

- 精炼需求的多轮纠正。取一次真实会话的 8 轮，对照第二组职责、分组方向与影响判断的细节。 [物料范围与对照](refinement-requirement-discussion/process/setup.md) · [实测结果](refinement-requirement-discussion/results/comparison.md)
