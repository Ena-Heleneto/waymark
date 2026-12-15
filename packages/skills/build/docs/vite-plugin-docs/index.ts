import type { Buffer } from 'node:buffer'
import type { Plugin, ResolvedConfig } from 'vite'
import type useSourceScanner from '#build/utils/use-source-scanner/index'
import { readFile } from 'node:fs/promises'

export default function vitePluginDocs(): Plugin {
  /**
   * 引擎前置扫描产出的只读快照类型。
   */
  type ScannerSnapshot = Awaited<ReturnType<typeof useSourceScanner>>

  /**
   * 引擎前置扫描产出的单条文档产物类型。
   */
  type ScannedDoc = ScannerSnapshot['docs'][number]

  /**
   * 包级文档必须包含的安装地址占位符标识。
   */
  const _placeholder = '__SKILLS_INSTALL_URL__'

  /**
   * 从构建引擎读取前置扫描快照的回调引用，在 `configResolved` 阶段绑定。
   */
  let _getEngineSnapshot: (() => ScannerSnapshot) | undefined

  /**
   * 构建开始阶段预读取并校验通过的包级与集合级文档内容清单（含空集合占位页），供产物输出阶段复用。
   */
  let _preparedDocs: readonly { readonly relativeTarget: string, readonly content: string | Buffer }[] = []

  /**
   * 加载单条扫描文档内容；占位页直接复用预设文本，磁盘文件按扩展名读取。
   *
   * @param doc - 引擎前置扫描产出的单条文档产物。
   * @returns 携带作用域、输出路径与最终内容的已加载文档对象。
   */
  async function _loadDoc(doc: ScannedDoc) {
    if (doc.kind === 'placeholder')
      return { scope: doc.scope, relativeTarget: doc.relativeTarget, content: doc.content }

    const content = doc.relativeTarget.endsWith('.md') ? await readFile(doc.source, 'utf8') : await readFile(doc.source)
    return { scope: doc.scope, relativeTarget: doc.relativeTarget, content }
  }

  return {
    name: 'vite-plugin-docs',
    apply: 'build',

    /**
     * 在 Vite 配置解析阶段定位顶层构建引擎并绑定只读快照读取回调。
     *
     * @param config - Vite 已解析的顶层构建配置。
     */
    configResolved(config: ResolvedConfig) {
      const enginePlugin = config.plugins.find(plugin => plugin.name === 'vite-plugin-engine')
      const engineApi: unknown = enginePlugin?.api
      if (typeof engineApi !== 'object' || engineApi === null || !('getSnapshot' in engineApi) || typeof engineApi.getSnapshot !== 'function')
        throw new Error('文档构建插件依赖 vite-plugin-engine 提供前置扫描快照')

      const readSnapshot = engineApi.getSnapshot
      _getEngineSnapshot = () => readSnapshot()
    },

    /**
     * 在清理输出目录前消费引擎前置扫描快照，预读取包级与集合级 `docs/` 源文件并校验包级文档及安装地址占位符存在。
     */
    async buildStart() {
      if (!_getEngineSnapshot)
        return this.error('文档构建插件尚未绑定构建引擎快照')

      const selectedDocs = _getEngineSnapshot().docs
      const packageDocs = selectedDocs.filter(doc => doc.scope === 'package')
      if (!packageDocs.length)
        return this.error('文档构建缺少包级 docs/ 目录或文档源文件')

      const readTasks = selectedDocs.map(_loadDoc)
      const loadedDocs = await Promise.all(readTasks)
      const hasInstallPlaceholder = loadedDocs.some(({ scope, content }) =>
        scope === 'package' && typeof content === 'string' && content.includes(_placeholder))
      if (!hasInstallPlaceholder)
        return this.error(`包级 docs/ 文档缺少 ${_placeholder} 占位符`)

      _preparedDocs = loadedDocs.map(({ relativeTarget, content }) => ({ relativeTarget, content }))
    },

    /**
     * 使用同次安装入口交付的下载根替换所有 Markdown 文档中的安装地址占位符，并按树形结构写出全部文档资产。
     *
     * @param _options - 输出配置项。
     * @param bundle - 本次构建的产物集合。
     */
    generateBundle(_options, bundle) {
      const downloadBase = bundle['core/download-base.txt']
      if (downloadBase?.type !== 'asset' || typeof downloadBase.source !== 'string')
        return this.error('文档构建缺少同次安装入口的下载根')

      const installUrl = `${downloadBase.source.trim()}/install.sh`.replaceAll('\'', '\'\\\'\'')
      _preparedDocs.forEach(({ relativeTarget, content }) => {
        const source = typeof content === 'string'
          ? content.replaceAll(_placeholder, () => installUrl)
          : content
        this.emitFile({ type: 'asset', fileName: relativeTarget, source })
      })
    },
  }
}
