# Nuxt UI 组件 `ui` 样式节点查阅规则

## 适用范围

适用于所有使用 Nuxt UI 的目标 Vue/Nuxt 项目中，需要新增或修改任意 Nuxt UI 组件（如 `UButton`、`UCard`、`UModal`、`UTable`、`UNavigationMenu` 等）样式的场景。

## 核心规则

Nuxt UI 组件普遍通过 `ui` 属性暴露内部各个样式节点（slots，例如 `root`、`base`、`label`、`leadingIcon`、`header`、`body` 等）。在修改组件样式前，**禁止凭记忆猜测或臆造节点名**，必须先查清该组件真实可用的 `ui` 节点结构，确认后再动手修改。

### 查阅优先级

1. **优先查阅 Nuxt UI MCP**：若当前工作环境已接入 Nuxt UI MCP，优先调用组件元数据或组件文档查询工具（如查询组件 metadata、slots、props 与 theme），获取该组件精确的 `ui` 样式节点清单及默认类名。
2. **查阅项目本地生成类型**：检查目标项目本地生成的 `.nuxt/ui/<component>.ts` 或所安装 `@nuxt/ui` 版本对应的组件 theme 定义，确保节点名与项目实际安装版本完全一致。
3. **查阅官方组件文档**：若无 MCP 且本地尚未生成类型，查阅目标项目对应版本的 Nuxt UI 官方组件文档中的 `Theme` / `ui` 章节。

### 确认后再修改的核对项

动手修改前必须逐项确认：

- 目标样式作用在组件的哪一个具体 `ui` 样式节点（例如容器、文本、图标、标题栏还是遮罩层）。
- 该节点名称与组件真实暴露的 `ui` slot 键名完全拼写一致。
- 若需调整组件内置状态或变体（如 `color`、`variant`、`size`），优先使用组件原生 props 而非强行覆盖 `ui`。
- 仅当查证确认该组件确实没有对应 `ui` 节点时，才考虑通过外层布局容器处理定位与间距。

## 正误对照示例

**推荐**（先查证 `UCard` 的 `ui` 节点包含 `root`、`header`、`body`、`footer`，确认后再精确覆写）：

```text
1. 查询 UCard 组件元数据 / .nuxt/ui/card.ts，确认可用 ui 节点：root、header、body、footer。
2. 确认需求是调整卡片头部内边距与正文区域间距，对应节点为 header 与 body。
3. 仅修改已确认存在的 header 与 body 节点。
```

**避免**（未查阅直接凭直觉编造 `titleWrapper`、`content` 等不存在的节点名）：

```text
直接写入 :ui="{ titleWrapper: '...', content: '...' }"，导致样式静默不生效。
```
