# UnoCSS 属性化取值式写法规则

## 适用范围

适用于使用 UnoCSS 属性化预设（`presetAttributify`）的目标 Vue/Nuxt 项目中的非 Nuxt UI 元素，包括原生 HTML 标签、业务组件及非 Nuxt UI 第三方组件。

## 核心规则

1. **统一采用取值式属性化写法**：在非 Nuxt UI 元素上使用 `属性组="值"` 的形式编写样式，例如 `flex="~"`、`items="center"`、`gap="2"`、`text="sm slate-600"`。
2. **遵循项目既有配置**：优先复用目标项目 `uno.config` 中已声明的 presets、theme tokens 与 shortcuts，不臆造不存在的规则。
3. **禁止混用写法**：不要在非 Nuxt UI 元素上堆砌长串 `class="flex items-center ..."` 工具类、纯无值属性名写法（如 `flex items-center`）、Tailwind 前缀（如 `tw:`）或 Nuxt UI 专用的 `ui` 属性。
4. **图标类例外**：图标 utility（如 `class="i-carbon:checkmark"`）可放在 `class` 属性中，其余尺寸、颜色与布局样式继续使用取值式属性化写法。

## 正误对照示例

**推荐**（取值式属性化写法）：

```vue
<div flex="~" items="center" gap="2" text="sm gray-500">
  <span class="i-carbon:checkmark" text="green-500" />
  完成
</div>
```

**避免**（长串 `class` 工具类）：

```vue
<div class="flex items-center gap-2 text-sm text-gray-500">
  完成
</div>
```

**避免**（纯无值属性名写法，易与原生属性或组件 prop 冲突）：

```vue
<div flex items-center gap-2 text-sm>
  完成
</div>
```
