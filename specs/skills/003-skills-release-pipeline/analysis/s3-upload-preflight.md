# T013 S3 上传前置实测

2026-12-01，用 AWS CLI v2.39.6 从 Linux 工作区请求只监听 `127.0.0.1` 的 S3 夹具。夹具控制 HTTP 状态、错误码和延迟，并记下收到的对象键、请求条件头、正文和请求次数。CLI 使用 `AWS_CLI_ERROR_FORMAT=legacy`、`AWS_MAX_ATTEMPTS=1` 和 1 秒连接及读取超时，环回请求使用 `--no-sign-request`。 [验证方案](../implementation/T013.md) · [可复跑探针](fixtures/t013_s3_probe.py)

```bash
aws --version
python3 -B specs/skills/003-skills-release-pipeline/analysis/fixtures/t013_s3_probe.py
```

探针也接受 AWS CLI v2 的可执行路径作为参数。

| 操作               | 夹具应答                         | CLI 实际结果                                            | 请求次数 |
| ------------------ | -------------------------------- | ------------------------------------------------------- | -------- |
| GET 已有版本表     | 200                              | 退出 0，正文一致，ETag 保留双引号                       | 1        |
| GET 缺少对象       | 404 `NoSuchKey`                  | 退出 254，报 `NoSuchKey`                                | 1        |
| GET 缺少桶         | 404 `NoSuchBucket`               | 退出 254，报 `NoSuchBucket`                             | 1        |
| GET 权限不足       | 403 `AccessDenied`               | 退出 254，报 `AccessDenied`                             | 1        |
| PUT 首发           | 200                              | 退出 0，服务端收到 `If-None-Match: *` 及原始正文        | 1        |
| PUT 更新           | 200                              | 退出 0，服务端收到带双引号的原 ETag 及原始正文          | 1        |
| PUT 基准 ETag 失效 | 412 `PreconditionFailed`         | 退出 254，报 `PreconditionFailed`                       | 1        |
| PUT 并发条件冲突   | 409 `ConditionalRequestConflict` | 退出 254，报 `ConditionalRequestConflict`               | 1        |
| GET 读超时         | 200 延迟 2 秒                    | 退出 255，报 `Read timeout on endpoint URL`，无下载文件 | 1        |
| PUT 读超时         | 200 延迟 2 秒                    | 服务端已收到完整正文，CLI 退出 255 并报告读超时         | 1        |

10 项均通过。T014 只将明确的 `NoSuchKey` 当作首发，其余读取错误终止。更新版本表使用带引号的原 ETag，条件冲突终止本次发布。PUT 超时后保留结果未定，单次运行的后续发布请求停止。 [发布契约](../contracts/build-and-publish.md#r2-写入与核验顺序)

真实 R2 的错误码、条件写入和 ETag 回传仍待相应测试桶操作授权后补验。上述实测核对的是 CLI 对受控响应的处理和实际请求次数。

## 真实 R2 补证（2026-12-08）

测试环境流水线的三次真实发布覆盖了上传步骤实际依赖的响应：12-01 首跑（run `46678740452`）在无表时建立版本表；12-03 与 12-07 两次读取已有表、取得带引号 ETag，并用 `If-Match` 把新条目置顶、保留历史；每次都以新时间戳键条件创建归档，最后按归档、入口、版本表顺序写入。公网三对象可读，首条与本次候选一致。

`NoSuchBucket`、`AccessDenied`、`412`、`409` 和超时未在真实桶复现，仅由本文件上节的环回夹具覆盖。它们都落到「终止且零登记」，不改变成功路径的判断。 [T013 记录](../implementation/T013.md#真实-r2-证据)
