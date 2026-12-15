# 禁止冗余兜底与无依据历史兼容规则

## 适用范围

适用于所有 TypeScript / JavaScript / Vue 脚本业务与工程源码中的契约消费、配置读取、默认值处理与错误处理逻辑（不适用于测试文件与生成产物）。

## 核心规则

1. **信任已确立的内部契约，禁止防御性冗余兜底**：当上游包装器（如 `defineCollectionHandle` 已默认补齐 `enabled: true`）、强类型接口签名或前置校验入口已经保证数据结构时，下游直接按当前单一契约消费（如直接 `Boolean(typeof config.enabled === 'function' ? config.enabled(mode) : config.enabled)`），严禁对契约内本不会缺失的字段重复堆砌 `=== undefined` 回退、二次默认值或冗余类型复检。
2. **禁止在源码中为旧测试夹具或废弃字段写兼容分支**：
   - 当旧测试夹具、旧脚本或过期配置仍停留在废弃字段（如用旧 `publish` 替代 `enabled`、旧参数格式）时，**必须直接升级测试夹具或迁移旧配置**，严禁反向在生产源码中塞入历史兼容逻辑去迁就旧夹具；
   - 凡需求、规格或用户未明确要求向后兼容的旧协议、旧环境变量或旧字段，一律按现行单一契约实现，禁止私自保留隐式兜底分支。
3. **外部边界快速失败（Fail Fast），禁止静默吞错兜底**：仅在系统外部不可信边界（命令行入参、磁盘文件、网络响应、动态 `import()` 未知模块）做一次清晰校验；不满足契约直接抛出明确错误终止流程，禁止层层叠加 `?? ''`、`|| []` 或 `try/catch` 静默返回空值掩盖真实故障。
4. **明确合法的例外边界**：仅当满足以下任一条件时，才允许编写显式兼容或存在性分支，且必须保持最小范围：
   - 用户或规格文档**明确要求**兼容特定旧格式/旧版本；
   - 规格明确声明为可选的外部文件或外部输入（如可选的 `NOTICE` 文件、可选配置字段）。

## 正误对照示例

**推荐**（生产源码直接按 `defineCollectionHandle` 确立的单一契约消费 `enabled`，旧测试夹具同步补齐 `enabled: true`）：

```ts
const { default: config }: { default: CollectionOption } = await import(pathToFileURL(configurationPath).href)
const enabled = Boolean(typeof config.enabled === 'function' ? config.enabled(_collectionMode) : config.enabled)
if (!enabled)
  return
```

**避免**（为了迁就未更新的旧测试夹具，在生产源码中反向塞入废弃 `publish` 字段的兼容兜底与冗余类型复检）：

```ts
const { default: config }: { default: CollectionOption } = await import(pathToFileURL(configurationPath).href)
const rawEnabled = config.enabled === undefined
  ? (_collectionMode === 'development' || config.publish === true)
  : (typeof config.enabled === 'function' ? config.enabled(_collectionMode) : config.enabled)
if (typeof rawEnabled !== 'boolean')
  throw new TypeError(`${configurationPath} 的集合 enabled 必须返回或声明布尔值`)
if (!rawEnabled)
  return
```
