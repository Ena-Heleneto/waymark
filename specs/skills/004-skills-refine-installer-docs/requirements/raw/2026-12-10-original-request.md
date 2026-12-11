# 原始需求

我们需要讨论原始需求，理清需求后生成一份speckit的提示词
在spec-specify 环境将原始需求和提示词重命名移动到spec目录

## @packages/skills/src/coding @packages/skills/src/frontend skill集合的审查与优化

我们需要审查skill是否完善，修复目前的问题，规范性调整和目录结构优化

### 规范化与优化目录结构

- 我们需要调研主流skill规范，检查skill并修复规范问题
- skill的入口文件主要用于编排，规则等文件分发到对应的归属目录中
- 同一个skill的不同的规则不要写在一个文件中，要用文件名做区分
- 这个需求要优先处理，其他的仓库依赖新版本的skill

### skill重命名

- @packages/skills/src/frontend/vue-reactivity 改为 @packages/skills/src/frontend/nuxt-reactivity

### skill问题

- 注释风格skill中的规则失效，
  - 举个例子，我不想在函数块中写某行代码的注释，注释集中在函数上方，这条规则失效

## 单个skill的定位

- 除专属的规则，某些规则我想作为基础规则集合来使用，具体范围并不好定位，我们需要调研并在实施时通过对话确认
  - 我并不确认这样做是否合理，需要讨论并产生有说服力的结论
  - 举个例子，packages/skills/src/frontend/nuxt-reactivity(更名后) 我想这个skill作为nuxt的规则来使用，之后的nuxt规则都放在这个skill下
  - 我们需要探讨 @packages/skills/src/frontend/vue-reactivity 和 @packages/skills/src/frontend/nuxt-ui-styling 合并成一个skill会不会比较好

## 优化@packages/skills 的安装方式

我们需要调研一下如何实现

- 目前的安装方式是先通过curl下载脚本，再手动启动脚本来安装
- 我们要修改成 curl 一键安装脚本，类似mise 或者 agent cli的安装方式
- 同时我们需要满足参数透传需求，将curl命令的参数透传到脚本中

## @packages/skills文档搭建

- @packages/skills 对应的是 @apps/docs 的技能包部分
- @packages/skills 添加动态扫描子集合的README文档来构建文档包
- @packages/skills 下的README使用MDC语法
- 技能包的首屏文档使用 @packages/skills/README 渲染
- 生成的文档结构是树形，集合文档下方是skill文档