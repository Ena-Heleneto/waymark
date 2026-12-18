# 场景说明：地址模板接口（`POST /v1/address/template`）

> 来源参考：[003-nitro-error-handling/spec.md](../../../../2026-12-18/003-nitro-error-handling/spec.md)。

1. 调用方请求 `POST /v1/address/template` 获取欧洲站默认地址表单模板。
2. 请求体为畸形 JSON（触发原生 H3 异常）：由统一包装器兜底返回默认业务错误（`HTTP 200` / `rt_code: 60000` / `请求处理失败` / `data: null`），服务端保留原始异常用于诊断。
3. 请求参数经 Zod 校验不通过：路由通过 `throwError('invalid-params', ...)` 触发参数错误事件，返回 `rt_code: 60001` 及可公开的字段校验明细。
4. 参数合法时，由 Service 读取 `default.json`：
   - 文件读取本身抛出异常：原样向上传播，进入包装器 `60000` 兜底并记录原始原因。
   - 默认模板缺失或字段列表无效：Service 通过 `trigger('address-template-unavailable')` 触发模板不可用事件，返回 `rt_code: 70001`。
5. 读取并校验通过：原样返回 `{ countryId: 'default', template }`。
