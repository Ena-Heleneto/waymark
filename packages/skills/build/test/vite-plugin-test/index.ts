import type { Plugin, ResolvedConfig } from 'vite'
import type useSourceScanner from '#build/utils/use-source-scanner/index'
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import resolveTestCases from '#build/test/vite-plugin-test/resolve-test-cases'

export default function vitePluginTest(): Plugin {
  /**
   * 引擎前置扫描产出的只读快照类型。
   */
  type ScannerSnapshot = Awaited<ReturnType<typeof useSourceScanner>>

  /**
   * 校验解析后的两级测试用例列表类型。
   */
  type ResolvedCases = Awaited<ReturnType<typeof resolveTestCases>>

  /**
   * 当前技能包根目录绝对路径，用于定位运行时入口脚本目录。
   */
  const _packageDir = dirname(fileURLToPath(import.meta.resolve('#package.json')))

  /**
   * 独立测试包运行时源码目录绝对路径。
   */
  const _runtimeSourceDir = join(_packageDir, 'build/test/vite-plugin-test/runtime')

  /**
   * 从构建引擎读取前置扫描快照的回调引用，在 `configResolved` 阶段绑定。
   */
  let _getEngineSnapshot: (() => ScannerSnapshot) | undefined

  /**
   * 本次构建使用的 Vite 模式名称。
   */
  let _mode = 'production'

  /**
   * 本次构建前置扫描选中的已启用技能清单。
   */
  let _selectedSkills: ScannerSnapshot['skills'] = []

  /**
   * 构建开始阶段校验通过的测试用例解析结果列表。
   */
  let _resolvedCases: ResolvedCases = []

  /**
   * 按前置扫描快照的洁净文件清单复制单个已启用技能至 `dist/test/skills/<collection>/<skill>/`。
   *
   * @param testRoot - `dist/test` 根目录绝对路径。
   * @param skill - 单个已启用技能快照条目。
   */
  async function _copySkillSnapshot(testRoot: string, skill: ScannerSnapshot['skills'][number]) {
    const skillRoot = join(testRoot, 'skills', skill.collection, skill.name)
    await mkdir(skillRoot, { recursive: true })
    const copyTasks = skill.files.map(async ({ source, relativePath }) => {
      const targetPath = join(skillRoot, relativePath)
      await mkdir(dirname(targetPath), { recursive: true })
      await copyFile(source, targetPath)
    })
    await Promise.all(copyTasks)
  }

  /**
   * 将单个校验通过的测试用例复制至 `dist/test/cases/` 对应目录，并将 `verify.ts` 写出为零外部依赖的 `verify.mjs`。
   *
   * @param testRoot - `dist/test` 根目录绝对路径。
   * @param item - 单个已校验的测试用例解析结果。
   */
  async function _writeTestCase(testRoot: string, item: ResolvedCases[number]) {
    const caseRoot = join(testRoot, item.descriptor.caseDir)
    await mkdir(join(caseRoot, 'workspace'), { recursive: true })

    const staticFiles = item.files.filter(({ relativePath }) => relativePath !== 'verify.ts')
    const copyTasks = staticFiles.map(async ({ source, relativePath }) => {
      const targetPath = join(caseRoot, relativePath)
      await mkdir(dirname(targetPath), { recursive: true })
      await copyFile(source, targetPath)
    })
    const writeVerifyTask = writeFile(join(caseRoot, 'verify.mjs'), item.verifyCode, 'utf8')
    await Promise.all(copyTasks.concat([writeVerifyTask]))
  }

  return {
    name: 'vite-plugin-test',
    apply: 'build',

    /**
     * 在 Vite 配置解析阶段定位顶层构建引擎并绑定只读快照读取回调与构建模式。
     *
     * @param config - Vite 已解析的顶层构建配置。
     */
    configResolved(config: ResolvedConfig) {
      const enginePlugin = config.plugins.find(plugin => plugin.name === 'vite-plugin-engine')
      const engineApi: unknown = enginePlugin?.api
      if (typeof engineApi !== 'object' || engineApi === null || !('getSnapshot' in engineApi) || typeof engineApi.getSnapshot !== 'function')
        throw new Error('测试包构建插件依赖 vite-plugin-engine 提供前置扫描快照')

      const readSnapshot = engineApi.getSnapshot
      _getEngineSnapshot = () => readSnapshot()
      _mode = config.mode
    },

    /**
     * 在清理输出目录前消费前置扫描快照，校验全部两级测试用例契约并预编译 `verify.mjs`。
     */
    async buildStart() {
      if (!_getEngineSnapshot)
        return this.error('测试包构建插件尚未绑定构建引擎快照')

      const { skills, tests } = _getEngineSnapshot()
      _selectedSkills = skills
      _resolvedCases = await resolveTestCases(tests)
    },

    /**
     * 将独立可执行测试包产物（`run.mjs`、`runtime/`、洁净 `skills/`、两级 `cases/` 与 `manifest.json`）写出至 `dist/test/`。
     *
     * @param outputOptions - 打包器为当前产物使用的输出选项。
     */
    async writeBundle(outputOptions) {
      const { dir } = outputOptions
      if (!dir)
        return this.error('测试包构建需要输出目录')

      const testRoot = join(dir, 'test')
      const runtimeOutDir = join(testRoot, 'runtime')
      await mkdir(runtimeOutDir, { recursive: true })

      const runtimeEntries = await readdir(_runtimeSourceDir, { withFileTypes: true })
      const helperEntries = runtimeEntries.filter(entry => entry.isFile() && entry.name !== 'run.mjs')
      const helperCopyTasks = helperEntries.map(entry => copyFile(join(_runtimeSourceDir, entry.name), join(runtimeOutDir, entry.name)))
      const runEntryTask = copyFile(join(_runtimeSourceDir, 'run.mjs'), join(testRoot, 'run.mjs'))
      const skillTasks = _selectedSkills.map(skill => _copySkillSnapshot(testRoot, skill))
      const caseTasks = _resolvedCases.map(item => _writeTestCase(testRoot, item))

      const skillIndexEntries = _selectedSkills
        .map(skill => [`${skill.collection}/${skill.name}`, { collection: skill.collection, name: skill.name, dir: posix.join('skills', skill.collection, skill.name) }] as const)
        .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      const skillsIndex = Object.fromEntries(skillIndexEntries)
      const caseDescriptors = _resolvedCases.map(({ descriptor }) => descriptor)
      const manifest = { schemaVersion: 1, mode: _mode, generatedAt: new Date().toISOString(), skills: skillsIndex, cases: caseDescriptors }
      const manifestTask = writeFile(join(testRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')

      const allTasks = [runEntryTask, manifestTask].concat(helperCopyTasks, skillTasks, caseTasks)
      await Promise.all(allTasks)
    },
  }
}
