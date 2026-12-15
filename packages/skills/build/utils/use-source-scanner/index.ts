import type { CollectionMode, CollectionOption, CollectionSkillOption } from '#utils/define-collection-handle'
import { lstatSync, readdirSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import readSourceTree from '#build/utils/use-source-scanner/read-source-tree'

/**
 * 供 `module/` 下各产物模块消费与填充的共享扫描上下文。
 *
 * @property mode - 当前 Vite 构建模式。
 * @property root - 当前构建扫描的包根目录。
 * @property sourceDir - 当前构建扫描的源码根目录。
 * @property collections - 已启用的集合基准清单。
 * @property collections[].directory - 集合源目录绝对路径。
 * @property collections[].config - 集合配置对象。
 * @property enabledSkills - 已启用且含正文的技能基准清单。
 * @property enabledSkills[].collection - 所属集合名称。
 * @property enabledSkills[].name - 技能目录名。
 * @property enabledSkills[].source - 技能源目录绝对路径。
 * @property enabledSkills[].config - 技能配置对象。
 * @property entries - 已通过安全校验的洁净平面目录条目清单。
 * @property entries[].area - 所属扫描区域标识。
 * @property entries[].collection - 所属集合名称，包级与全局区域为 `null`。
 * @property entries[].skill - 所属技能名称，非技能区域为 `null`。
 * @property entries[].source - 条目绝对路径。
 * @property entries[].relativePath - 相对对应扫描根的 POSIX 路径，扫描根自身为空字符串。
 * @property entries[].kind - 条目类型（普通文件、普通目录或软链接）。
 * @property skills - 技能包产物清单，由 `module/skills.ts` 填充。
 * @property skills[].collection - 所属集合名称。
 * @property skills[].name - 技能目录名。
 * @property skills[].source - 技能源目录绝对路径。
 * @property skills[].relativeTarget - 技能在归档 payload 中的相对目标路径。
 * @property skills[].config - 技能配置对象。
 * @property skills[].files - 技能目录下已排除 `tests/` 的递归普通文件路径清单。
 * @property skills[].files[].source - 文件源绝对路径。
 * @property skills[].files[].relativePath - 文件相对技能根目录的 POSIX 路径。
 * @property docs - 包级与集合级两层文档产物清单（含空集合占位页），由 `module/docs.ts` 填充。
 * @property docs[].scope - 文档来源层级（`package` 或 `collection`）。
 * @property docs[].kind - 文档载体类型（磁盘文件 `file` 或自动生成的占位页 `placeholder`）。
 * @property docs[].source - 磁盘文档源文件绝对路径（仅 `kind: 'file'` 时存在）。
 * @property docs[].content - 自动生成的占位页 Markdown 内容（仅 `kind: 'placeholder'` 时存在）。
 * @property docs[].relativeTarget - 对应 `dist/` 下的文档输出路径。
 * @property tests - 两级测试用例产物清单，由 `module/tests.ts` 填充。
 * @property tests[].id - 全局唯一用例标识。
 * @property tests[].scope - 测试用例作用域（`collection` 或 `skill`）。
 * @property tests[].collection - 所属集合名称。
 * @property tests[].skill - 所属技能目录名，集合级用例为 `null`。
 * @property tests[].name - 用例目录名。
 * @property tests[].sourceDir - 用例源目录绝对路径。
 * @property tests[].caseDir - 相对 `dist/test/` 的用例输出目录。
 * @property tests[].mountedSkills - 实验组待挂载的技能键列表。
 * @property tests[].files - 用例目录下递归收集的普通文件路径清单。
 * @property tests[].files[].source - 文件源绝对路径。
 * @property tests[].files[].relativePath - 文件相对用例根目录的 POSIX 路径。
 * @property plugins - 引擎子插件入口清单，由 `module/plugins.ts` 填充。
 * @property plugins[].source - 子插件来源类型（`全局`）。
 * @property plugins[].name - 子插件目录名。
 * @property plugins[].entryPath - 子插件入口文件绝对路径。
 */
export interface ScannerContext {
  readonly mode: string
  readonly root: string
  readonly sourceDir: string
  readonly collections: readonly { readonly directory: string, readonly config: CollectionOption }[]
  readonly enabledSkills: readonly { readonly collection: string, readonly name: string, readonly source: string, readonly config: CollectionSkillOption }[]
  readonly entries: readonly { readonly area: 'package-docs' | 'collection-docs' | 'collection-tests' | 'skill' | 'global-plugin', readonly collection: string | null, readonly skill: string | null, readonly source: string, readonly relativePath: string, readonly kind: 'file' | 'directory' | 'symlink' }[]
  skills: readonly { readonly collection: string, readonly name: string, readonly source: string, readonly relativeTarget: string, readonly config: CollectionSkillOption, readonly files: readonly { readonly source: string, readonly relativePath: string }[] }[]
  docs: readonly ({ readonly scope: 'package' | 'collection', readonly kind: 'file', readonly source: string, readonly relativeTarget: string } | { readonly scope: 'collection', readonly kind: 'placeholder', readonly content: string, readonly relativeTarget: string })[]
  tests: readonly { readonly id: string, readonly scope: 'collection' | 'skill', readonly collection: string, readonly skill: string | null, readonly name: string, readonly sourceDir: string, readonly caseDir: string, readonly mountedSkills: readonly string[], readonly files: readonly { readonly source: string, readonly relativePath: string }[] }[]
  plugins: readonly { readonly source: '全局', readonly name: string, readonly entryPath: string }[]
}

export default async function useSourceScanner(mode: string, root = process.cwd()) {
  if (mode !== 'development' && mode !== 'release' && mode !== 'production')
    throw new Error(`不支持的技能构建模式：${JSON.stringify(mode)}；可选 development、release、production`)

  /**
   * 附加扫描区域上下文后的统一平面条目类型。
   */
  type FlatSourceEntry = ScannerContext['entries'][number]

  /**
   * 扫描根所属的功能区域标识类型。
   */
  type ScanArea = FlatSourceEntry['area']

  /**
   * 通过构建模式校验后的强类型模式值，供集合启用条件求值使用。
   */
  const _collectionMode: CollectionMode = mode

  /**
   * 当前技能包根目录绝对路径，通过包别名锚定以消除相对路径依赖。
   */
  const _packageDir = dirname(fileURLToPath(import.meta.resolve('#package.json')))

  /**
   * 本次扫描对应的源码根目录路径。
   */
  const _sourceDir = join(root, 'src')

  /**
   * 校验集合、技能或用例名称为安全的单个目录名，防止路径穿越。
   *
   * @param name - 待校验的名称值。
   * @param label - 用于定位配置字段或目录来源的说明。
   * @throws 名称为空、非字符串、包含路径分隔符、空字节或盘符前缀时直接抛错。
   */
  function _assertDirectoryName(name: unknown, label: string): asserts name is string {
    if (typeof name !== 'string' || !name || name === '.' || name === '..' || /[/\\]/.test(name) || name.includes('\0') || /^[a-z]:/i.test(name))
      throw new Error(`${label} 必须是单个目录名：${JSON.stringify(name)}`)
  }

  /**
   * 加载单个候选集合配置并判断是否在当前构建模式下启用，同时前置塑形已启用技能候选项。
   *
   * @param name - `src/` 下的集合目录名。
   * @returns 已启用集合的目录、配置与技能候选项；未启用时返回 `undefined`。
   */
  async function _loadEnabledCollection(name: string) {
    const directory = join(_sourceDir, name)
    const configurationPath = join(directory, 'collection.config.ts')
    const configuration = lstatSync(configurationPath, { throwIfNoEntry: false })
    if (!configuration)
      throw new Error(`缺少集合配置：${configurationPath}`)
    if (!configuration.isFile())
      throw new Error(`集合配置必须是普通文件：${configurationPath}`)

    const { default: config }: { default: CollectionOption } = await import(pathToFileURL(configurationPath).href)
    const enabled = Boolean(typeof config.enabled === 'function' ? config.enabled(_collectionMode) : config.enabled)
    if (!enabled)
      return

    _assertDirectoryName(config.packageName, `${directory}/collection.config.ts 的 packageName`)
    const skillCandidates = Object.entries(config.skill)
      .filter(([, { enabled: skillEnabled }]) => skillEnabled)
      .map(([skillName, skillConfig]) => ({ directory, packageName: config.packageName, name: skillName, config: skillConfig }))
    return { directory, config, skillCandidates }
  }

  /**
   * 校验单个已启用技能候选项并解析其磁盘路径；缺失目录或正文文件时返回 `undefined`。
   *
   * @param candidate - 拍平后的单个已启用技能候选项。
   * @param candidate.directory - 所属集合目录绝对路径。
   * @param candidate.packageName - 所属集合包标识。
   * @param candidate.name - 技能目录名。
   * @param candidate.config - 技能配置对象。
   * @returns 通过校验的技能条目；无效项返回 `undefined`。
   */
  function _resolveEnabledSkill(candidate: { readonly directory: string, readonly packageName: string, readonly name: string, readonly config: CollectionSkillOption }) {
    _assertDirectoryName(candidate.name, `${candidate.directory}/collection.config.ts 的技能名`)
    const source = join(candidate.directory, candidate.name)
    const sourceInfo = lstatSync(source, { throwIfNoEntry: false })
    if (!sourceInfo)
      return
    if (sourceInfo.isSymbolicLink())
      return { collection: candidate.packageName, name: candidate.name, source, config: candidate.config }
    if (!sourceInfo.isDirectory() || !lstatSync(join(source, 'SKILL.md'), { throwIfNoEntry: false }))
      return

    return { collection: candidate.packageName, name: candidate.name, source, config: candidate.config }
  }

  /**
   * 对平面条目与已启用技能执行集中安全校验：拦截跨集合小写重名技能、非子插件区软链接、非法用例目录名与文档输出路径冲突，并剔除子插件区软链接。
   *
   * @param rawList - 树形展开后的原始平面条目清单。
   * @param targetSkills - 当前构建模式下已启用的技能基准清单。
   * @param enabledCollections - 当前构建模式下已启用的集合基准清单。
   * @returns 通过全部安全校验的洁净平面条目清单。
   * @throws 存在路径穿越、软链接、重名技能或文档输出路径冲突时直接抛错。
   */
  function _sanitizeEntries(
    rawList: readonly FlatSourceEntry[],
    targetSkills: readonly { readonly name: string, readonly source: string }[],
    enabledCollections: readonly { readonly directory: string, readonly config: CollectionOption }[],
  ) {
    const reversedSkillEntries = targetSkills
      .map(({ name, source }) => [name.toLowerCase(), source] as const)
      .reverse()
    const firstSourceByName = new Map(reversedSkillEntries)
    const duplicateSkill = targetSkills.find(({ name, source }) => firstSourceByName.get(name.toLowerCase()) !== source)
    if (duplicateSkill)
      throw new Error(`安装目录 .agents/skills/${duplicateSkill.name} 存在同名技能（安装名按小写比较）\n${firstSourceByName.get(duplicateSkill.name.toLowerCase())}\n${duplicateSkill.source}`)

    const forbiddenSymlink = rawList.find(entry => entry.kind === 'symlink' && entry.area !== 'global-plugin')
    if (forbiddenSymlink)
      throw new Error(`源路径不能包含软链接：${forbiddenSymlink.source}`)

    const safeList = rawList.filter(entry => entry.kind !== 'symlink')
    safeList
      .filter(entry => entry.kind === 'directory' && entry.area === 'collection-tests' && Boolean(entry.relativePath) && !entry.relativePath.includes('/'))
      .forEach(entry => _assertDirectoryName(entry.relativePath, `${entry.collection} 集合测试用例目录名`))
    safeList
      .filter(entry => entry.kind === 'directory' && entry.area === 'skill' && /^tests\/[^/]+$/.test(entry.relativePath))
      .forEach(entry => _assertDirectoryName(entry.relativePath.slice('tests/'.length), `${entry.collection}/${entry.skill} 技能测试用例目录名`))

    const packageDocTargets = safeList
      .filter(entry => entry.kind === 'file' && entry.area === 'package-docs')
      .map(entry => ({ target: posix.join('docs', entry.relativePath), source: entry.source }))
    const collectionDocEntries = safeList.filter(entry => entry.kind === 'file' && entry.area === 'collection-docs' && Boolean(entry.collection))
    const collectionDocTargets = collectionDocEntries.map(entry => ({ target: posix.join('docs', entry.collection ?? '', entry.relativePath), source: entry.source }))
    const collectionDocNames = collectionDocEntries.map(entry => entry.collection)
    const collectionsWithDocs = new Set(collectionDocNames)
    const placeholderDocTargets = enabledCollections
      .filter(({ config: { packageName, docs } }) => Boolean(docs) && !collectionsWithDocs.has(packageName))
      .map(({ directory, config: { packageName } }) => ({ target: posix.join('docs', packageName, 'index.md'), source: join(directory, 'docs') }))
    const allDocTargets = packageDocTargets.concat(collectionDocTargets, placeholderDocTargets)
    const reversedDocEntries = allDocTargets
      .map(({ target, source }) => [target, source] as const)
      .reverse()
    const firstSourceByDocTarget = new Map(reversedDocEntries)
    const duplicateDoc = allDocTargets.find(({ target, source }) => firstSourceByDocTarget.get(target) !== source)
    if (duplicateDoc)
      throw new Error(`文档输出路径冲突：${duplicateDoc.target}\n${firstSourceByDocTarget.get(duplicateDoc.target)}\n${duplicateDoc.source}`)

    return safeList
  }

  /**
   * 源码根目录下按字典序排列的候选集合目录名清单。
   */
  const _collectionNames = readdirSync(_sourceDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort()

  /**
   * 并行加载全部候选集合配置后的原始结果列表。
   */
  const _collectionTasks = _collectionNames.map(_loadEnabledCollection)
  const _loadedCollections = await Promise.all(_collectionTasks)

  /**
   * 当前构建模式下已启用的集合基准清单。
   */
  const _enabledCollections = _loadedCollections.filter(collection => collection !== undefined)

  /**
   * 当前构建模式下已启用且含正文的技能基准清单。
   */
  const _enabledSkills = _enabledCollections
    .flatMap(({ skillCandidates }) => skillCandidates)
    .map(_resolveEnabledSkill)
    .filter(item => item !== undefined)

  /**
   * 当前构建模式下至少包含一项已启用技能的集合名称集合。
   */
  const _enabledSkillCollections = _enabledSkills.map(({ collection }) => collection)
  const _collectionsWithEnabledSkills = new Set(_enabledSkillCollections)

  /**
   * 包级与全局插件固定扫描根清单。
   */
  const _baseScanRoots: readonly { readonly area: ScanArea, readonly collection: string | null, readonly skill: string | null, readonly rootDir: string }[] = [
    { area: 'package-docs', collection: null, skill: null, rootDir: join(root, 'docs') },
    { area: 'global-plugin', collection: null, skill: null, rootDir: join(_packageDir, 'build/engine/sub-plugins') },
  ]

  /**
   * 各已启用集合对应的文档与测试扫描根清单。
   */
  const _collectionDocRoots = _enabledCollections
    .filter(({ config: { docs } }) => Boolean(docs))
    .map(({ directory, config: { packageName } }) => ({ area: 'collection-docs' as const, collection: packageName, skill: null, rootDir: join(directory, 'docs') }))
  const _collectionTestRoots = _enabledCollections
    .filter(({ config: { packageName } }) => _collectionsWithEnabledSkills.has(packageName))
    .map(({ directory, config: { packageName } }) => ({ area: 'collection-tests' as const, collection: packageName, skill: null, rootDir: join(directory, 'tests') }))

  /**
   * 各已启用技能目录对应的扫描根清单。
   */
  const _skillScanRoots = _enabledSkills.map(({ collection, name, source }) => ({ area: 'skill' as const, collection, skill: name, rootDir: source }))

  /**
   * 本次构建需要一次性采集目录树的全部扫描根入口清单。
   */
  const _scanRoots = _baseScanRoots.concat(_collectionDocRoots, _collectionTestRoots, _skillScanRoots)

  /**
   * 汇总全部扫描根采集到的原始平面目录条目清单。
   */
  const _rawEntries = _scanRoots.flatMap(readSourceTree)

  /**
   * 通过集中安全校验与清洗后的洁净平面条目清单，供各内部模块直接消费。
   */
  const _entries = _sanitizeEntries(_rawEntries, _enabledSkills, _enabledCollections)

  /**
   * 传递给 `module/` 下各产物模块的共享上下文对象。
   */
  const _ctx: ScannerContext = { mode, root, sourceDir: _sourceDir, collections: _enabledCollections, enabledSkills: _enabledSkills, entries: _entries, skills: [], docs: [], tests: [], plugins: [] }

  /**
   * 产物处理模块目录绝对路径。
   */
  const _moduleDir = join(_packageDir, 'build/utils/use-source-scanner/module')

  /**
   * 按字典序发现的产物处理模块文件名清单。
   */
  const _moduleNames = readdirSync(_moduleDir, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.ts'))
    .map(entry => entry.name)
    .sort()

  /**
   * 动态加载产物处理模块的异步任务列表。
   */
  const _moduleTasks = _moduleNames.map(name => import(pathToFileURL(join(_moduleDir, name)).href))

  /**
   * 动态加载后的产物处理模块列表。
   */
  const _modules: unknown[] = await Promise.all(_moduleTasks)
  _modules
    .map(module => (typeof module === 'object' && module !== null && 'install' in module && typeof module.install === 'function' ? module.install : undefined))
    .filter(install => install !== undefined)
    .forEach(install => install(_ctx))

  /**
   * 按需暴露给外部构建引擎与插件消费的四类最终只读扫描产物。
   */
  const { skills, docs, tests, plugins } = _ctx

  return Object.freeze({ skills, docs, tests, plugins })
}
