import type { Plugin, ResolvedConfig } from 'vite'
import type useSourceScanner from '#build/utils/use-source-scanner/index'
import { lstatSync } from 'node:fs'
import { copyFile, mkdir, readFile, stat } from 'node:fs/promises'
import { dirname, join, posix } from 'node:path'
import { parse } from 'yaml'

export default function vitePluginSkill(): Plugin {
  /**
   * 引擎前置扫描产出的只读快照类型。
   */
  type ScannerSnapshot = Awaited<ReturnType<typeof useSourceScanner>>

  /**
   * 同一次构建由引擎前置扫描选中并校验通过的技能列表类型。
   */
  type SelectedSkills = ScannerSnapshot['skills']

  /**
   * 映射使用小写字母、数字及内部连字符作为技能名和目录段。
   */
  const _identifier = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/u

  /**
   * 仅用于驱动构建流程的虚拟入口标识。
   */
  const _virtualId = 'virtual:skill'

  /**
   * 虚拟入口解析后的内部模块标识。
   */
  const _resolvedId = `\0${_virtualId}`

  /**
   * 从构建引擎读取前置扫描快照的回调引用，在 `configResolved` 阶段绑定。
   */
  let _getEngineSnapshot: (() => ScannerSnapshot) | undefined

  /**
   * 同一次构建消费到的已启用技能产物清单，供生成与写盘阶段复用。
   */
  let _selectedSkills: SelectedSkills = []

  /**
   * 校验单个正式发布技能的目录名、正文声明名、附件链接与依赖数组，并生成映射行数据。
   *
   * @param skill - 引擎快照中的单个已启用技能条目。
   * @returns 用于组装 `skills.tsv` 的标准化行数据。
   */
  async function _resolveReleaseRow(skill: SelectedSkills[number]) {
    if (!_identifier.test(skill.collection) || !_identifier.test(skill.name))
      throw new Error(`正式技能目录名无效：${skill.collection}/${skill.name}`)
    if (lstatSync(join(skill.source, '.foundry-source'), { throwIfNoEntry: false }))
      throw new Error(`正式技能预占 .foundry-source：${skill.source}`)

    const body = await readFile(join(skill.source, 'SKILL.md'), 'utf8')
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(body)?.[1]
    const metadata: { name?: unknown } | null = header ? parse(header) : null
    if (typeof metadata?.name !== 'string' || !_identifier.test(metadata.name))
      throw new Error(`SKILL.md 缺少合法的技能名称：${skill.source}`)

    const referenceMatches = Array.from(body.matchAll(/\]\((?:<((?:\.\/)?(?:references|assets|scripts)\/[^>\r\n]+)>|((?:\.\/)?(?:references|assets|scripts)\/[^\s)]+))(?:[ \t]+["'][^)\r\n]*["'])?\)/gu))
    const referenceTargets = referenceMatches.map(([, quoted, plain]) => posix.normalize(decodeURIComponent((quoted || plain || '').split(/[?#]/u)[0] || '')))
    const referenceChecks = referenceTargets.map(async (target) => {
      const stats = await stat(join(skill.source, target)).catch(() => undefined)
      if (posix.isAbsolute(target) || target === '..' || target.startsWith('../') || !stats?.isFile())
        throw new Error(`正式技能缺少引用附件：${join(skill.source, target)}`)
    })
    await Promise.all(referenceChecks)

    const requiresSkills = skill.config.requiresSkills === undefined ? [] : skill.config.requiresSkills
    if (!Array.isArray(requiresSkills) || requiresSkills.some(dep => typeof dep !== 'string' || !_identifier.test(dep)))
      throw new Error(`正式技能依赖须为合法声明名数组：${metadata.name}`)

    const normalizedRequires = Array.from(new Set(requiresSkills)).sort()
    return { name: metadata.name, collection: skill.collection, directory: skill.name, relativeTarget: skill.relativeTarget, requiresSkills: normalizedRequires }
  }

  /**
   * 生成同一批正式技能的安装映射表，并拒绝重名、未知依赖与循环依赖。
   *
   * @param skills - 同一次构建选中的已启用技能清单。
   * @returns 符合 `foundry-skills 1` 格式的 TSV 映射正文。
   */
  async function _createSkillMap(skills: SelectedSkills) {
    if (!skills.length)
      throw new Error('正式构建没有启用的技能')

    const rowTasks = skills.map(_resolveReleaseRow)
    const rows = await Promise.all(rowTasks)
    const byName = new Map(rows.map(row => [row.name, row]))
    if (byName.size !== rows.length)
      throw new Error('正式技能声明名存在冲突')

    const active = new Set<string>()
    const complete = new Set<string>()

    function visit(name: string): void {
      if (complete.has(name))
        return
      if (active.has(name))
        throw new Error(`正式技能存在循环依赖：${name}`)

      const row = byName.get(name)
      if (!row)
        throw new Error(`正式技能引用未知技能依赖：${name}`)

      active.add(name)
      row.requiresSkills.forEach(visit)
      active.delete(name)
      complete.add(name)
    }

    const sortedRows = rows.toSorted((a, b) => a.name.localeCompare(b.name, 'en'))
    sortedRows.forEach(({ name }) => visit(name))
    const dataLines = sortedRows.map(({ name, collection, directory, relativeTarget, requiresSkills }) => [name, collection, relativeTarget, directory, requiresSkills.join(',') || '-'].join('\t'))
    const allLines = ['# foundry-skills 1'].concat(dataLines)
    return `${allLines.join('\n')}\n`
  }

  /**
   * 按引擎前置快照的洁净文件清单写出单个技能目录（已排除 `tests/`，保留 `README.md`）。
   *
   * @param payloadDir - 当前构建展开 payload 根目录绝对路径。
   * @param skill - 单个已启用技能条目及其洁净文件清单。
   */
  async function _copySkillFiles(payloadDir: string, skill: SelectedSkills[number]) {
    const skillRoot = join(payloadDir, skill.relativeTarget)
    await mkdir(skillRoot, { recursive: true })
    const fileTasks = skill.files.map(async ({ source, relativePath }) => {
      const targetPath = join(skillRoot, relativePath)
      await mkdir(dirname(targetPath), { recursive: true })
      await copyFile(source, targetPath)
    })
    await Promise.all(fileTasks)
  }

  return {
    name: 'vite-plugin-skill',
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
        throw new Error('技能构建插件依赖 vite-plugin-engine 提供前置扫描快照')

      const readSnapshot = engineApi.getSnapshot
      _getEngineSnapshot = () => readSnapshot()
    },

    /**
     * 构建开始时直接消费构建引擎已冻结的前置扫描快照，零重复扫描源目录。
     */
    buildStart() {
      if (!_getEngineSnapshot)
        return this.error('技能构建插件尚未绑定构建引擎快照')

      _selectedSkills = _getEngineSnapshot().skills
    },

    /**
     * 解析仅供技能构建使用的虚拟入口模块标识。
     *
     * @param id - 模块导入标识。
     * @returns 命中虚拟入口时返回内部解析标识。
     */
    resolveId(id) {
      if (id === _virtualId)
        return _resolvedId
    },

    /**
     * 为虚拟入口返回空模块源码以驱动 Vite 构建生命周期。
     *
     * @param id - 解析后的模块标识。
     * @returns 命中虚拟入口时返回空导出源码。
     */
    load(id) {
      if (id === _resolvedId)
        return 'export {}'
    },

    /**
     * 移除虚拟入口 chunk，并在发布模式下输出技能映射表、说明文档与许可材料。
     *
     * @param _options - 输出配置项。
     * @param bundle - 本次构建的产物集合。
     */
    async generateBundle(_options, bundle) {
      const virtualOutputs = Object.entries(bundle)
        .filter(([, output]) => output.type === 'chunk' && output.isEntry && output.facadeModuleId === _resolvedId)
      const virtualFileNames = virtualOutputs.map(([fileName]) => fileName)
      const sourcemapFileNames = virtualOutputs
        .map(([, output]) => (output.type === 'chunk' ? output.sourcemapFileName : undefined))
        .filter(fileName => typeof fileName === 'string')
      virtualFileNames.concat(sourcemapFileNames).forEach(fileName => delete bundle[fileName])

      if (this.environment.config.mode !== 'release')
        return

      const skillMapSource = await _createSkillMap(_selectedSkills)
      this.emitFile({ type: 'asset', fileName: 'docs/skills.tsv', source: skillMapSource })

      const { root } = this.environment.config
      const releaseDocuments = [
        { fileName: 'README.md', sourcePath: join(root, 'README.md'), optional: false },
        { fileName: 'LICENSE', sourcePath: join(dirname(dirname(root)), 'LICENSE'), optional: false },
        { fileName: 'NOTICE', sourcePath: join(root, 'NOTICE'), optional: true },
      ]
      const emitTasks = releaseDocuments.map(async ({ fileName, sourcePath, optional }) => {
        const info = lstatSync(sourcePath, { throwIfNoEntry: false })
        if (!info && optional)
          return
        if (!info?.isFile() || info.nlink !== 1)
          return this.error(`正式材料需要独立的普通文件：${sourcePath}`)

        const source = await readFile(sourcePath)
        this.emitFile({ type: 'asset', fileName: `docs/${fileName}`, source })
      })
      await Promise.all(emitTasks)
    },

    /**
     * 按前置扫描快照的洁净文件清单将已启用技能写出至 `core/payload/skill`。
     *
     * @param outputOptions - 打包器为当前产物使用的输出选项。
     */
    async writeBundle(outputOptions) {
      const { dir } = outputOptions
      if (!dir)
        return this.error('技能构建需要输出目录')

      const payload = join(dir, 'core/payload')
      await Promise.all([
        mkdir(join(payload, 'skill'), { recursive: true }),
        mkdir(join(dir, 'docs'), { recursive: true }),
      ])
      const copyTasks = _selectedSkills.map(skill => _copySkillFiles(payload, skill))
      await Promise.all(copyTasks)
    },

    /**
     * 保留构建结束钩子占位以维持插件接口完整。
     */
    closeBundle() {},
  }
}
