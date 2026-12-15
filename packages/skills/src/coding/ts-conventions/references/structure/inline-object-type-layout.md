# 紧凑对象类型与接口单行写法规则

## 适用范围

适用于 TypeScript 中所有扁平 `interface`、匿名内联对象类型、函数参数对象类型以及对象数组元素类型。

## 核心规则

1. **扁平 `interface` 与嵌套内联对象类型统一采用单行紧凑写法**：
   - 凡字段少、无复杂多层嵌套的扁平 `interface`（如内部树节点、单步结构体、局部返回契约），以及 `interface` / 函数签名内部出现的嵌套匿名内联对象类型（如 `{ readonly id: string, readonly name: string }`、`{ ... }[]`），一律写为**单行紧凑写法**，成员间以逗号 `, ` 分隔，**不作多行竖向展开**；
   - 对象形态命名类型遵循 TypeScript `interface` 约定（如 `interface DirectoryTreeNode { readonly name: string, readonly source: string, readonly kind: 'file' | 'directory' | 'symlink', readonly children: readonly DirectoryTreeNode[] }`），与项目 ESLint `ts/consistent-type-definitions` 保持一致。
2. **仅超大型顶层契约允许纵向展开**：仅当顶层 `interface` 字段数量较多且承载跨模块复杂契约（如含多组嵌套数组与多领域字段的顶层上下文 `ScannerContext` 或完整配置契约）时，顶层属性才允许逐行纵向声明；其内部嵌套的匿名内联对象类型仍严格保持单行紧凑写法。
3. **与适度抽象及类型推断规则衔接**：
   - 仅出现 1 次的简单局部对象结构遵循 `wrapper-file-purity.md` 与 `prefer-type-inference.md`，直接单行内联或由 TypeScript 自动推断，不额外抽出零碎子 `interface`；
   - 仅当某段结构被重复引用 ≥ 2 次或需要自递归时，才提取为最小私有 `interface`，且只要自身为扁平结构仍必须写成单行紧凑形式。

## 正误对照示例

**推荐**（扁平 `interface` 与嵌套匿名内联对象类型均为单行紧凑写法；仅字段众多的顶层契约纵向展开外层主干）：

```ts
/**
 * 目录树递归采集阶段的节点结构。
 *
 * @property name - 当前节点名称，根节点为空字符串。
 * @property source - 当前节点绝对路径。
 * @property kind - 节点类型。
 * @property children - 子节点列表。
 */
interface DirectoryTreeNode { readonly name: string, readonly source: string, readonly kind: 'file' | 'directory' | 'symlink', readonly children: readonly DirectoryTreeNode[] }

/**
 * 单组测试校验回调的返回结构。
 *
 * @property checks - 至少一条原子规则校验结果列表。
 * @property checks[].id - 规则唯一标识。
 * @property checks[].name - 规则可读名称。
 * @property checks[].passed - 当前规则是否通过。
 * @property notes - 可选人工复核备注。
 */
interface VerifyResult { readonly checks: readonly { readonly id: string, readonly name: string, readonly passed: boolean }[], readonly notes?: readonly string[] }
```

**避免**（将仅含数个字段的扁平 `interface` 或嵌套匿名对象类型逐行竖向展开）：

```ts
interface DirectoryTreeNode {
  readonly name: string
  readonly source: string
  readonly kind: 'file' | 'directory' | 'symlink'
  readonly children: readonly DirectoryTreeNode[]
}

interface VerifyResult {
  readonly checks: readonly {
    readonly id: string
    readonly name: string
    readonly passed: boolean
  }[]
  readonly notes?: readonly string[]
}
```
