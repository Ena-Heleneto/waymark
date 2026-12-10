# Vite 模式与下载根配置

来源为 2026-12-03 用户在 003 技能发布流水线讨论中对测试安装闭环的确认。以下按发生顺序保留相关原话。

```text
让我们回到下载链接的问题，我不想在流水线中修改文件，还有没有更好的方法
```

```text
嗯，也不是不行，我们改为vite的环境变量，不同的流水线执行不同mode的build，然后构建不同的脚本
```

```text
我想想       const downloadBase = env.VITE_SKILLS_DOWNLOAD_BASE_URL || `https://skills.example.com/${examplePaths.get(mode) ?? 'dev'}`
 移除兜底 @packages/skills 下新增两个环境变量
```

```text
这种环境变量又不是服务的配置，为什么还要在git中忽略
```

```text
修改一下忽略规则
```

```text
我们不从github种读取配置，不兑啊，我们不是vite构建的install.sh脚本，流水线除了执行build脚本外，没有别的操作了，跟流水线有什么关系
```

```text
我们把流水线中这部分没有用的逻辑移除
```
