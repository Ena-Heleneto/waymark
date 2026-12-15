import type { Plugin, PluginOption, ResolvedConfig, Rolldown } from 'vite'
import { createHash } from 'node:crypto'
import { posix } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createEngineInstallScript } from '#build/engine/install-script'
import useSourceScanner from '#build/utils/use-source-scanner/index'

export default function vitePluginEngine(): Plugin {
  /**
   * 引擎资产直接写入展开 payload 的引擎目录。
   */
  const _engineOutputPrefix = 'core/payload/engine/'

  /**
   * 子插件默认导出必须携带的运行时品牌标识。
   */
  const _pluginHandleBrand = Symbol.for('foundry.skills.pluginHandle')

  /**
   * 当前构建配置解析完成后缓存的只读扫描快照。
   */
  let _snapshot: Awaited<ReturnType<typeof useSourceScanner>> | undefined

  /**
   * 拦截子插件 `emitFile` 调用，将产出路径限制在 `core/payload/engine/` 目录内并自动补齐前缀。
   *
   * @param emitFile - 原始 `emitFile` 绑定函数。
   * @param _context - 调用上下文占位。
   * @param args - 传入的单个输出文件描述参数列表。
   * @returns 原始 `emitFile` 返回的资产引用标识。
   */
  function _applyEmitFile(emitFile: Rolldown.PluginContext['emitFile'], _context: unknown, args: [Rolldown.EmittedFile]) {
    const [file] = args
    let fileName: string
    if (file.type === 'prebuilt-chunk') {
      fileName = file.fileName
    }
    else if (file.fileName != null) {
      fileName = file.fileName
    }
    else {
      const name = file.name || (file.type === 'asset' ? 'asset' : 'chunk')
      const hash = createHash('sha256').update(file.type === 'asset' ? file.source : file.id).digest('hex').slice(0, 12)
      const extension = posix.extname(name)
      fileName = file.type === 'chunk'
        ? `${name}-${hash}.js`
        : `${name.slice(0, name.length - extension.length)}-${hash}${extension}`
    }

    const rawPaths: [string, string?] = file.type === 'prebuilt-chunk' && file.sourcemapFileName !== undefined
      ? [fileName, file.sourcemapFileName]
      : [fileName]
    const normalizedPaths = rawPaths.map((path) => {
      if (path === undefined)
        return undefined

      const relativePath = path.replaceAll('\\', '/')
      if (!relativePath || posix.isAbsolute(relativePath) || /^[a-z]:/i.test(relativePath) || relativePath.split('/').includes('..'))
        throw new Error(`子插件产物路径必须位于 engine 目录内：${path}`)

      return posix.join(_engineOutputPrefix, relativePath)
    })

    const nextFile = file.type === 'prebuilt-chunk'
      ? Object.assign({}, file, { fileName: normalizedPaths[0], sourcemapFileName: normalizedPaths[1] })
      : Object.assign({}, file, { fileName: normalizedPaths[0] })
    return emitFile(nextFile)
  }

  /**
   * 子插件 `emitFile` 代理处理器，用于强制重写产物输出目录。
   */
  const _emissionProxy: ProxyHandler<Rolldown.PluginContext['emitFile']> = { apply: _applyEmitFile }

  /**
   * 拦截子插件上下文属性读取，将 `emitFile` 替换为带路径围栏的代理函数。
   *
   * @param target - 原始插件上下文对象。
   * @param key - 访问的属性键名。
   * @returns 绑定或代理后的上下文属性值。
   */
  function _getContextProperty(target: object, key: string | symbol) {
    const value: unknown = Reflect.get(target, key, target)
    if (key === 'emitFile' && typeof value === 'function')
      return new Proxy(value.bind(target), _emissionProxy)

    return typeof value === 'function' ? value.bind(target) : value
  }

  /**
   * 子插件上下文代理处理器，拦截 `emitFile` 访问并绑定其余上下文方法。
   */
  const _contextProxy: ProxyHandler<object> = { get: _getContextProperty }

  /**
   * 拦截子插件钩子调用，为携带 `emitFile` 的插件上下文套上路径围栏代理。
   *
   * @param hook - 子插件原始钩子函数。
   * @param context - 当前钩子绑定的 `this` 上下文。
   * @param args - 钩子调用实参列表。
   * @returns 原始钩子的返回值。
   */
  function _applyHook(hook: (...args: unknown[]) => unknown, context: unknown, args: unknown[]) {
    if (typeof context !== 'object' || context === null || !('emitFile' in context) || typeof context.emitFile !== 'function')
      return Reflect.apply(hook, context, args)

    return Reflect.apply(hook, new Proxy(context, _contextProxy), args)
  }

  /**
   * 子插件钩子函数代理处理器，用于注入上下文路径围栏。
   */
  const _hookProxy: ProxyHandler<(...args: unknown[]) => unknown> = { apply: _applyHook }

  /**
   * 递归包裹子插件定义（支持数组与异步插件），对其除 `api` 外的全部钩子附加路径围栏代理。
   *
   * @param option - 子插件工厂返回的插件定义。
   * @returns 已注入路径围栏代理的插件定义。
   */
  function _scopePluginOption(option: PluginOption): PluginOption | Promise<PluginOption> {
    if (!option)
      return option
    if (Array.isArray(option)) {
      const scopedList = option.map(_scopePluginOption)
      return Promise.all(scopedList)
    }
    if (option instanceof Promise)
      return option.then(_scopePluginOption)

    const plugin: Plugin = Object.assign(Object.create(Object.getPrototypeOf(option)), option)
    const hookEntries = Object.entries(option).filter(([key]) => key !== 'api')
    hookEntries.forEach(([key, hook]) => {
      if (typeof hook === 'function')
        Reflect.set(plugin, key, new Proxy(hook, _hookProxy))
      else if (typeof hook === 'object' && hook !== null && 'handler' in hook && typeof hook.handler === 'function')
        Reflect.set(plugin, key, Object.assign({}, hook, { handler: new Proxy(hook.handler, _hookProxy) }))
    })
    return plugin
  }

  /**
   * 导入单个子插件入口，校验 `definePluginHandle` 品牌标识并注入当前构建快照。
   *
   * @param entry - 扫描快照中的单个子插件入口记录。
   * @param entry.source - 子插件来源类型（`全局`）。
   * @param entry.entryPath - 子插件入口文件绝对路径。
   * @param currentSnapshot - 当前构建冻结的只读扫描快照。
   * @returns 经路径围栏代理包裹后的子插件定义。
   */
  async function _loadSubPlugin(
    { source, entryPath }: Awaited<ReturnType<typeof useSourceScanner>>['plugins'][number],
    currentSnapshot: Awaited<ReturnType<typeof useSourceScanner>>,
  ): Promise<PluginOption> {
    try {
      const { default: createPlugin }: { default: unknown } = await import(pathToFileURL(entryPath).href)
      if (typeof createPlugin !== 'function' || Reflect.get(createPlugin, _pluginHandleBrand) !== true)
        throw new TypeError('默认导出必须是通过 definePluginHandle 包装的 Vite 插件工厂')

      const created: PluginOption = await Promise.resolve(Reflect.apply(createPlugin, undefined, [currentSnapshot]))
      return await _scopePluginOption(created)
    }
    catch (cause) {
      throw new Error(`加载${source}子插件失败：${entryPath}`, { cause })
    }
  }

  /**
   * 在后置阶段汇总全部子插件生成的挂载脚本并写出引擎统一入口 `core/payload/engine/install.sh`。
   *
   * @param _options - 输出配置项。
   * @param bundle - 本次构建产物集合。
   */
  function _generateEngineInstallBundle(this: Rolldown.PluginContext, _options: unknown, bundle: Rolldown.OutputBundle) {
    const entryPath = `${_engineOutputPrefix}install.sh`
    if (bundle[entryPath])
      return this.error(`引擎统一入口路径已被占用：${entryPath}`)

    const scripts = Object.values(bundle)
      .filter(output =>
        output.type === 'asset'
        && output.fileName.startsWith(_engineOutputPrefix)
        && output.fileName !== `${_engineOutputPrefix}script/hidden-install.sh`
        && output.fileName.endsWith('.sh'),
      )
      .map(output => output.fileName.slice(_engineOutputPrefix.length))
      .sort()
    this.emitFile({ type: 'asset', fileName: entryPath, source: createEngineInstallScript(scripts) })
  }

  /**
   * 读取当前构建的前置扫描快照。
   *
   * @returns 已就绪的只读扫描快照。
   * @throws 在 `configResolved` 完成前置扫描前调用时抛错。
   */
  function getSnapshot() {
    if (!_snapshot)
      throw new Error('构建引擎前置扫描快照尚未就绪')

    return _snapshot
  }

  /**
   * 在配置解析完成后于钩子顶部解构调用异步源码扫描器并缓存只读快照，供子插件与同次构建的其他插件共享。
   *
   * @param config - Vite 已解析的顶层构建配置。
   */
  async function configResolved(config: ResolvedConfig) {
    const { skills, docs, tests, plugins } = await useSourceScanner(config.mode, config.root)
    _snapshot = Object.freeze({ skills, docs, tests, plugins })
  }

  /**
   * 按扫描快照中的子插件入口顺序注册全局子插件，向通过 `definePluginHandle` 导出的子插件注入只读快照，并在 payload 引擎目录交付资产与统一入口。
   *
   * @returns 子插件及后置入口生成插件，由 Vite 执行各自构建钩子。
   * @throws 子插件导入、品牌校验、解析或工厂调用失败时，附带实际入口路径抛错。
   */
  async function applyToEnvironment(): Promise<PluginOption[]> {
    const currentSnapshot = getSnapshot()
    const pluginTasks = currentSnapshot.plugins.map(entry => _loadSubPlugin(entry, currentSnapshot))
    const loadedPlugins = await Promise.all(pluginTasks)
    const installPlugin: PluginOption = { name: 'vite-plugin-engine-install', apply: 'build', enforce: 'post', generateBundle: { order: 'post', handler: _generateEngineInstallBundle } }
    return loadedPlugins.concat([installPlugin])
  }

  return { name: 'vite-plugin-engine', apply: 'build', api: { getSnapshot }, configResolved, applyToEnvironment }
}
