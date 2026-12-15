import type { Plugin } from 'vite'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export default function vitePluginCurl(): Plugin {
  /**
   * 与定版步骤统一的 HTTPS 下载根格式，允许环境路径和端口。
   */
  const _downloadBasePattern = /^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(?::\d+)?(?:\/[^\s\p{Cc}?#\\]*)?$/u

  return {
    name: 'vite-plugin-curl',
    apply: 'build',

    /**
     * 将已解析的 Vite 下载根写入入口模板，并交付给定版与后置压缩步骤。
     */
    async generateBundle() {
      const { env } = this.environment.getTopLevelConfig()
      const downloadBase = env.VITE_SKILLS_DOWNLOAD_BASE_URL
      if (typeof downloadBase !== 'string' || !_downloadBasePattern.test(downloadBase))
        return this.error('VITE_SKILLS_DOWNLOAD_BASE_URL 需要有效的 HTTPS 下载根')

      const normalizedDownloadBase = downloadBase.replace(/\/+$/u, '')
      const packageDir = dirname(fileURLToPath(import.meta.resolve('#package.json')))
      const source = await readFile(join(packageDir, 'build/core/vite-plugin-curl/install.source.sh'), 'utf8')
      const shellValue = normalizedDownloadBase.replaceAll('\'', '\'\\\'\'')
      const installer = source.replace('release_url=\'__VITE_SKILLS_DOWNLOAD_BASE_URL__\'', () => `release_url='${shellValue}'`)
      if (installer === source)
        return this.error('安装入口模板缺少下载根占位符')

      this.emitFile({ type: 'asset', fileName: 'core/install.sh', source: installer })
      this.emitFile({ type: 'asset', fileName: 'core/download-base.txt', source: `${normalizedDownloadBase}\n` })
    },
  }
}
