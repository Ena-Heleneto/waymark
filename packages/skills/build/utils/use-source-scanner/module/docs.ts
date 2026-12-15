import type { ScannerContext } from '#build/utils/use-source-scanner/index'
import { posix } from 'node:path'

/**
 * 从洁净平面条目与已启用集合中收集包级与集合级 `docs/` 文档，并为启用文档但目录缺失或为空的集合补充占位页。
 *
 * @param ctx - 统一源码扫描器共享上下文。
 */
export function install(ctx: ScannerContext) {
  const fileEntries = ctx.entries.filter(entry => entry.kind === 'file')
  const packageDocs: ScannerContext['docs'][number][] = fileEntries
    .filter(entry => entry.area === 'package-docs')
    .map(entry => ({ scope: 'package' as const, kind: 'file' as const, source: entry.source, relativeTarget: posix.join('docs', entry.relativePath) }))
  const collectionDocEntries = fileEntries.filter(entry => entry.area === 'collection-docs' && Boolean(entry.collection))
  const collectionDocs = collectionDocEntries.map(entry => ({ scope: 'collection' as const, kind: 'file' as const, source: entry.source, relativeTarget: posix.join('docs', entry.collection ?? '', entry.relativePath) }))
  const collectionDocNames = collectionDocEntries.map(entry => entry.collection)
  const collectionsWithDocs = new Set(collectionDocNames)
  const placeholderDocs = ctx.collections
    .filter(({ config: { packageName, docs } }) => Boolean(docs) && !collectionsWithDocs.has(packageName))
    .map(({ config: { packageName } }) => ({ scope: 'collection' as const, kind: 'placeholder' as const, content: `---\ntitle: ${JSON.stringify(packageName)}\n---\n\n文档待补充。\n`, relativeTarget: posix.join('docs', packageName, 'index.md') }))
  ctx.docs = packageDocs.concat(collectionDocs, placeholderDocs)
}
