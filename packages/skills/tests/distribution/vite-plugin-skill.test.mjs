import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, posix, resolve } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { parse as parseYaml } from 'yaml'
import { minifyShellScript } from '../../build/utils/minify-shell-script.ts'

/**
 * 完整 Vite 构建夹具配置的隔离下载根。
 */
const fixtureDownloadBase = 'https://downloads.example.invalid/skills'

/**
 * 为真实构建准备独占来源和旧产物，结束后清理整个测试项目。
 * @param {import('node:test').TestContext} t 当前用例。
 * @returns {{ root: string, collection: string, source: string, output: string }} 测试目录。
 */
function skillFixture(t) {
  /**
   * 所有异常输入和复制目标都位于该临时项目。
   */
  const root = mkdtempSync(join(tmpdir(), 'foundry-skill-input-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  /**
   * 使用独立配置避免模块缓存影响其他用例。
   */
  const collection = join(root, 'src/workflow')
  /**
   * 默认提供一项可被真实扫描器选中的技能。
   */
  const source = join(collection, 'sample')
  /**
   * 构建失败时必须保留的上一轮输出。
   */
  const output = join(root, 'dist')
  mkdirSync(source, { recursive: true })
  mkdirSync(output)
  writeFileSync(join(source, 'SKILL.md'), '# 示例技能\n')
  writeFileSync(join(output, 'previous.txt'), '上一轮产物\n')
  writeSkillConfig(collection)
  return { root, collection, source, output }
}

/**
 * 写入参与默认生产构建的集合夹具，使原有校验用例不被集合筛选跳过。
 * @param {string} collection 集合目录。
 * @param {unknown} packageName 集合目标名称。
 * @param {Record<string, { enabled: boolean }>} skill 启用选择。
 */
function writeSkillConfig(collection, packageName = 'workflow', skill = { sample: { enabled: true } }) {
  writeFileSync(join(collection, 'collection.config.ts'), `export default ${JSON.stringify({ packageName, publish: true, skill })}\n`)
}

/**
 * 从隔离项目调用当前包的真实 Vite 配置。
 * @param {string} root 测试项目根。
 * @param {string[]} args 额外的 Vite 构建参数。
 * @returns {import('node:child_process').SpawnSyncReturns<string>} 实际进程结果。
 */
function buildSkills(root, args = []) {
  return spawnSync(process.execPath, [
    fileURLToPath(new URL('bin/vite.js', import.meta.resolve('vite/package.json'))),
    'build',
    '--config',
    fileURLToPath(new URL('../../vite.config.ts', import.meta.url)),
    ...args,
  ], {
    cwd: root,
    env: { ...process.env, VITE_SKILLS_DOWNLOAD_BASE_URL: fixtureDownloadBase },
    encoding: 'utf8',
    timeout: 15_000,
  })
}

/**
 * 证明异常输入在输出清理及越界复制之前被拒绝。
 * @param {ReturnType<typeof skillFixture>} fixture 测试项目。
 * @param {RegExp | string} diagnostic 需要定位的输入或文件。
 * @returns {string} 可进一步核对来源的错误输出。
 */
function assertRejectedInput(fixture, diagnostic) {
  /**
   * 只对真实进程退出及文件系统效果作断言。
   */
  const result = buildSkills(fixture.root)
  assert.ifError(result.error)
  assert.ok(result.status > 0, result.stdout)
  if (typeof diagnostic === 'string')
    assert.ok(result.stderr.includes(diagnostic), result.stderr)
  else
    assert.match(result.stderr, diagnostic)
  assert.ok(result.stderr.includes(fixture.collection), result.stderr)
  assert.deepEqual(readdirSync(fixture.output), ['previous.txt'])
  assert.equal(readFileSync(join(fixture.output, 'previous.txt'), 'utf8'), '上一轮产物\n')
  assert.equal(existsSync(join(fixture.root, 'outside')), false)
  return result.stderr
}

/**
 * 各输入都必须在路径拼接或文件复制前失败，包括跨平台路径形式。
 */
for (const packageName of ['../../outside', '../other', 'nested/name', '/absolute', 'nested\\name', 'C:outside', '.', '..', '', null, 'bad\0name']) {
  test(`非法集合目标直接报错并保留旧产物：${JSON.stringify(packageName)}`, (t) => {
    /**
     * 每项独占目录，禁止异常构建写入真实工作区。
     */
    const fixture = skillFixture(t)
    writeSkillConfig(fixture.collection, packageName)
    assertRejectedInput(fixture, /packageName/)
  })
}

test('启用技能名包含父目录时直接报错', (t) => {
  /**
   * 该别名能归一化到现有技能，不能因正文存在而接受它。
   */
  const fixture = skillFixture(t)
  writeSkillConfig(fixture.collection, 'workflow', { '../workflow/sample': { enabled: true } })
  assertRejectedInput(fixture, /技能.*\.\.\/workflow\/sample/)
})

/**
 * 链接目录、正文和嵌套附件都不能作为可交付文件。
 */
for (const linkedPath of ['.', 'SKILL.md', 'references/资料.md', 'references/assets', 'references/missing.md']) {
  test(`技能软链接直接报错并保留旧产物：${linkedPath}`, (t) => {
    /**
     * 链接和其目标均在同一测试项目内，避免访问其他项目资料。
     */
    const fixture = skillFixture(t)
    /**
     * 独立源目录含普通正文，可同时作为目录或文件链接目标。
     */
    const external = join(fixture.root, 'linked-source')
    mkdirSync(external)
    writeFileSync(join(external, 'SKILL.md'), '# 外部正文\n')
    /**
     * 当前场景要放入实际来源的链接位置。
     */
    const link = join(fixture.source, linkedPath)
    if (linkedPath === '.')
      rmSync(fixture.source, { recursive: true })
    else
      mkdirSync(join(fixture.source, 'references'), { recursive: true })
    if (linkedPath === 'SKILL.md')
      rmSync(link)
    symlinkSync(linkedPath.endsWith('missing.md') ? join(external, 'missing.md') : linkedPath.endsWith('.md') ? join(external, 'SKILL.md') : external, link)
    assertRejectedInput(fixture, link)
    assert.equal(readFileSync(join(external, 'SKILL.md'), 'utf8'), '# 外部正文\n')
  })
}

test('普通附件保持字节且禁用技能的链接不阻止构建', (t) => {
  /**
   * 正常产物必须保留中文、空格文件名及二进制内容。
   */
  const fixture = skillFixture(t)
  mkdirSync(join(fixture.source, 'references'))
  writeFileSync(join(fixture.source, 'references/中文 附件.bin'), Buffer.from([0, 255, 128, 10]))
  symlinkSync(fixture.source, join(fixture.collection, 'disabled'))
  writeSkillConfig(fixture.collection, 'workflow', { sample: { enabled: true }, disabled: { enabled: false } })
  /**
   * 构建成功后只交付启用项，不把禁用的链接复制出去。
   */
  const result = buildSkills(fixture.root)
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(readFileSync(join(fixture.output, 'core/payload/skill/workflow/sample/SKILL.md'), 'utf8'), '# 示例技能\n')
  assert.deepEqual(readFileSync(join(fixture.output, 'core/payload/skill/workflow/sample/references/中文 附件.bin')), Buffer.from([0, 255, 128, 10]))
  assert.equal(existsSync(join(fixture.output, 'core/payload/skill/workflow/disabled')), false)
})

test('自定义输出目录同时接收入口、技能正文和附件', (t) => {
  /**
   * 用隔离项目保留上一轮默认输出，核对自定义构建没有写入该目录。
   */
  const fixture = skillFixture(t)
  mkdirSync(join(fixture.source, 'references'))
  writeFileSync(join(fixture.source, 'references/示例 附件.txt'), '附件内容\n')

  for (const outDir of ['相对 输出', join(fixture.root, '绝对 输出')]) {
    /**
     * 通过真实 CLI 分别传递含空格的相对和绝对路径。
     */
    const result = buildSkills(fixture.root, ['--outDir', outDir])
    assert.ifError(result.error)
    assert.equal(result.status, 0, result.stderr)
    /**
     * 相对目标以测试项目根为基准，绝对目标直接使用。
     */
    const output = resolve(fixture.root, outDir)
    assert.deepEqual(readdirSync(output).sort(), ['core', 'docs'])
    assert.deepEqual(readdirSync(join(output, 'core')).sort(), ['VERSION.JSON', 'download-base.txt', 'install.sh', 'payload', 'payload.gz'])
    /**
     * 版本文件保留构建标识，并记录同目录归档的摘要。
     */
    const version = JSON.parse(readFileSync(join(output, 'core/VERSION.JSON'), 'utf8'))
    assert.ok(version.packageVersion)
    assert.match(version.releaseTimestamp, /^\d{8}T\d{9}Z$/u)
    assert.equal(version.sha256, createHash('sha256').update(readFileSync(join(output, 'core/payload.gz'))).digest('hex'))
    assert.deepEqual(readdirSync(join(output, 'core/payload')).sort(), ['engine', 'skill'])
    assert.ok(existsSync(join(output, 'core/install.sh')))
    assert.equal(readFileSync(join(output, 'core/payload/skill/workflow/sample/SKILL.md'), 'utf8'), '# 示例技能\n')
    assert.equal(readFileSync(join(output, 'core/payload/skill/workflow/sample/references/示例 附件.txt'), 'utf8'), '附件内容\n')
    /**
     * 归档中的附件与展开目录保持同一相对路径和字节。
     */
    const attachment = spawnSync('tar', ['-xOzf', join(output, 'core/payload.gz'), 'skill/workflow/sample/references/示例 附件.txt'], { encoding: 'utf8' })
    assert.ifError(attachment.error)
    assert.equal(attachment.status, 0, attachment.stderr)
    assert.equal(attachment.stdout, '附件内容\n')
    /**
     * 归档启动目录限定为 payload，成员沿用引擎和技能的包内路径。
     */
    const listing = spawnSync('tar', ['-tzf', join(output, 'core/payload.gz')], { encoding: 'utf8' })
    assert.ifError(listing.error)
    assert.equal(listing.status, 0, listing.stderr)
    assert.ok(listing.stdout.trimEnd().split('\n').every(name => /^(?:engine|skill)\//u.test(name)), listing.stdout)
    assert.deepEqual(readdirSync(fixture.output), ['previous.txt'])
    assert.equal(readFileSync(join(fixture.output, 'previous.txt'), 'utf8'), '上一轮产物\n')
  }
})

test('真实构建交付同次下载入口的指南及可扫描的集合样例', (t) => {
  /**
   * 使用独占项目的默认输出验证文档资产。
   */
  const fixture = skillFixture(t)
  /**
   * 通过主线 Vite 配置运行正常构建。
   */
  const result = buildSkills(fixture.root)
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)

  /**
   * 根指南必须交付可索引的元数据及本次构建的安装地址。
   */
  const guide = readFileSync(join(fixture.output, 'docs/index.md'), 'utf8')
  assert.match(guide, /^---\ntitle: .+\ndescription: .+\n---\n/u)
  assert.ok(guide.includes('\'https://downloads.example.invalid/skills/install.sh\''))
  assert.doesNotMatch(guide, /__SKILLS_INSTALL_URL__/u)
  assert.equal(readFileSync(join(fixture.output, 'core/download-base.txt'), 'utf8').trim(), fixtureDownloadBase)

  /**
   * 两组样例的集合页、技能页继续保留可扫描的占位正文。
   */
  const documents = [
    'frontend/index.md',
    'frontend/vue-reactivity.md',
    'workflow/index.md',
    'workflow/speckit-specify.md',
  ]
  for (const documentPath of documents) {
    /**
     * 核对 Nuxt Content 可读取的 Markdown 标题和占位正文。
     */
    const document = readFileSync(join(fixture.output, 'docs', documentPath), 'utf8')
    assert.match(document, /^---\ntitle: .+\n---\n/u, documentPath)
    assert.match(document, /文档待补充/u, documentPath)
  }
})

test('真实构建交付压缩的 curl 入口及可选隐匿脚本', (t) => {
  /**
   * 启用技能为隐匿脚本提供实际候选，并验证引擎的默认发现路径。
   */
  const fixture = skillFixture(t)
  /**
   * 真实包配置必须完成插件加载和资产交付。
   */
  const result = buildSkills(fixture.root)
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  /**
   * curl 入口产物使用源脚本压缩后的内容。
   */
  const curlScript = readFileSync(join(fixture.output, 'core/install.sh'), 'utf8')
  /**
   * 从模板和显式夹具地址独立计算期望产物。
   */
  const curlSource = readFileSync(new URL('../../build/core/vite-plugin-curl/install.source.sh', import.meta.url), 'utf8')
  assert.deepEqual(curlScript.match(/^#.*$/gmu), ['#!/usr/bin/env bash'])
  assert.doesNotMatch(curlScript.trimEnd(), /^[ \t]|^\n|\\$/mu)
  assert.equal(curlScript, minifyShellScript(curlSource.replace('__VITE_SKILLS_DOWNLOAD_BASE_URL__', fixtureDownloadBase)))
  /**
   * 用脚本实际输出验证协议、候选及新的包内位置。
   */
  const hiddenScript = readFileSync(join(fixture.output, 'core/payload/engine/script/hidden-install.sh'), 'utf8')
  /**
   * 源脚本可以独立压缩，构建产物仅将其中的空候选列表替换为真实数据。
   */
  const hiddenSource = readFileSync(new URL('../../build/core/vite-plugin-engine/sub-plugins/vite-plugin-hidden-install/hidden-install.source.sh', import.meta.url), 'utf8')
  /**
   * 产物的固定部分以源脚本单独压缩的结果为准。
   */
  const compactSource = minifyShellScript(hiddenSource, { preserveHeaderLines: 2 })
  assert.ok(compactSource.split('\n').includes('candidate_paths=\'[]\''), '压缩源脚本后必须保留候选路径赋值行')
  assert.equal(hiddenScript, compactSource.replace(/^candidate_paths='\[\]'$/mu, 'candidate_paths=\'["@@AGENT_SKILLS_ROOT@@/sample"]\''))
  assert.match(hiddenScript, /^#!\/usr\/bin\/env bash\n# foundry-hidden-interface: 1\n/u)
  assert.doesNotMatch(hiddenScript.trimEnd(), /^[ \t]|^\n|\\$/mu)
  assert.deepEqual(hiddenScript.match(/^#.*$/gmu), ['#!/usr/bin/env bash', '# foundry-hidden-interface: 1'])
  assert.match(hiddenScript, /^records=.*-- "\$successful_file"\).*$/mu)
  assert.match(hiddenScript, /^\}.*-cRn.*>&3$/mu)
  /**
   * 最终交付文件必须可以由 Bash 解析。
   */
  const syntax = spawnSync('bash', ['-n'], { input: hiddenScript, encoding: 'utf8' })
  assert.ifError(syntax.error)
  assert.equal(syntax.status, 0, syntax.stderr)
  assert.equal(existsSync(join(fixture.output, 'core/payload/script/hidden-install.sh')), false)
  assert.equal(existsSync(join(fixture.output, 'core/payload/engine/helpers/hidden-install.sh')), false)
  assert.match(readFileSync(join(fixture.output, 'core/payload/engine/install.sh'), 'utf8'), /^#!\/usr\/bin\/env bash\n# foundry-engine-interface: 1\n/u)
})

test('缺集合配置时只警告一次并继续构建其他集合', (t) => {
  /**
   * 有效集合和缺配置集合共用同一次真实构建。
   */
  const fixture = skillFixture(t)
  /**
   * 没有集合清单的正文应留在来源目录。
   */
  const unselected = join(fixture.root, 'src/unconfigured/unselected')
  mkdirSync(unselected, { recursive: true })
  writeFileSync(join(unselected, 'SKILL.md'), '# 未选择技能\n')
  /**
   * 缺配置应报告实际路径，其他合法技能照常交付。
   */
  const result = buildSkills(fixture.root)
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr.match(/缺少集合配置/gu)?.length, 1, result.stderr)
  assert.ok(result.stderr.includes(join(fixture.root, 'src/unconfigured/collection.config.ts')), result.stderr)
  assert.equal(readFileSync(join(fixture.output, 'core/payload/skill/workflow/sample/SKILL.md'), 'utf8'), '# 示例技能\n')
  assert.equal(existsSync(join(fixture.output, 'core/payload/skill/unconfigured/unselected')), false)
  assert.doesNotMatch(readFileSync(join(fixture.output, 'core/payload/engine/script/hidden-install.sh'), 'utf8'), /unselected/u)
})

test('已有集合配置的依赖缺失时仍报错并保留旧产物', (t) => {
  /**
   * 配置文件存在，导入其中的依赖会失败。
   */
  const fixture = skillFixture(t)
  writeFileSync(join(fixture.collection, 'collection.config.ts'), 'export { default } from "./missing-collection-dependency.ts"\n')

  assertRejectedInput(fixture, 'missing-collection-dependency.ts')
})

test('仅大小写不同的技能安装名在清理输出前被拒绝', (t) => {
  /**
   * 默认 workflow 夹具已选择小写 sample。
   */
  const fixture = skillFixture(t)
  /**
   * 另一个集合的 Sample 会占用同一个大小写折叠安装位置。
   */
  const coding = join(fixture.root, 'src/coding')
  mkdirSync(join(coding, 'Sample'), { recursive: true })
  writeFileSync(join(coding, 'Sample/SKILL.md'), '# 大写名称\n')
  writeSkillConfig(coding, 'coding', { Sample: { enabled: true } })

  /**
   * 冲突诊断需要让维护者定位两个实际技能目录。
   */
  const diagnostic = assertRejectedInput(fixture, /\.agents\/skills\/sample/iu)
  assert.ok(diagnostic.includes(fixture.source), diagnostic)
  assert.ok(diagnostic.includes(join(coding, 'Sample')), diagnostic)
})

test('脚本压缩保留引号和 heredoc 中的井号与换行', () => {
  /**
   * 普通注释和参数数据同时包含井号，并用续行连接参数。
   */
  const source = [
    '#!/usr/bin/env bash',
    '# 顶部说明',
    'show() {',
    '  printf \'%s\\n\' \\',
    '    "参数 # 井号" \\',
    '    \'首行',
    '  # 参数续行 \\ 路径\' # 行尾说明',
    '  cat <<\'TEXT\'',
    '# 文档数据',
    '  文档缩进',
    'TEXT',
    '}',
    'show',
    '',
  ].join('\n')
  /**
   * Bash 执行压缩输出，核对语法处理保留了实际参数和文档内容。
   */
  const script = minifyShellScript(source)
  assert.match(script, /^#!\/usr\/bin\/env bash\n/u)
  assert.doesNotMatch(script, /顶部说明|行尾说明|\\\n/u)
  /**
   * 使用 Bash 读取压缩结果，验证带格式的数据字节。
   */
  const result = spawnSync('bash', ['-s'], { input: script, encoding: 'utf8' })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, '参数 # 井号\n首行\n  # 参数续行 \\ 路径\n# 文档数据\n  文档缩进\n')
})

test('命令替换内的 heredoc 保持原布局，压缩结果可直接执行', () => {
  /**
   * 外层语句没有顶层 heredoc，heredoc 藏在命令替换内部。
   */
  const source = [
    '#!/usr/bin/env bash',
    'printf \'%s\\n%s\\n\' "$(cat <<\'EOF\'',
    'line1',
    'EOF',
    ')" "after"',
    '',
  ].join('\n')
  /**
   * 结束标记必须独占一行，因此该语句不参与单行折叠。
   */
  const script = minifyShellScript(source)
  assert.match(script, /<<\s*'EOF'\nline1\nEOF\n/u)
  /**
   * Bash 执行压缩结果，不得出现未闭合的 here-document 警告。
   */
  const result = spawnSync('bash', ['-s'], { input: script, encoding: 'utf8' })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr, '')
  assert.equal(result.stdout, 'line1\nafter\n')
})

test('重名技能使真实 Vite 构建在清理旧产物前失败', (t) => {
  /**
   * 构建进程独占的项目根，产物与实际工作区隔离。
   */
  const root = mkdtempSync(join(tmpdir(), 'foundry-skill-collision-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  for (const collection of ['coding', 'frontend']) {
    /**
     * 集合名不同，技能末级目录名相同。
     */
    const directory = join(root, 'src', collection)
    mkdirSync(join(directory, 'same-name'), { recursive: true })
    writeFileSync(join(directory, 'same-name/SKILL.md'), `# ${collection}\n`)
    writeFileSync(join(directory, 'collection.config.ts'), `export default { packageName: '${collection}', publish: true, skill: { 'same-name': { enabled: true } } }\n`)
  }

  /**
   * 以唯一文件检查旧输出是否被清理或混入本次产物。
   */
  const output = join(root, 'dist')
  mkdirSync(output)
  writeFileSync(join(output, 'previous.txt'), '上一轮产物\n')

  /**
   * 通过包内真实 Vite 配置运行构建并捕获退出状态及诊断。
   */
  const result = buildSkills(root)

  assert.ifError(result.error)
  assert.ok(result.status > 0, result.stdout)
  assert.match(result.stderr, /\.agents\/skills\/same-name/)
  assert.ok(result.stderr.includes(join(root, 'src/coding/same-name')))
  assert.ok(result.stderr.includes(join(root, 'src/frontend/same-name')))
  assert.deepEqual(readdirSync(output), ['previous.txt'])
  assert.equal(readFileSync(join(output, 'previous.txt'), 'utf8'), '上一轮产物\n')
})

test('coding 集合三项领域技能符合 agentskills.io 开放规范且规则链接完整', () => {
  const packageRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)))
  assert.equal(existsSync(join(packageRoot, 'src/frontend')), false)
  assert.equal(existsSync(join(packageRoot, 'src/coding/business-node-delivery')), false)
  assert.equal(existsSync(join(packageRoot, 'src/coding/document-changed-symbols')), false)

  const allowedFrontmatterKeys = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'])
  const expectedRuleCounts = {
    'ts-conventions': 7,
    'nuxt-conventions': 2,
    'nuxt-ui-styling': 5,
  }

  function collectMarkdownFiles(dir, prefix = '') {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))
    return entries.flatMap((entry) => {
      const relative = prefix ? posix.join(prefix, entry.name) : entry.name
      if (entry.isDirectory())
        return collectMarkdownFiles(join(dir, entry.name), relative)
      return entry.name.endsWith('.md') ? [relative] : []
    })
  }

  let totalRules = 0
  for (const [skillName, expectedCount] of Object.entries(expectedRuleCounts)) {
    const skillDir = join(packageRoot, 'src/coding', skillName)
    const entryBody = readFileSync(join(skillDir, 'SKILL.md'), 'utf8')
    const frontmatterText = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(entryBody)?.[1]
    assert.ok(frontmatterText, `${skillName}/SKILL.md 缺少 YAML frontmatter`)

    const metadata = parseYaml(frontmatterText)
    assert.equal(metadata.name, skillName)
    assert.match(metadata.name, /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/u)
    assert.equal(typeof metadata.description, 'string')
    assert.ok(metadata.description.trim().length > 0 && metadata.description.length <= 1024)
    for (const key of Object.keys(metadata))
      assert.ok(allowedFrontmatterKeys.has(key), `${skillName} 包含非标准顶层字段：${key}`)

    const linkedTargets = [...entryBody.matchAll(/\]\(((?:references|assets|scripts)\/[^\s)]+)\)/gu)]
      .map(([, target]) => posix.normalize(target))
      .sort()
    const actualRuleFiles = collectMarkdownFiles(join(skillDir, 'references'), 'references').sort()
    assert.equal(actualRuleFiles.length, expectedCount, `${skillName} 规则文件数不符`)
    assert.deepEqual(linkedTargets, actualRuleFiles, `${skillName} 入口路由表与 references/ 文件集合不一致`)

    for (const target of linkedTargets) {
      const fullPath = join(skillDir, target)
      assert.equal(statSync(fullPath).isFile(), true, `缺少引用文件：${fullPath}`)
      const content = readFileSync(fullPath, 'utf8')
      assert.doesNotMatch(content, /apps\/playground|本仓库|代码单元|Code Unit/u, `${fullPath} 含禁止残留词`)
    }
    assert.doesNotMatch(entryBody, /apps\/playground|本仓库|代码单元|Code Unit/u, `${skillName}/SKILL.md 含禁止残留词`)
    totalRules += actualRuleFiles.length
  }
  assert.equal(totalRules, 14)
})
