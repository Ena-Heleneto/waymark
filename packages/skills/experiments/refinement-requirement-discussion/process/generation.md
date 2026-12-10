# 候选生成

原文基线与候选生成在互不共享会话历史的上下文并行执行。生成者先读取指令，然后查阅场景物料。下列是生成者回报的实际读取范围。执行日志存入过程目录，候选正文在开始对照前完成格式检查并固定。 [生成指令](refinement-prompt.md) · [候选正文](../results/refinement.md)

## 实际读取

- 完整读取 [生成指令第 1～7 行](refinement-prompt.md)。
- 完整读取对话副本。 [第 1–208 行](../materials/record.md#L1-L208)
- 在场景分析经过中检索标题和关键词，并逐行核对原话和前后文。 [第 941–1006 行](../materials/details/01a22a7b-eba7-7841-bc83-377dccfc1c89.md#L941-L1006)
- 在细节核对经过中检索标题和关键词，并逐行查看进度原话及历史工具结果。 [第 7–70 行](../materials/details/01a22a7f-59ac-7b33-818e-be8224630698.md#L7-L70) [第 90–127 行](../materials/details/01a22a7f-59ac-7b33-818e-be8224630698.md#L90-L127) [第 235–253 行](../materials/details/01a22a7f-59ac-7b33-818e-be8224630698.md#L235-L253) [第 277–286 行](../materials/details/01a22a7f-59ac-7b33-818e-be8224630698.md#L277-L286)
