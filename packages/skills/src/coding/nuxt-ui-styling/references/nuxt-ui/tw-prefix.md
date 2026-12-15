# Nuxt UI 组件样式前缀规则（`ui` 属性与 `tw:` 前缀）

## 适用范围

适用于所有使用 Nuxt UI 与 Tailwind CSS 前缀隔离方案的目标 Vue/Nuxt 项目中的 Nuxt UI 组件（如 `UButton`、`UCard`、`UModal`、`UInput` 等）。

## 核心规则

1. **禁止在 Nuxt UI 组件上写 UnoCSS 样式**：不要在 Nuxt UI 组件标签上使用 UnoCSS 属性化写法（如 `flex="~"`、`mt="4"`、`un-text="..."`）或 UnoCSS 工具类/shortcut。
2. **禁止在 Nuxt UI 组件上写 `class` 样式**：不要直接把样式写到 Nuxt UI 组件的 `class` 属性上（包括带或不带 `tw:` 前缀的 `class`）；即使组件没有对应 `ui` 节点，也不要写 `class="tw:..."`。
3. **组件自身样式一律经 `ui` 属性声明**：在确认组件真实可用的 `ui` 样式节点后，将组件样式写入 `:ui="{ ... }"` 对应节点，且所有 Tailwind CSS 工具类必须使用目标项目配置的前缀（常见为 `tw:`，具体以项目 `nuxt.config` 中 `ui.theme.prefix` 为准）。
4. **外层布局与间距交由原生容器承担**：若组件缺少合适的 `ui` 节点，或需要调整组件在父级中的定位与外边距，由包裹组件的外层原生标签（如 `<div>`）通过 UnoCSS 属性化写法承载。

## 正误对照示例

以下示例按项目配置 `prefix: 'tw'` 书写：

**推荐**（组件内部样式经 `ui` 属性使用 `tw:` 前缀；外层间距由原生容器承担）：

```vue
<div mt="4">
  <UButton :ui="{ base: 'tw:flex tw:items-center tw:gap-2' }">
    提交
  </UButton>
</div>
```

**避免**（在 Nuxt UI 组件上混用 UnoCSS 属性化样式）：

```vue
<UButton mt="4" flex="~" items="center" gap="2">
  提交
</UButton>
```

**避免**（直接把样式写到 Nuxt UI 组件的 `class` 属性上）：

```vue
<UButton class="tw:mt-4 tw:flex tw:items-center tw:gap-2">
  提交
</UButton>
```
