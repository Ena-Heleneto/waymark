import type { Plugin } from 'vite'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'

/**
 * 打包 core/payload 并在 core/VERSION.JSON 记录归档的 SHA-256。
 */
export default function vitePluginPackSha(): Plugin {
  return {
    name: 'vite-plugin-pack-sha',
    apply: 'build',
    writeBundle: {
      order: 'post',
      sequential: true,
      /**
       * 等候构建产物写盘，再打包同次 payload 并记录摘要。
       */
      async handler({ dir }) {
        if (!dir)
          return this.error('技能归档需要输出目录')

        /**
         * 包内路径以展开 payload 为根。
         */
        const payload = join(dir, 'core/payload')
        /**
         * 使用稳定顺序打包 payload 的普通文件。
         */
        const files = (await readdir(payload, { recursive: true, withFileTypes: true }))
          .filter(entry => entry.isFile())
          .map(entry => relative(payload, join(entry.parentPath, entry.name)))
          .sort()
        /**
         * 归档路径独立于 tar 读文件时使用的工作目录。
         */
        const archive = resolve(dir, 'core/payload.gz')
        /**
         * 版本插件生成的构建身份文件。
         */
        const versionPath = resolve(dir, 'core/VERSION.JSON')
        /**
         * 在同目录写入完整版本记录后替换原文件。
         */
        const pendingVersionPath = `${versionPath}.${randomUUID()}.tmp`
        try {
          execFileSync('tar', ['-czf', archive, '--mtime=@0', '--null', '--files-from=-'], {
            cwd: payload,
            input: files.map(name => `${name}\0`).join(''),
          })
          /**
           * 根据压缩后的原始字节计算归档摘要。
           */
          const hash = createHash('sha256')
          /**
           * 逐块读取归档，保持摘要计算的内存占用稳定。
           */
          for await (const chunk of createReadStream(archive))
            hash.update(chunk)
          /**
           * 保留版本插件写入的包版本和发布时间戳。
           */
          const version = JSON.parse(await readFile(versionPath, 'utf8')) as Record<string, unknown>
          await writeFile(pendingVersionPath, `${JSON.stringify({ ...version, sha256: hash.digest('hex') })}\n`)
          await rename(pendingVersionPath, versionPath)
        }
        catch (error) {
          await Promise.allSettled([
            rm(archive, { force: true }),
            rm(pendingVersionPath, { force: true }),
          ])
          throw error
        }
      },
    },
  }
}
