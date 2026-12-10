# Spec Kit 工作流宪章提示词

将下方代码块整段作为 `$speckit-constitution` 的原则输入使用。

```text
请依据以下原则创建或更新 Spec Kit 工作流宪章。

## ESLint 规则

Spec Kit 生成或修改的产物 MUST 遵循仓库现有 ESLint 配置中适用于该文件的规则。
每份产物生成或修改后 MUST 立即对实际文件运行 `pnpm exec eslint --fix <文件路径>` 进行检查和格式化；
检查未通过时须修复并重新运行，通过后才可视为该产物完成。
```
