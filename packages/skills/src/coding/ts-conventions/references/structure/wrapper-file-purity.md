# 默认导出包装器文件外部纯净规则

## 适用范围

适用于所有以包装器函数调用作为默认导出的 TypeScript / JavaScript 文件，例如：

- `export default defineNuxtConfig(...)`
- `export default defineStore(...)`
- `export default defineEventHandler(...)`
- `export default defineNuxtPlugin(...)`
- `export default defineCollectionHandle(...)`
- 其他采用 `export default defineXxx(...)` 形式的文件

## 核心规则

1. **默认导出外部零声明**：在以包装器函数作为默认导出的文件中，除 `import` 导入语句外，**默认导出外部禁止声明任何变量、常量、函数、类、接口、类型别名、枚举或泛型**。
2. **局部逻辑向内收拢**：仅服务于当前包装器的内部状态与辅助函数，直接平铺声明在包装器回调函数体内部（类组合式函数写法），并按注释规范为这些内部声明编写多行中文 TSDoc。
3. **跨文件复用或受限包装器向外拆模块**：若辅助逻辑需要被其他文件复用，或第三方包装器仅接受纯配置对象、不支持回调函数写法，须将辅助函数与类型拆到独立模块文件，再在包装器文件中通过 `import` 引入，不在默认导出外部零散声明。

## 正误对照示例

**推荐**（默认导出外部仅保留 `import`，辅助状态与函数全部内聚在包装器函数体内）：

```ts
import { fetchUserProfile } from '~/services/user'

export default defineEventHandler(async (event) => {
  /**
   * 规范化请求路径中的用户编号。
   *
   * @param rawId - 路由原始参数。
   * @returns 去除首尾空白后的用户编号。
   */
  function normalizeUserId(rawId: string | undefined) {
    return (rawId || '').trim()
  }

  /**
   * 本次请求解析出的目标用户编号。
   */
  const userId = normalizeUserId(getRouterParam(event, 'id'))

  return fetchUserProfile(userId)
})
```

**避免**（在默认导出包装器外部声明辅助常量、泛型类型与函数）：

```ts
const DEFAULT_USER_ID = 'guest'

type RawId<T extends string> = T | undefined

function normalizeUserId(rawId: RawId<string>) {
  return (rawId || DEFAULT_USER_ID).trim()
}

export default defineEventHandler(async (event) => {
  const userId = normalizeUserId(getRouterParam(event, 'id'))
  return fetchUserProfile(userId)
})
```
