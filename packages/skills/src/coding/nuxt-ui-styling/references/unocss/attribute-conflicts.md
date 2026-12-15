# UnoCSS 属性冲突与属性化前缀规则

## 适用范围

适用于使用 UnoCSS 属性化写法的目标 Vue/Nuxt 项目中的原生 HTML 标签、业务组件及第三方组件。

## 冲突通则

属性化写法的属性名一旦与“组件自身 prop”或“原生 HTML 属性”同名，直接书写会被框架当作 prop 或原生属性处理，样式不会生效。遇到同名冲突时，必须改用带属性化前缀的写法（如 `<prefix>text="..."`）；无冲突属性保持原样书写，不额外加前缀。

## 前缀以项目配置为准

属性化前缀属于项目可配置项，不得硬编码假设为 `un-`。编写前必须核对目标项目 `uno.config` 中 `presetAttributify()` 的配置：

```ts
presetAttributify()
```

未传 `prefix` 时缺省前缀为 `un-`；若项目显式配置了其他前缀（例如 `presetAttributify({ prefix: 'u-' })`），则冲突属性统一改写为该配置前缀（如 `u-text="..."`）。

## 冲突识别方法

为组件或原生元素编写样式前，先核查该组件的 props（组件源码、官方文档或 `.nuxt/ui/<component>.ts`）以及对应元素的原生 HTML 属性清单；凡同名即视为冲突，一律加属性化前缀。不要假设只有个别组件存在冲突，任何组件或标签都可能出现同名属性（常见冲突如 `NuxtLink` 的 `text`、表单/媒体标签的 `size`/`width`/`height`/`type` 等）。

## 正误对照示例（以 `NuxtLink` 及缺省前缀 `un-` 为例）

**推荐**（冲突属性 `text` 加前缀，无冲突属性保持原样取值式）：

```vue
<NuxtLink to="/" flex="~" items="center" gap="2" un-text="sm gray-500">
  返回首页
</NuxtLink>
```

**避免**（裸 `text` 与 `NuxtLink` prop 冲突，样式不生效）：

```vue
<NuxtLink to="/" flex="~" items="center" gap="2" text="sm gray-500">
  返回首页
</NuxtLink>
```

**避免**（退回长串 `class` 工具类）：

```vue
<NuxtLink to="/" class="flex items-center gap-2 text-sm text-gray-500">
  返回首页
</NuxtLink>
```
