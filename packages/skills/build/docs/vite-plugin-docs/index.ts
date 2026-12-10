import type { Plugin } from 'vite'
import { readFile } from 'node:fs/promises'

/**
 * 两组样例集合和技能。路径提供稳定标识，标题供内容索引读取。
 */
const placeholderDocuments = {
  'docs/frontend/index.md': '前端技能',
  'docs/frontend/vue-reactivity.md': 'Vue 响应式',
  'docs/workflow/index.md': '工作流技能',
  'docs/workflow/speckit-specify.md': 'Spec Kit 规格编写',
}

/**
 * 生成临时安装使用指南及集合样例，供文档站从同次文档包读取。
 *
 * @returns 文档构建插件。
 */
export default function vitePluginDocs(): Plugin {
  return {
    name: 'vite-plugin-docs',
    apply: 'build',

    /**
     * 使用同次安装入口交付的下载根生成指南，再输出既有集合样例。
     */
    async generateBundle(_options, bundle) {
      /**
       * 安装入口插件交付的下载根，确保指南和实际入口使用同一地址。
       */
      const downloadBase = bundle['core/download-base.txt']
      if (downloadBase?.type !== 'asset' || typeof downloadBase.source !== 'string')
        this.error('文档构建缺少同次安装入口的下载根')

      /**
       * 指南命令中的安装地址，转义单引号以保持 Bash 字面量语义。
       */
      const installUrl = `${downloadBase.source.trim()}/install.sh`.replaceAll('\'', '\'\\\'\'')
      /**
       * 临时指南正文只在来源包维护，站点直接渲染构建结果。
       */
      const guide = await readFile(new URL('./guide.source.md', import.meta.url), 'utf8')
      this.emitFile({
        type: 'asset',
        fileName: 'docs/index.md',
        source: guide.replaceAll('__SKILLS_INSTALL_URL__', () => installUrl),
      })

      for (const [fileName, title] of Object.entries(placeholderDocuments)) {
        this.emitFile({
          type: 'asset',
          fileName,
          source: `---\ntitle: ${JSON.stringify(title)}\n---\n\n文档待补充。\n`,
        })
      }
    },
  }
}
