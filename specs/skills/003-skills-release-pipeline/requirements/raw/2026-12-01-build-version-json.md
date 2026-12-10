# 构建归档摘要与版本文件

来源为 2026-12-01 本轮 003 技能发布流水线讨论中的用户消息，以下按发生顺序保留原文。

```text
@packages/skills/build/plugins/vite-plugin-pack-sha/index.ts 中计算sha ，把值记录到 VERSION 中
```

```text
将 plugin 中生成@packages/skills/dist/core/VERSION的逻辑 改为生成 VERSION.JSON，加一个文件后缀
```

```text
移除流水线中对版本时间戳和sha的处理，直接使用 构建后的产物
```

```text
date 转换和摘要重算 是什么，我们不需要向后兼容，还没有上线
```

```text
是的，定版job不上传文件了，这样就不涉及修改文件，读取内容并加工，然后传递给下一个job
```

## 上传收尾

```text
直接上传就好了啊，对比之后你又能做什么呢
```
