import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import resolveTestCases from '../../build/test/vite-plugin-test/resolve-test-cases.ts'
import useSourceScanner from '../../build/utils/use-source-scanner/index.ts'

const fixtureDownloadBase = 'https://downloads.example.invalid/skills'

const defaultVerifySource = [
  'import { defineHandleTest } from \'#utils/define-handle-test\'',
  '',
  'export default defineHandleTest(async () => ({',
  '  checks: [{ id: \'check-1\', name: \'规则 1\', passed: true }],',
  '}))',
  '',
].join('\n')

function createWorkspaceFixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'foundry-test-plugin-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const output = join(root, 'dist')
  mkdirSync(join(root, 'src'), { recursive: true })
  mkdirSync(join(root, 'docs'), { recursive: true })
  mkdirSync(output, { recursive: true })
  writeFileSync(join(root, 'docs/index.md'), '---\ntitle: 测试文档\n---\n\n`__SKILLS_INSTALL_URL__`\n')
  writeFileSync(join(output, 'previous.txt'), '上一轮产物\n')
  return { root, output }
}

function writeCollectionConfig(root, dirName, config) {
  const collectionDir = join(root, 'src', dirName)
  mkdirSync(collectionDir, { recursive: true })
  writeFileSync(join(collectionDir, 'collection.config.ts'), `export default ${JSON.stringify(config)}\n`)
  return collectionDir
}

function createSkill(collectionDir, skillName, { readme = false, referenceFile = null } = {}) {
  const skillDir = join(collectionDir, skillName)
  mkdirSync(skillDir, { recursive: true })
  writeFileSync(join(skillDir, 'SKILL.md'), `---\nname: ${skillName}\ndescription: ${skillName} skill\n---\n\n# ${skillName}\n`)
  if (readme)
    writeFileSync(join(skillDir, 'README.md'), `# ${skillName} 说明\n`)
  if (referenceFile) {
    mkdirSync(join(skillDir, 'references'), { recursive: true })
    writeFileSync(join(skillDir, 'references', referenceFile), `# ${referenceFile}\n`)
  }
  return skillDir
}

function createTestCase(parentDir, caseName, {
  caseJson = { type: 'rule', description: `用例 ${caseName}` },
  promptText = '请完成任务。\n',
  workspaceFiles = { 'index.ts': 'export const sample = 1\n' },
  verifySource = defaultVerifySource,
  omit = [],
} = {}) {
  const caseDir = join(parentDir, 'tests', caseName)
  mkdirSync(caseDir, { recursive: true })
  if (!omit.includes('case.json')) {
    const content = typeof caseJson === 'string' ? caseJson : `${JSON.stringify(caseJson, null, 2)}\n`
    writeFileSync(join(caseDir, 'case.json'), content)
  }
  if (!omit.includes('prompt.txt'))
    writeFileSync(join(caseDir, 'prompt.txt'), promptText)
  if (!omit.includes('workspace')) {
    const workspaceDir = join(caseDir, 'workspace')
    mkdirSync(workspaceDir, { recursive: true })
    for (const [relativePath, content] of Object.entries(workspaceFiles)) {
      const target = join(workspaceDir, relativePath)
      mkdirSync(join(target, '..'), { recursive: true })
      writeFileSync(target, content)
    }
  }
  if (!omit.includes('verify.ts'))
    writeFileSync(join(caseDir, 'verify.ts'), verifySource)
  return caseDir
}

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

function runTestCli(distTestDir, args = []) {
  return spawnSync(process.execPath, [join(distTestDir, 'run.mjs'), ...args], {
    cwd: distTestDir,
    encoding: 'utf8',
    timeout: 10_000,
  })
}

test('resolveTestCases 直接消费前置快照校验两级用例、支持空 workspace 并产出零依赖 verify.mjs', async (t) => {
  const { root } = createWorkspaceFixture(t)
  const codingDir = writeCollectionConfig(root, 'coding', {
    packageName: 'coding',
    mcp: false,
    enabled: true,
    skill: {
      alpha: { enabled: true },
      beta: { enabled: true },
    },
  })
  const alphaDir = createSkill(codingDir, 'alpha')
  createSkill(codingDir, 'beta')

  createTestCase(codingDir, 'combo-coding', {
    caseJson: { type: 'trigger', description: '集合级组合测试' },
    promptText: '实现组合业务需求。\n',
    workspaceFiles: {},
    verifySource: [
      'import { basename } from \'node:path\'',
      'import { defineHandleTest as defineCheck } from \'#utils/define-handle-test\'',
      '',
      'export default defineCheck(async ({ workspaceDir }) => ({',
      '  checks: [{ id: \'dir-name\', name: basename(workspaceDir), passed: true }],',
      '}))',
      '',
    ].join('\n'),
  })
  createTestCase(alphaDir, 'rule-alpha', {
    caseJson: { type: 'rule', description: '规则类测试', timeoutMs: 120000 },
    promptText: '先阅读 alpha 规范后实现。\n',
  })
  createTestCase(alphaDir, 'trigger-alpha', {
    caseJson: { type: 'trigger' },
    promptText: '实现独立业务需求。\n',
  })

  const snapshot = await useSourceScanner('production', root)
  const resolved = await resolveTestCases(snapshot.tests)
  assert.deepEqual(resolved.map(item => item.descriptor.id), [
    'coding/alpha/rule-alpha',
    'coding/alpha/trigger-alpha',
    'coding/combo-coding',
  ])
  assert.deepEqual(resolved[0].descriptor, {
    id: 'coding/alpha/rule-alpha',
    scope: 'skill',
    collection: 'coding',
    skill: 'alpha',
    name: 'rule-alpha',
    type: 'rule',
    description: '规则类测试',
    timeoutMs: 120000,
    mountedSkills: ['coding/alpha'],
    caseDir: 'cases/skills/coding/alpha/rule-alpha',
  })
  assert.deepEqual(resolved[1].descriptor, {
    id: 'coding/alpha/trigger-alpha',
    scope: 'skill',
    collection: 'coding',
    skill: 'alpha',
    name: 'trigger-alpha',
    type: 'trigger',
    mountedSkills: ['coding/alpha'],
    caseDir: 'cases/skills/coding/alpha/trigger-alpha',
  })
  assert.deepEqual(resolved[2].descriptor, {
    id: 'coding/combo-coding',
    scope: 'collection',
    collection: 'coding',
    skill: null,
    name: 'combo-coding',
    type: 'trigger',
    description: '集合级组合测试',
    mountedSkills: ['coding/alpha', 'coding/beta'],
    caseDir: 'cases/collections/coding/combo-coding',
  })

  assert.doesNotMatch(resolved[2].verifyCode, /#utils\/define-handle-test/u)
  const comboVerifyModule = await import(`data:text/javascript;base64,${Buffer.from(resolved[2].verifyCode, 'utf8').toString('base64')}`)
  assert.equal(Reflect.get(comboVerifyModule.default, Symbol.for('foundry.skills.handleTest')), true)
  const checkResult = await comboVerifyModule.default({
    workspaceDir: '/tmp/sample-workspace',
    group: 'treatment',
    caseMeta: resolved[2].descriptor,
  })
  assert.deepEqual(checkResult, { checks: [{ id: 'dir-name', name: 'sample-workspace', passed: true }] })
})

test('resolveTestCases 拒绝非法 collection 标识与重复用例 id', async (t) => {
  const { root } = createWorkspaceFixture(t)
  const badDir = writeCollectionConfig(root, 'bad-collection', {
    packageName: 'Bad_Collection',
    mcp: false,
    enabled: true,
    skill: { alpha: { enabled: true } },
  })
  const alphaDir = createSkill(badDir, 'alpha')
  createTestCase(alphaDir, 'case-a')

  const badSnapshot = await useSourceScanner('production', root)
  await assert.rejects(resolveTestCases(badSnapshot.tests), /集合标识格式无效/u)

  const duplicateRoot = createWorkspaceFixture(t).root
  const codingDir = writeCollectionConfig(duplicateRoot, 'coding', {
    packageName: 'coding',
    mcp: false,
    enabled: true,
    skill: { alpha: { enabled: true } },
  })
  const dupAlphaDir = createSkill(codingDir, 'alpha')
  createTestCase(dupAlphaDir, 'same-case')
  const validSnapshot = await useSourceScanner('production', duplicateRoot)
  const duplicatedRaw = [
    validSnapshot.tests[0],
    { ...validSnapshot.tests[0], sourceDir: `${validSnapshot.tests[0].sourceDir}-dup` },
  ]
  await assert.rejects(resolveTestCases(duplicatedRaw), /测试用例标识重复/u)
})

const invalidCaseScenarios = [
  { label: '缺少 case.json', options: { omit: ['case.json'] }, pattern: /case\.json/u },
  { label: '缺少 prompt.txt', options: { omit: ['prompt.txt'] }, pattern: /prompt\.txt/u },
  { label: '缺少 workspace/', options: { omit: ['workspace'] }, pattern: /workspace/u },
  { label: '缺少 verify.ts', options: { omit: ['verify.ts'] }, pattern: /verify\.ts/u },
  { label: 'case.json 为非法 JSON', options: { caseJson: '{ invalid json' }, pattern: /case\.json/u },
  { label: 'case.json 含非法 type', options: { caseJson: { type: 'benchmark' } }, pattern: /type/u },
  { label: 'case.json 含非字符串 description', options: { caseJson: { type: 'rule', description: 123 } }, pattern: /description/u },
  { label: 'case.json 含非正整数 timeoutMs (0)', options: { caseJson: { type: 'rule', timeoutMs: 0 } }, pattern: /timeoutMs/u },
  { label: 'case.json 含非正整数 timeoutMs (小数)', options: { caseJson: { type: 'rule', timeoutMs: 12.5 } }, pattern: /timeoutMs/u },
  { label: 'prompt.txt 为空文本', options: { promptText: '   \n\t ' }, pattern: /prompt\.txt/u },
  {
    label: 'verify.ts 未使用 defineHandleTest 包装',
    options: { verifySource: 'export default async function verify() { return { checks: [{ id: "check-1", name: "规则 1", passed: true }] } }\n' },
    pattern: /defineHandleTest/u,
  },
  {
    label: 'verify.ts 导入非白名单外部依赖',
    options: { verifySource: 'import { parse } from \'yaml\'\nimport { defineHandleTest } from \'#utils/define-handle-test\'\nexport default defineHandleTest(async () => ({ checks: [{ id: String(Boolean(parse)), name: \'x\', passed: true }] }))\n' },
    pattern: /node:\*|#utils\/define-handle-test/u,
  },
]

for (const scenario of invalidCaseScenarios) {
  test(`resolveTestCases 直接拒绝无效用例：${scenario.label}`, async (t) => {
    const { root } = createWorkspaceFixture(t)
    const codingDir = writeCollectionConfig(root, 'coding', {
      packageName: 'coding',
      mcp: false,
      enabled: true,
      skill: { alpha: { enabled: true } },
    })
    const alphaDir = createSkill(codingDir, 'alpha')
    createTestCase(alphaDir, 'broken-case', scenario.options)

    const snapshot = await useSourceScanner('production', root)
    await assert.rejects(resolveTestCases(snapshot.tests), scenario.pattern)
  })
}

test('已启用两级 tests/ 扫描产出完整 dist/test/，排除未启用项与技能 tests/ 并保留技能 README.md', async (t) => {
  const { root, output } = createWorkspaceFixture(t)

  const codingDir = writeCollectionConfig(root, 'coding', {
    packageName: 'coding',
    mcp: false,
    enabled: true,
    skill: {
      alpha: { enabled: true },
      beta: { enabled: true },
      gamma: { enabled: false },
    },
  })
  const alphaDir = createSkill(codingDir, 'alpha', { readme: true, referenceFile: 'rule.md' })
  createSkill(codingDir, 'beta')
  const gammaDir = createSkill(codingDir, 'gamma')

  createTestCase(codingDir, 'combo-coding', {
    caseJson: { type: 'trigger', description: '集合级组合测试' },
    promptText: '实现组合业务需求。\n',
  })
  createTestCase(alphaDir, 'trigger-alpha', {
    caseJson: { type: 'trigger' },
    promptText: '实现独立业务需求。\n',
  })
  createTestCase(alphaDir, 'rule-alpha', {
    caseJson: { type: 'rule', description: '规则类测试', timeoutMs: 120000 },
    promptText: '先阅读 alpha 规范后实现。\n',
  })
  createTestCase(gammaDir, 'disabled-skill-case')

  const workflowDir = writeCollectionConfig(root, 'workflow', {
    packageName: 'workflow',
    mcp: false,
    enabled: true,
    skill: {
      'empty-tests': { enabled: true },
    },
  })
  const emptyTestsSkillDir = createSkill(workflowDir, 'empty-tests')
  mkdirSync(join(workflowDir, 'tests'), { recursive: true })
  mkdirSync(join(emptyTestsSkillDir, 'tests'), { recursive: true })

  const zeroSkillsDir = writeCollectionConfig(root, 'zero-skills', {
    packageName: 'zero-skills',
    mcp: false,
    enabled: true,
    skill: {
      dormant: { enabled: false },
    },
  })
  createSkill(zeroSkillsDir, 'dormant')
  createTestCase(zeroSkillsDir, 'should-skip-collection-case')

  const archivedDir = writeCollectionConfig(root, 'archived', {
    packageName: 'archived',
    mcp: false,
    enabled: false,
    skill: {
      legacy: { enabled: true },
    },
  })
  const legacyDir = createSkill(archivedDir, 'legacy')
  createTestCase(archivedDir, 'disabled-collection-case')
  createTestCase(legacyDir, 'disabled-collection-skill-case')

  const result = buildSkills(root)
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr.trim(), '', `缺失或空 tests/ 不应输出告警：\n${result.stderr}`)

  const distTest = join(output, 'test')
  assert.equal(existsSync(join(distTest, 'run.mjs')), true)
  assert.equal(statSync(join(distTest, 'runtime')).isDirectory(), true)

  const manifest = JSON.parse(readFileSync(join(distTest, 'manifest.json'), 'utf8'))
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.mode, 'production')
  assert.equal(typeof manifest.generatedAt, 'string')
  assert.equal(Number.isNaN(Date.parse(manifest.generatedAt)), false)

  assert.deepEqual(Object.keys(manifest.skills).sort(), [
    'coding/alpha',
    'coding/beta',
    'workflow/empty-tests',
  ])
  assert.deepEqual(manifest.skills['coding/alpha'], {
    collection: 'coding',
    name: 'alpha',
    dir: 'skills/coding/alpha',
  })

  const copiedAlpha = join(distTest, 'skills/coding/alpha')
  assert.equal(existsSync(join(copiedAlpha, 'SKILL.md')), true)
  assert.equal(existsSync(join(copiedAlpha, 'references/rule.md')), true)
  assert.equal(existsSync(join(copiedAlpha, 'README.md')), true)
  assert.equal(existsSync(join(copiedAlpha, 'tests')), false)
  assert.equal(existsSync(join(distTest, 'skills/coding/gamma')), false)
  assert.equal(existsSync(join(distTest, 'skills/archived')), false)

  assert.deepEqual(manifest.cases.map(item => item.id), [
    'coding/alpha/rule-alpha',
    'coding/alpha/trigger-alpha',
    'coding/combo-coding',
  ])

  assert.deepEqual(manifest.cases[0], {
    id: 'coding/alpha/rule-alpha',
    scope: 'skill',
    collection: 'coding',
    skill: 'alpha',
    name: 'rule-alpha',
    type: 'rule',
    description: '规则类测试',
    timeoutMs: 120000,
    mountedSkills: ['coding/alpha'],
    caseDir: 'cases/skills/coding/alpha/rule-alpha',
  })

  assert.deepEqual(manifest.cases[1], {
    id: 'coding/alpha/trigger-alpha',
    scope: 'skill',
    collection: 'coding',
    skill: 'alpha',
    name: 'trigger-alpha',
    type: 'trigger',
    mountedSkills: ['coding/alpha'],
    caseDir: 'cases/skills/coding/alpha/trigger-alpha',
  })

  assert.deepEqual(manifest.cases[2], {
    id: 'coding/combo-coding',
    scope: 'collection',
    collection: 'coding',
    skill: null,
    name: 'combo-coding',
    type: 'trigger',
    description: '集合级组合测试',
    mountedSkills: ['coding/alpha', 'coding/beta'],
    caseDir: 'cases/collections/coding/combo-coding',
  })

  const builtVerifyPath = join(distTest, 'cases/collections/coding/combo-coding/verify.mjs')
  assert.equal(existsSync(builtVerifyPath), true)
  assert.equal(existsSync(join(distTest, 'cases/collections/coding/combo-coding/verify.ts')), false)
  const builtVerify = await import(pathToFileURL(builtVerifyPath).href)
  assert.equal(typeof builtVerify.default, 'function')
  assert.deepEqual(await builtVerify.default({ workspaceDir: distTest, group: 'baseline', caseMeta: manifest.cases[2] }), {
    checks: [{ id: 'check-1', name: '规则 1', passed: true }],
  })

  assert.equal(existsSync(join(distTest, 'cases/skills/coding/alpha/rule-alpha/workspace/index.ts')), true)
  assert.equal(existsSync(join(distTest, 'cases/collections/zero-skills')), false)
  assert.equal(existsSync(join(distTest, 'cases/collections/archived')), false)
  assert.equal(existsSync(join(distTest, 'cases/skills/coding/gamma')), false)

  const helpRes = runTestCli(distTest, ['--help'])
  assert.ifError(helpRes.error)
  assert.equal(helpRes.status, 0, helpRes.stderr)
  assert.match(helpRes.stdout, /--collection/u)
  assert.match(helpRes.stdout, /--list/u)

  const listRes = runTestCli(distTest, ['--list'])
  assert.ifError(listRes.error)
  assert.equal(listRes.status, 0, listRes.stderr)
  assert.match(listRes.stdout, /coding\/alpha\/rule-alpha/u)
  assert.match(listRes.stdout, /coding\/alpha\/trigger-alpha/u)
  assert.match(listRes.stdout, /coding\/combo-coding/u)

  const filteredListRes = runTestCli(distTest, ['--collection', 'coding', '--type', 'rule', '--list'])
  assert.ifError(filteredListRes.error)
  assert.equal(filteredListRes.status, 0, filteredListRes.stderr)
  assert.match(filteredListRes.stdout, /coding\/alpha\/rule-alpha/u)
  assert.doesNotMatch(filteredListRes.stdout, /coding\/combo-coding/u)

  const emptyListRes = runTestCli(distTest, ['--collection', 'nonexistent', '--list'])
  assert.ifError(emptyListRes.error)
  assert.equal(emptyListRes.status, 0, emptyListRes.stderr)

  const badArgRes = runTestCli(distTest, ['--type', 'invalid', '--list'])
  assert.ifError(badArgRes.error)
  assert.equal(badArgRes.status, 1)
})

for (const scenario of invalidCaseScenarios) {
  test(`无效测试用例在 buildStart 直接报错并保留旧产物：${scenario.label}`, (t) => {
    const { root, output } = createWorkspaceFixture(t)
    const codingDir = writeCollectionConfig(root, 'coding', {
      packageName: 'coding',
      mcp: false,
      enabled: true,
      skill: { alpha: { enabled: true } },
    })
    const alphaDir = createSkill(codingDir, 'alpha')
    createTestCase(alphaDir, 'broken-case', scenario.options)

    const result = buildSkills(root)
    assert.ifError(result.error)
    assert.ok(result.status > 0, result.stdout)
    assert.match(result.stderr, scenario.pattern)
    assert.deepEqual(readdirSync(output), ['previous.txt'])
    assert.equal(readFileSync(join(output, 'previous.txt'), 'utf8'), '上一轮产物\n')
  })
}

test('用例目录包含软链接时在 buildStart 直接报错并保留旧产物', (t) => {
  const { root, output } = createWorkspaceFixture(t)
  const codingDir = writeCollectionConfig(root, 'coding', {
    packageName: 'coding',
    mcp: false,
    enabled: true,
    skill: { alpha: { enabled: true } },
  })
  createSkill(codingDir, 'alpha')
  const caseDir = createTestCase(codingDir, 'symlink-case')
  const externalFile = join(root, 'external.txt')
  writeFileSync(externalFile, 'external\n')
  symlinkSync(externalFile, join(caseDir, 'workspace/link.txt'))

  const result = buildSkills(root)
  assert.ifError(result.error)
  assert.ok(result.status > 0, result.stdout)
  assert.match(result.stderr, /软链接/u)
  assert.deepEqual(readdirSync(output), ['previous.txt'])
  assert.equal(readFileSync(join(output, 'previous.txt'), 'utf8'), '上一轮产物\n')
})
