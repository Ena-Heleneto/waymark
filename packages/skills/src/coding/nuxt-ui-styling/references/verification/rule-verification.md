# 样式规则查证与生效验证规则

## 适用范围

适用于所有使用 Nuxt UI、Tailwind CSS 与 UnoCSS 的目标 Vue/Nuxt 项目中新增或修改样式的场景。仅通过语法与类型检查不代表样式真实生效，写了不验视为未完成。

## 闭环流程：查证 → 生成 → 核验

### 1. 写前查证

编写任何 `tw:` 前缀 Tailwind 工具类或 UnoCSS 属性化写法前，必须核实目标项目的 Tailwind CSS、Nuxt UI theme、UnoCSS presets 与 shortcuts 中确实存在对应规则：

- 不确定的 utility、shortcut、theme token 或 variant，先查目标项目的 `uno.config`、Tailwind/Nuxt UI 主题配置或对应版本官方文档。
- 同时核对 `presetAttributify({ prefix })` 的实际前缀配置与 `ui.theme.prefix` 配置。
- 规则不存在时禁止臆造 class 或属性名，应先补充项目配置，或改用项目中已存在的语义规则。

### 2. 写后验证生成

完成目标应用构建后，在目标项目的实际构建产物 CSS 目录（例如 Nuxt 应用的 `.output/public/_nuxt/*.css` 或目标工作区实际生成的 CSS 输出路径）中执行 `grep`，确认对应选择器规则已被真实生成。以缺省前缀 `un-` 为例：

```sh
grep -ro '\[un-text~=' <目标构建产物CSS目录>/*.css
```

若项目配置了自定义前缀（如 `u-`），将命令中的 `un-` 替换为实际前缀；若是 Nuxt UI `ui` 属性中的 `tw:` 工具类，则核验对应前缀类名是否真实出现在产物 CSS 中。

找不到生成规则即视为样式未生效，必须排查以下常见根因：

- 属性名与组件 prop 或原生 HTML 属性冲突但未加属性化前缀。
- 所写 utility、token 或 shortcut 不存在（臆造）。
- 源码路径未被 UnoCSS 或 Tailwind 的扫描范围覆盖（content/extractor 配置遗漏）。

### 3. 必要时运行时验证

当存在层叠覆盖、动态类名或组件内部默认样式竞争时，在开发服务中检查目标元素的浏览器计算样式，确认规则优先级未被覆盖且视觉结果符合预期。
