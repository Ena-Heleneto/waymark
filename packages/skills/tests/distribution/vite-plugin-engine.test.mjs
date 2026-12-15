import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

/**
 * 引擎源码及全局子插件在隔离包内使用同一目录。
 */
const engineDirectory = 'build/engine'

/**
 * 复制引擎、前置扫描器与包装器到隔离包，测试后清理整个夹具。
 */
function fixture(t) {
  /**
   * 每次测试独占包根，避免动态导入缓存串扰。
   */
  const root = mkdtempSync(join(tmpdir(), 'foundry-plugin-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'src'))
  /**
   * 保留正式包的模块位置和导入别名，按测试场景另建全局子插件。
   */
  const copiedFiles = [
    'package.json',
    'utils/define-plugin-handle.ts',
    'build/utils/use-source-scanner/index.ts',
    'build/utils/use-source-scanner/read-source-tree.ts',
    'build/utils/use-source-scanner/module/docs.ts',
    'build/utils/use-source-scanner/module/plugins.ts',
    'build/utils/use-source-scanner/module/skills.ts',
    'build/utils/use-source-scanner/module/tests.ts',
    ...['index.ts', 'install-script.ts', 'install.source.sh'].map(file => join(engineDirectory, file)),
  ]
  for (const relative of copiedFiles)
    write(root, relative, readFileSync(new URL(`../../${relative}`, import.meta.url)))
  return root
}

/**
 * 将配置或插件源码写入隔离来源。
 */
function write(root, relative, source) {
  mkdirSync(dirname(join(root, relative)), { recursive: true })
  writeFileSync(join(root, relative), source)
}

/**
 * 使用真实集合配置辅助函数生成夹具配置。
 */
function configure(root, name, options = {}) {
  write(root, `src/${name}/collection.config.ts`, `
    import { defineCollectionHandle } from ${JSON.stringify(new URL('../../utils/define-collection-handle.ts', import.meta.url).href)}
    export default defineCollectionHandle(${JSON.stringify({ packageName: name, mcp: false, skill: {}, ...options })})
  `)
}

/**
 * 写入通过 definePluginHandle 包装的全局子插件。
 */
function writeGlobalPlugin(root, directoryName, factoryBody) {
  write(root, `${engineDirectory}/sub-plugins/${directoryName}/index.ts`, `
    import { definePluginHandle } from '#utils/define-plugin-handle'
    export default definePluginHandle(${factoryBody})
  `)
}

/**
 * 从独占包加载真实引擎并执行前置扫描与子插件注册。
 */
async function loadFixtureEngine(root, mode = 'development') {
  /**
   * 模块从隔离包解析内部目录和导入别名。
   */
  const { default: vitePluginEngine } = await import(pathToFileURL(join(root, engineDirectory, 'index.ts')).href)
  const plugin = vitePluginEngine()
  await plugin.configResolved({ mode, root })
  return {
    snapshot: plugin.api.getSnapshot(),
    plugins: await plugin.applyToEnvironment(),
  }
}

test('加载全局子插件时跳过备份、非标准层级、软链接与集合 plugin 目录', async (t) => {
  /**
   * 非法或已移除分支的入口一旦被误加载就抛错，验证扫描过滤生效。
   */
  const root = fixture(t)
  configure(root, 'workflow', { skill: { demo: { enabled: true } } })
  write(root, 'src/workflow/demo/SKILL.md', '# demo\n')
  write(root, 'src/workflow/plugin/vite-plugin-collection/index.ts', 'throw new Error("已移除集合 plugin 分支，不应加载")')

  writeGlobalPlugin(root, 'vite-plugin-global', '(snapshot) => ({ name: "global:" + snapshot.skills.length })')
  write(root, `${engineDirectory}/sub-plugins/vite-plugin-global_copy/index.ts`, 'throw new Error("备份目录不应加载")')
  write(root, `${engineDirectory}/sub-plugins/attachment/vite-plugin-deep/index.ts`, 'throw new Error("不递归子目录")')
  write(root, `${engineDirectory}/sub-plugins/helper/index.ts`, 'throw new Error("非 vite-plugin- 前缀目录不应加载")')

  write(root, 'outside/index.ts', 'throw new Error("不跟随全局子插件软链接")')
  symlinkSync(join(root, 'outside'), join(root, `${engineDirectory}/sub-plugins/vite-plugin-link`), 'dir')
  mkdirSync(join(root, `${engineDirectory}/sub-plugins/vite-plugin-linked-entry`), { recursive: true })
  symlinkSync(join(root, 'outside/index.ts'), join(root, `${engineDirectory}/sub-plugins/vite-plugin-linked-entry/index.ts`))

  const { plugins, snapshot } = await loadFixtureEngine(root)
  assert.equal(snapshot.skills.length, 1)
  assert.deepEqual(plugins.map(plugin => plugin.name), ['global:1', 'vite-plugin-engine-install'])
})

test('移除全局子插件入口后重新加载配置不再发现该插件', async (t) => {
  /**
   * 同一来源重复扫描时只读取仍存在的入口，不缓存插件名单。
   */
  const root = fixture(t)
  writeGlobalPlugin(root, 'vite-plugin-demo', '() => ({ name: "demo" })')
  assert.deepEqual((await loadFixtureEngine(root)).plugins.map(plugin => plugin.name), ['demo', 'vite-plugin-engine-install'])
  rmSync(join(root, `${engineDirectory}/sub-plugins/vite-plugin-demo/index.ts`))
  assert.deepEqual((await loadFixtureEngine(root)).plugins.map(plugin => plugin.name), ['vite-plugin-engine-install'])
})

test('缺少全局子插件目录或子目录缺入口时正常返回统一入口插件', async (t) => {
  /**
   * 全局子插件目录为空或存在空壳目录不阻塞引擎加载。
   */
  const root = fixture(t)
  mkdirSync(join(root, `${engineDirectory}/sub-plugins/vite-plugin-empty`), { recursive: true })
  assert.deepEqual((await loadFixtureEngine(root)).plugins.map(plugin => plugin.name), ['vite-plugin-engine-install'])
})

test('拒绝未使用 definePluginHandle 包装的旧无参裸函数及坏子插件，并保留入口路径和原错', async (t) => {
  for (const { source, causePattern } of [
    { source: 'export default () => ({ name: "bare" })', causePattern: /definePluginHandle/u },
    { source: 'export default {}', causePattern: /definePluginHandle/u },
    { source: 'throw new Error("导入失败")', causePattern: /导入失败/u },
    {
      source: 'import { definePluginHandle } from \'#utils/define-plugin-handle\'\nexport default definePluginHandle(() => { throw new Error("工厂失败") })',
      causePattern: /工厂失败/u,
    },
    {
      source: 'import { definePluginHandle } from \'#utils/define-plugin-handle\'\nexport default definePluginHandle(() => [Promise.reject(new Error("嵌套失败"))])',
      causePattern: /嵌套失败/u,
    },
  ]) {
    /**
     * 各失败类型使用独立目录，避免复用失败模块缓存。
     */
    const root = fixture(t)
    const entry = `${engineDirectory}/sub-plugins/vite-plugin-broken/index.ts`
    write(root, entry, source)
    await assert.rejects(
      loadFixtureEngine(root),
      error => error.message.includes(join(root, entry)) && causePattern.test(error.cause?.message ?? ''),
    )
  }
})

test('前置扫描失败时阻塞引擎加载并保留旧构建产物', async (t) => {
  /**
   * 缺集合配置的集合目录应在前置扫描阶段直接抛错，且不会加载任何子插件。
   */
  const root = fixture(t)
  write(root, 'src/unconfigured/demo/SKILL.md', '# 缺集合配置\n')
  write(root, `${engineDirectory}/sub-plugins/vite-plugin-should-not-run/index.ts`, 'throw new Error("前置扫描失败后不应加载子插件")')
  await assert.rejects(loadFixtureEngine(root), /缺少集合配置/u)

  write(root, 'entry.js', 'export const value = 1\n')
  write(root, 'dist/previous.txt', '上一轮产物\n')

  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', `
    import { build } from ${JSON.stringify(import.meta.resolve('vite'))}
    import engine from './${engineDirectory}/index.ts'
    await build({
      configFile: false,
      plugins: [engine()],
      build: { emptyOutDir: true, rolldownOptions: { input: 'entry.js' } },
    })
  `], { cwd: root, encoding: 'utf8', timeout: 15_000 })

  assert.ifError(result.error)
  assert.ok(result.status > 0, result.stdout)
  assert.match(result.stderr, /缺少集合配置/u)
  assert.doesNotMatch(result.stderr, /前置扫描失败后不应加载子插件/u)
  assert.deepEqual(readdirSync(join(root, 'dist')), ['previous.txt'])
  assert.equal(readFileSync(join(root, 'dist/previous.txt'), 'utf8'), '上一轮产物\n')
})

test('隐匿脚本模板缺失时保留旧构建产物', (t) => {
  /**
   * 隔离包内加载真实引擎与隐匿插件，省略模板文件以复现缺件。
   */
  const root = fixture(t)
  /**
   * 隐匿子插件通过引擎的正常发现入口加载，且不再依赖 minify-shell-script.ts。
   */
  const hiddenPlugin = join(engineDirectory, 'sub-plugins/vite-plugin-hidden-install')
  for (const relative of [
    join(hiddenPlugin, 'index.ts'),
    join(hiddenPlugin, 'hidden-install.template.ts'),
  ])
    write(root, relative, readFileSync(new URL(`../../${relative}`, import.meta.url)))
  write(root, 'entry.js', 'export const value = 1')
  write(root, 'dist/previous.txt', '上一轮产物\n')

  /**
   * 在独占包的工作目录运行写盘构建，观察缺件时的真实输出目录。
   */
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', `
    import { build } from ${JSON.stringify(import.meta.resolve('vite'))}
    import engine from './${engineDirectory}/index.ts'
    await build({
      configFile: false,
      plugins: [engine()],
      build: { emptyOutDir: true, rolldownOptions: { input: 'entry.js' } },
    })
  `], { cwd: root, encoding: 'utf8', timeout: 15_000 })

  assert.ifError(result.error)
  assert.ok(result.status > 0, result.stdout)
  assert.match(result.stderr, /ENOENT.*hidden-install\.source\.sh/u)
  assert.deepEqual(readdirSync(join(root, 'dist')), ['previous.txt'])
  assert.equal(readFileSync(join(root, 'dist/previous.txt'), 'utf8'), '上一轮产物\n')
})

test('按稳定顺序加载异步嵌套全局子插件，注入只读快照并将产出写到 engine 下', async (t) => {
  /**
   * 导入顺序、只读快照注入与生成资产共同验证发现及 Vite 接线边界。
   */
  const root = fixture(t)
  configure(root, 'workflow', { skill: { alpha: { enabled: true } } })
  write(root, 'src/workflow/alpha/SKILL.md', '# alpha\n')
  /**
   * 打乱全局子插件的写入顺序，验证按固定的目录字典序加载。
   */
  for (const name of ['global-z', 'global-m', 'global-a']) {
    writeGlobalPlugin(root, `vite-plugin-${name}`, `async ({ skills }) => [false, [{
      name: '${name}',
      buildStart() {
        if ('${name}' === 'global-a') {
          this.emitFile({ type: 'asset', name: 'automatic.txt', source: 'automatic' })
          this.emitFile({ type: 'chunk', id: 'virtual:engine-entry', name: 'engine-entry' })
        }
      },
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const id = this.emitFile({ type: 'asset', fileName: 'reports/${name}.txt', source: skills.map(item => item.name).join(',') })
          if ('${name}' === 'global-a') {
            if (!bundle['direct.txt'])
              throw new Error('子插件生成钩子的 order 未生效')
            this.emitFile({ type: 'asset', fileName: 'reference.txt', source: this.getFileName(id) })
          }
        },
      },
    }]]`)
  }
  /**
   * 全局子插件按字典序加载，统一入口生成插件排在末尾。
   */
  const { plugins } = await loadFixtureEngine(root)
  assert.deepEqual(plugins.slice(0, -1).map(plugin => plugin[1][0].name), ['global-a', 'global-m', 'global-z'])
  assert.equal(plugins.at(-1).name, 'vite-plugin-engine-install')
  /**
   * 内存构建消费引擎结果，避免污染工作区 dist。
   */
  const result = await build({
    configFile: false,
    root,
    publicDir: false,
    logLevel: 'silent',
    plugins: [plugins, {
      name: 'test-entry',
      resolveId(id) {
        if (id === 'virtual:test' || id === 'virtual:engine-entry')
          return `\0${id}`
      },
      load(id) {
        if (id === '\0virtual:test' || id === '\0virtual:engine-entry')
          return 'export const value = 1'
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'direct.txt', source: 'top-level' })
      },
    }],
    build: { write: false, rolldownOptions: { input: 'virtual:test' } },
  })
  /**
   * 显式目录和文件名保留，自动命名文件也位于 core/payload/engine 内。
   */
  const assets = new Map(result.output.filter(item => item.type === 'asset').map(item => [item.fileName, item.source]))
  assert.deepEqual([...assets.keys()].filter(file => assets.get(file) !== 'automatic').sort(), [
    'core/payload/engine/install.sh',
    'core/payload/engine/reference.txt',
    'core/payload/engine/reports/global-a.txt',
    'core/payload/engine/reports/global-m.txt',
    'core/payload/engine/reports/global-z.txt',
    'direct.txt',
  ])
  assert.equal(assets.get('direct.txt'), 'top-level')
  assert.equal(assets.get('core/payload/engine/reports/global-a.txt'), 'alpha')
  assert.equal(assets.get('core/payload/engine/reference.txt'), 'core/payload/engine/reports/global-a.txt')
  assert.match([...assets.entries()].find(([, source]) => source === 'automatic')?.[0] ?? '', /^core\/payload\/engine\/.*automatic.*\.txt$/u)
  assert.match(result.output.find(item => item.type === 'chunk' && item.facadeModuleId === '\0virtual:engine-entry')?.fileName ?? '', /^core\/payload\/engine\/.*engine-entry.*\.js$/u)
  assert.equal(existsSync(join(root, 'dist')), false)
})

/**
 * 使用无参引擎入口进行真实 Vite 内存构建，不运行任何生成脚本。
 *
 * @param {string} root 隔离包根目录。
 * @param {string} mode Vite 构建模式；原有夹具沿用开发模式。
 */
async function buildEngine(root, mode = 'development') {
  /**
   * 从隔离包加载正式引擎工厂，由 Vite 提供环境而非工厂参数。
   */
  const { default: engine } = await import(pathToFileURL(join(root, engineDirectory, 'index.ts')).href)
  return build({
    configFile: false,
    mode,
    root,
    publicDir: false,
    logLevel: 'silent',
    plugins: [engine(), {
      name: 'engine-test-entry',
      resolveId: id => id === 'virtual:test' ? '\0virtual:test' : undefined,
      load: id => id === '\0virtual:test' ? 'export {}' : undefined,
    }],
    build: { write: false, rolldownOptions: { input: 'virtual:test' } },
  })
}

/**
 * 验证同一隔离包连续改变 Vite mode 时，引擎注入的前置扫描快照仅包含当次启用的集合技能。
 *
 * @param {import('node:test').TestContext} t 当前测试上下文。
 */
async function verifyEngineEnvironment(t) {
  /**
   * 在隔离包中声明一个仅在 release 模式启用的集合技能，并由全局探针子插件读取注入快照。
   */
  const root = fixture(t)
  write(root, 'src/probe/collection.config.ts', 'export default { packageName: "probe", mcp: false, skill: { "probe-skill": { enabled: true } }, enabled: mode => mode === "release" }')
  write(root, 'src/probe/probe-skill/SKILL.md', '# probe-skill\n')
  writeGlobalPlugin(root, 'vite-plugin-probe', `({ skills }) => ({
    name: 'mode-probe',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'probe.txt', source: \`\${this.environment.config.mode}:\${skills.map(item => item.name).join(',')}\` })
    },
  })`)

  for (const mode of ['production', 'release', 'production']) {
    /**
     * 读取本次构建产物，检查引擎入口始终存在且快照技能只在 release 出现。
     */
    const result = await buildEngine(root, mode)
    assert.ok(result.output.some(output => output.fileName === 'core/payload/engine/install.sh'))
    const probe = result.output.find(output => output.fileName === 'core/payload/engine/probe.txt')
    assert.equal(probe?.source, mode === 'release' ? 'release:probe-skill' : 'production:', mode)
  }
}

test('无参引擎由 Vite 环境按 mode 注入快照，连续构建不串用 mode', verifyEngineEnvironment)

/**
 * 声明后置生成脚本的真实全局子插件，避免依赖插件工厂偶然加载顺序。
 */
function scriptPlugin(root, files) {
  writeGlobalPlugin(root, 'vite-plugin-scripts', `() => ({
    name: 'scripts',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler() {
        for (const [fileName, source] of ${JSON.stringify(files)})
          this.emitFile({ type: 'asset', fileName, source })
      },
    },
  })`)
}

/**
 * 将内存构建资产放到独占包内，从另一个项目目录运行真实统一入口。
 */
function runEngine(root, result, ...args) {
  for (const asset of result.output.filter(item => item.type === 'asset'))
    write(root, `package/${asset.fileName}`, asset.source)
  mkdirSync(join(root, 'project with space'), { recursive: true })
  /**
   * 工作目录独立于包目录，验证入口不会切换业务脚本的项目根。
   */
  const run = spawnSync('bash', [join(root, 'package/core/payload/engine/install.sh'), ...args], {
    cwd: join(root, 'project with space'),
    encoding: 'utf8',
    timeout: 15_000,
  })
  assert.ifError(run.error)
  return run
}

test('统一入口调用后置子插件的脚本，保留路径字面量、顺序、参数和项目目录', async (t) => {
  /**
   * 文件名包含 Shell 特殊字符，辅助脚本与普通数据提供可观察的副作用。
   */
  const root = fixture(t)
  scriptPlugin(root, [
    ['script/02-second.sh', 'printf "second\\n" >> order\n'],
    ['script/01 \' $(touch injected).sh', 'printf "first\\n" >> order\nprintf "%s\\n" "$PWD" "$@" > arguments\n'],
    ['script/ignored.txt', 'touch ignored\n'],
    ['script/hidden-install.sh', 'touch hidden-ran\n'],
  ])
  /**
   * 真实内存输出必须包含统一入口，且未落盘或执行业务脚本。
   */
  const result = await buildEngine(root)
  assert.ok(result.output.some(item => item.fileName === 'core/payload/engine/install.sh'))
  assert.ok(result.output.some(item => item.fileName === 'core/payload/engine/script/hidden-install.sh'))
  assert.equal(existsSync(join(root, 'dist')), false)
  assert.equal(existsSync(join(root, 'order')), false)
  /**
   * 参数也包含 Shell 字面量，只允许业务脚本逐字接收。
   */
  const run = runEngine(root, result, 'value with space', '$(touch injected)')
  assert.equal(run.status, 0, run.stderr)
  assert.equal(readFileSync(join(root, 'project with space/order'), 'utf8'), 'first\nsecond\n')
  assert.equal(readFileSync(join(root, 'project with space/arguments'), 'utf8'), `${join(root, 'project with space')}\nvalue with space\n$(touch injected)\n`)
  assert.equal(existsSync(join(root, 'project with space/injected')), false)
  assert.equal(existsSync(join(root, 'project with space/ignored')), false)
  assert.equal(existsSync(join(root, 'project with space/hidden-ran')), false)
})

test('统一入口保留子脚本失败码并停止后续脚本', async (t) => {
  /**
   * 第二个脚本的标记用于证伪失败后仍继续运行的实现。
   */
  const root = fixture(t)
  scriptPlugin(root, [['a.sh', 'exit 23\n'], ['z.sh', 'touch should-not-run\n']])
  /**
   * 安装后调用失败仍必须返回业务脚本原退出码。
   */
  const run = runEngine(root, await buildEngine(root))
  assert.equal(run.status, 23, run.stderr)
  assert.equal(existsSync(join(root, 'project with space/should-not-run')), false)
})

/**
 * 预检查全部目标，避免前面的业务已执行才发现后续缺件或链接。
 */
for (const invalid of ['missing', 'file-link', 'directory-link']) {
  test(`统一入口拒绝 ${invalid} 且零子脚本执行`, async (t) => {
    /**
     * 先生成完整包，再独立损坏后续目标。
     */
    const root = fixture(t)
    scriptPlugin(root, [['a.sh', 'touch should-not-run\n'], ['nested/z.sh', 'touch should-not-run\n']])
    /**
     * 资产写入临时包，运行时直接读取被修改的同一份材料。
     */
    const result = await buildEngine(root)
    for (const asset of result.output.filter(item => item.type === 'asset'))
      write(root, `package/${asset.fileName}`, asset.source)
    rmSync(join(root, 'package/core/payload/engine/nested/z.sh'))
    if (invalid === 'file-link') {
      symlinkSync(join(root, 'package/core/payload/engine/a.sh'), join(root, 'package/core/payload/engine/nested/z.sh'))
    }
    else if (invalid === 'directory-link') {
      rmSync(join(root, 'package/core/payload/engine/nested'), { recursive: true })
      write(root, 'external/z.sh', 'touch should-not-run\n')
      symlinkSync(join(root, 'external'), join(root, 'package/core/payload/engine/nested'), 'dir')
    }
    /**
     * 空资产列表保留刚刚布置的损坏，不重新覆盖文件。
     */
    const run = runEngine(root, { output: [] })
    assert.equal(run.status, 2, run.stderr)
    assert.match(run.stderr, /nested\/z\.sh/u)
    assert.equal(existsSync(join(root, 'project with space/should-not-run')), false)
  })
}

test('无子脚本的入口正常退出，移除插件后不保留旧调用', async (t) => {
  /**
   * 首轮脚本存在，第二轮实际删除插件来源。
   */
  const root = fixture(t)
  scriptPlugin(root, [['removed.sh', 'exit 47\n']])
  assert.equal(runEngine(root, await buildEngine(root)).status, 47)
  rmSync(join(root, `${engineDirectory}/sub-plugins/vite-plugin-scripts`), { recursive: true })
  /**
   * 重建包不保留首轮脚本，也不能再调用首轮路径。
   */
  const result = await buildEngine(root)
  rmSync(join(root, 'package'), { recursive: true })
  assert.equal(runEngine(root, result).status, 0)
})

test('子插件占用统一入口路径时构建报错', async (t) => {
  /**
   * 入口由引擎独占，不能被子插件静默替换。
   */
  const root = fixture(t)
  scriptPlugin(root, [['install.sh', 'exit 0\n']])
  await assert.rejects(buildEngine(root), /engine\/install\.sh/u)
})
