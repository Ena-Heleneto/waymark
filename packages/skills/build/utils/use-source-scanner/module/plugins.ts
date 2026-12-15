import type { ScannerContext } from '#build/utils/use-source-scanner/index'
import { posix } from 'node:path'

/**
 * 从洁净平面条目中筛选全局引擎子插件入口清单并写入扫描上下文。
 *
 * @param ctx - 统一源码扫描器共享上下文。
 */
export function install(ctx: ScannerContext) {
  ctx.plugins = ctx.entries
    .filter(entry =>
      entry.area === 'global-plugin'
      && entry.kind === 'file'
      && /^vite-plugin-[^/]+\/index\.ts$/.test(entry.relativePath)
      && !posix.dirname(entry.relativePath).endsWith('_copy'),
    )
    .map(entry => ({ source: '全局' as const, name: posix.dirname(entry.relativePath), entryPath: entry.source }))
}
