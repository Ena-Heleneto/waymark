import type { Plugin } from 'vite'
import { readFile } from 'node:fs/promises'
import { minifyShellScript } from '#build/utils/minify-shell-script'

/**
 * 与定版步骤统一的 HTTPS 下载根格式，允许环境路径和端口。
 */
const downloadBasePattern = /^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(?::\d+)?(?:\/[^\s\p{Cc}?#\\]*)?$/u

/**
 * 读取当次 Vite 环境，向安装入口和定版步骤交付同一个下载根。
 */
export default function vitePluginCurl(): Plugin {
  return {
    name: 'vite-plugin-curl',
    apply: 'build',

    /**
     * 将已解析的 Vite 下载根写入入口模板，并交付给定版步骤。
     */
    async generateBundle() {
      /**
       * Vite 已按当次构建模式加载的环境变量。
       */
      const { env } = this.environment.getTopLevelConfig()
      /**
       * 安装入口所必需的完整 HTTPS 下载根。
       */
      const downloadBase = env.VITE_SKILLS_DOWNLOAD_BASE_URL
      if (typeof downloadBase !== 'string' || !downloadBasePattern.test(downloadBase))
        this.error('VITE_SKILLS_DOWNLOAD_BASE_URL 需要有效的 HTTPS 下载根')

      /**
       * 安装入口与定版共用的下载根，移除末尾斜杠。
       */
      const normalizedDownloadBase = downloadBase.replace(/\/+$/u, '')
      /**
       * 用于生成安装入口的 Bash 模板源码。
       */
      const source = await readFile(new URL('./install.source.sh', import.meta.url), 'utf8')
      /**
       * 将下载根中的单引号转义为 Bash 字面量。
       */
      const shellValue = normalizedDownloadBase.replaceAll('\'', '\'\\\'\'')
      /**
       * 安装时使用的实际下载根在首次生成入口时固定。
       */
      const installer = source.replace('release_url=\'__VITE_SKILLS_DOWNLOAD_BASE_URL__\'', () => `release_url='${shellValue}'`)
      if (installer === source)
        this.error('安装入口模板缺少下载根占位符')

      this.emitFile({ type: 'asset', fileName: 'core/install.sh', source: minifyShellScript(installer) })
      this.emitFile({ type: 'asset', fileName: 'core/download-base.txt', source: `${normalizedDownloadBase}\n` })
    },
  }
}
