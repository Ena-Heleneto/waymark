import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'
import test from 'node:test'
import vitePluginMinifySh from '../../build/core/vite-plugin-minify-sh/index.ts'

const downloadBase = 'https://downloads.example.invalid/skills'

function resolveRealJq() {
  const result = spawnSync('which', ['jq'], { encoding: 'utf8' })
  assert.ifError(result.error)
  assert.equal(result.status, 0, '测试环境缺少系统 jq，无法构造隔离 node-jq 桩')
  return result.stdout.trim()
}

const realJqPath = resolveRealJq()

function buildMinifiedInstaller() {
  const source = readFileSync(new URL('../../build/core/vite-plugin-curl/install.source.sh', import.meta.url), 'utf8')
  const rendered = source.replace('release_url=\'__VITE_SKILLS_DOWNLOAD_BASE_URL__\'', () => `release_url='${downloadBase}'`)
  assert.notEqual(rendered, source, 'install.source.sh 缺少 __VITE_SKILLS_DOWNLOAD_BASE_URL__ 占位符')
  const plugin = vitePluginMinifySh()
  const bundle = { 'core/install.sh': { type: 'asset', fileName: 'core/install.sh', source: rendered } }
  plugin.generateBundle.handler({}, bundle)
  return bundle['core/install.sh'].source
}

function writeExecutable(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, content)
  chmodSync(filePath, 0o755)
}

function createPayloadArchive(stagingRoot, archivePath, skills) {
  const engineScript = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    'printf \'ARGS:%s\\n\' "$*" >> "$TEST_ENGINE_LOG"',
    `printf 'JQ:%s\\n' "${'$'}{FOUNDRY_ENGINE_JQ:-}" >> "$TEST_ENGINE_LOG"`,
    'while (($# > 0)); do',
    '  if [[ "$1" == \'--successful-skills-file\' && $# -ge 2 ]]; then',
    '    cp -- "$2" "$TEST_ENGINE_SKILLS_JSON"',
    '    shift 2',
    '  else',
    '    shift',
    '  fi',
    'done',
    '',
  ].join('\n')

  writeExecutable(join(stagingRoot, 'engine/install.sh'), engineScript)

  for (const [relativePath, content] of Object.entries(skills)) {
    const target = join(stagingRoot, 'skill', relativePath)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }

  const tar = spawnSync('tar', ['-czf', archivePath, '-C', stagingRoot, 'skill', 'engine'], { encoding: 'utf8' })
  assert.ifError(tar.error)
  assert.equal(tar.status, 0, tar.stderr)
  return createHash('sha256').update(readFileSync(archivePath)).digest('hex')
}

function createInstallerFixture(t, { corruptLatestSha = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'foundry-piped-installer-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  const homeDir = join(root, 'home')
  const projectDir = join(root, 'project')
  const binDir = join(root, 'bin')
  const serverDir = join(root, 'server')
  const logsDir = join(root, 'logs')
  for (const dir of [homeDir, projectDir, binDir, serverDir, logsDir])
    mkdirSync(dir, { recursive: true })

  const v2Archive = join(serverDir, 'payload-v2.tar.gz')
  const v2Sha = createPayloadArchive(join(root, 'stage-v2'), v2Archive, {
    'coding/ts-conventions/SKILL.md': '# ts-conventions v2\n',
    'coding/nuxt-conventions/SKILL.md': '# nuxt-conventions v2\n',
    'coding/nuxt-conventions/references/reactivity/declarative-reactivity.md': '# declarative v2\n',
    'coding/nuxt-ui-styling/SKILL.md': '# nuxt-ui-styling v2\n',
  })

  const v1Archive = join(serverDir, 'payload-v1.tar.gz')
  const v1Sha = createPayloadArchive(join(root, 'stage-v1'), v1Archive, {
    'coding/nuxt-conventions/SKILL.md': '# nuxt-conventions v1\n',
    'coding/nuxt-conventions/references/reactivity/declarative-reactivity.md': '# declarative v1\n',
  })

  const releaseEntries = [
    {
      version: '20261211-v2',
      url: `${downloadBase}/payload-v2.tar.gz`,
      sha256: corruptLatestSha ? '0'.repeat(64) : v2Sha,
    },
    {
      version: '20261210-v1',
      url: `${downloadBase}/payload-v1.tar.gz`,
      sha256: v1Sha,
    },
  ]
  writeFileSync(join(serverDir, 'release.json'), JSON.stringify(releaseEntries, null, 2))

  writeExecutable(join(binDir, 'uv'), '#!/usr/bin/env bash\nexit 0\n')

  writeExecutable(join(binDir, 'npm'), [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    'printf \'NPM:%s\\n\' "$*" >> "$TEST_NPM_LOG"',
    'cat >> "$TEST_NPM_STDIN_LOG"',
    'prefix=""',
    'while (($# > 0)); do',
    '  case "$1" in',
    '    --prefix)',
    '      prefix="$2"',
    '      shift 2',
    '      ;;',
    '    --prefix=*)',
    `      prefix="${'$'}{1#--prefix=}"`,
    '      shift',
    '      ;;',
    '    *)',
    '      shift',
    '      ;;',
    '  esac',
    'done',
    'mkdir -p -- "$prefix/node_modules/node-jq/bin"',
    'ln -sf -- "$TEST_REAL_JQ" "$prefix/node_modules/node-jq/bin/jq"',
    '',
  ].join('\n'))

  writeExecutable(join(binDir, 'curl'), [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    'printf \'CURL:%s\\n\' "$*" >> "$TEST_CURL_LOG"',
    'output=""',
    'url=""',
    'while (($# > 0)); do',
    '  case "$1" in',
    '    --output|-o)',
    '      output="$2"',
    '      shift 2',
    '      ;;',
    '    --proto|--proto-redir|--connect-timeout|--max-time)',
    '      shift 2',
    '      ;;',
    '    -*)',
    '      shift',
    '      ;;',
    '    *)',
    '      url="$1"',
    '      shift',
    '      ;;',
    '  esac',
    'done',
    `relative="${'$'}{url#"$TEST_DOWNLOAD_BASE/"}"`,
    'source_file="$TEST_SERVER_DIR/$relative"',
    'if [[ ! -f "$source_file" ]]; then',
    '  printf \'curl: (22) 404 %s\\n\' "$url" >&2',
    '  exit 22',
    'fi',
    'if [[ -n "$output" ]]; then',
    '  cp -- "$source_file" "$output"',
    'else',
    '  cat -- "$source_file"',
    'fi',
    '',
  ].join('\n'))

  const npmLog = join(logsDir, 'npm.log')
  const npmStdinLog = join(logsDir, 'npm-stdin.log')
  const curlLog = join(logsDir, 'curl.log')
  const engineLog = join(logsDir, 'engine.log')
  const engineSkillsJson = join(logsDir, 'successful-skills.json')

  function runPiped(script, args = []) {
    const bashArgs = args.length > 0 ? ['-s', '--', ...args] : []
    return spawnSync('bash', bashArgs, {
      cwd: projectDir,
      input: script,
      encoding: 'utf8',
      timeout: 15_000,
      env: {
        ...process.env,
        HOME: homeDir,
        PATH: `${binDir}:${process.env.PATH || ''}`,
        TEST_REAL_JQ: realJqPath,
        TEST_DOWNLOAD_BASE: downloadBase,
        TEST_SERVER_DIR: serverDir,
        TEST_NPM_LOG: npmLog,
        TEST_NPM_STDIN_LOG: npmStdinLog,
        TEST_CURL_LOG: curlLog,
        TEST_ENGINE_LOG: engineLog,
        TEST_ENGINE_SKILLS_JSON: engineSkillsJson,
      },
    })
  }

  return {
    root,
    homeDir,
    projectDir,
    npmLog,
    npmStdinLog,
    curlLog,
    engineLog,
    engineSkillsJson,
    runPiped,
  }
}

test('场景 1：默认通过标准输入管道安装最新版本并自动挂载，子命令不消费脚本标准输入', (t) => {
  const fixture = createInstallerFixture(t)
  const script = buildMinifiedInstaller()

  const syntax = spawnSync('bash', ['-n'], { input: script, encoding: 'utf8' })
  assert.ifError(syntax.error)
  assert.equal(syntax.status, 0, syntax.stderr)
  assert.match(script.trimEnd(), /main "\$@"$/u, '压缩后的安装脚本末尾必须保留 main "$@" 封装调用')

  const result = fixture.runPiped(script)
  assert.ifError(result.error)
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)

  assert.equal(readFileSync(join(fixture.projectDir, '.agents/skills/ts-conventions/SKILL.md'), 'utf8'), '# ts-conventions v2\n')
  assert.equal(readFileSync(join(fixture.projectDir, '.agents/skills/nuxt-conventions/SKILL.md'), 'utf8'), '# nuxt-conventions v2\n')
  assert.equal(readFileSync(join(fixture.projectDir, '.agents/skills/nuxt-conventions/references/reactivity/declarative-reactivity.md'), 'utf8'), '# declarative v2\n')
  assert.equal(readFileSync(join(fixture.projectDir, '.agents/skills/nuxt-ui-styling/SKILL.md'), 'utf8'), '# nuxt-ui-styling v2\n')

  assert.equal(readFileSync(fixture.npmStdinLog, 'utf8'), '', '管道执行期间子命令不得消费脚本标准输入')
  const engineOutput = readFileSync(fixture.engineLog, 'utf8')
  assert.match(engineOutput, /^ARGS:$/mu, '默认安装应自动调用 engine/install.sh 且不带 --no-mount/--hidden')
})

test('场景 2：通过 bash -s -- 乱序透传 --version/-v、--no-mount 与 --hidden 参数', (t) => {
  const script = buildMinifiedInstaller()

  const noMountFixture = createInstallerFixture(t)
  const noMountResult = noMountFixture.runPiped(script, ['--no-mount', '--version', '20261210-v1'])
  assert.ifError(noMountResult.error)
  assert.equal(noMountResult.status, 0, `${noMountResult.stdout}\n${noMountResult.stderr}`)
  assert.equal(readFileSync(join(noMountFixture.projectDir, '.agents/skills/nuxt-conventions/SKILL.md'), 'utf8'), '# nuxt-conventions v1\n')
  assert.equal(existsSync(join(noMountFixture.projectDir, '.agents/skills/ts-conventions')), false)
  assert.equal(existsSync(noMountFixture.engineLog), false, '传入 --no-mount 且未启用 --hidden 时不得调用 engine/install.sh')

  const shortFlagFixture = createInstallerFixture(t)
  const shortFlagResult = shortFlagFixture.runPiped(script, ['--hidden', '-v', '20261210-v1', '--no-mount'])
  assert.ifError(shortFlagResult.error)
  assert.equal(shortFlagResult.status, 0, `${shortFlagResult.stdout}\n${shortFlagResult.stderr}`)
  assert.equal(readFileSync(join(shortFlagFixture.projectDir, '.agents/skills/nuxt-conventions/SKILL.md'), 'utf8'), '# nuxt-conventions v1\n')

  const engineLog = readFileSync(shortFlagFixture.engineLog, 'utf8')
  assert.match(engineLog, /--no-mount/u)
  assert.match(engineLog, /--hidden/u)
  assert.ok(engineLog.includes(`--project ${shortFlagFixture.projectDir}`), engineLog)

  const successfulSkills = JSON.parse(readFileSync(shortFlagFixture.engineSkillsJson, 'utf8'))
  assert.deepEqual(successfulSkills.map(item => item.name), ['nuxt-conventions'])

  const inlineValueFixture = createInstallerFixture(t)
  const inlineValueResult = inlineValueFixture.runPiped(script, ['--version=20261210-v1', '--no-mount'])
  assert.ifError(inlineValueResult.error)
  assert.equal(inlineValueResult.status, 0, `${inlineValueResult.stdout}\n${inlineValueResult.stderr}`)
  assert.equal(readFileSync(join(inlineValueFixture.projectDir, '.agents/skills/nuxt-conventions/SKILL.md'), 'utf8'), '# nuxt-conventions v1\n')
  assert.equal(existsSync(join(inlineValueFixture.projectDir, '.agents/skills/ts-conventions')), false)
})

test('场景 3：任意位置传入 --help 或 -h 均优先打印用法并退出 0，不执行下载或安装', (t) => {
  const script = buildMinifiedInstaller()

  for (const args of [['--help'], ['-h'], ['--version', '20261210-v1', '--hidden', '--help', '--no-mount'], ['--version', '--help'], ['--no-mount', '-h']]) {
    const fixture = createInstallerFixture(t)
    const result = fixture.runPiped(script, args)
    assert.ifError(result.error)
    assert.equal(result.status, 0, `参数 ${JSON.stringify(args)} 应以退出码 0 结束：${result.stderr}`)
    assert.match(result.stdout, /--version|-v/u, `帮助输出应包含 --version/-v：${result.stdout}`)
    assert.match(result.stdout, /--no-mount/u, `帮助输出应包含 --no-mount：${result.stdout}`)
    assert.match(result.stdout, /--hidden/u, `帮助输出应包含 --hidden：${result.stdout}`)
    assert.match(result.stdout, /--help|-h/u, `帮助输出应包含 --help/-h：${result.stdout}`)
    assert.equal(existsSync(fixture.npmLog), false, '查看帮助时不得执行 npm')
    assert.equal(existsSync(fixture.curlLog), false, '查看帮助时不得执行 curl')
    assert.equal(existsSync(join(fixture.projectDir, '.agents')), false, '查看帮助时不得写入 .agents 目录')
  }
})

test('场景 4：未知选项、裸位置参数及缺值 --version/-v 均静默忽略并回退 latest，不阻断安装', (t) => {
  const script = buildMinifiedInstaller()

  const unknownFlagsFixture = createInstallerFixture(t)
  const unknownFlagsResult = unknownFlagsFixture.runPiped(script, ['--unknown-flag', 'bar', 'bare-word', '-x', '--foo=bar', '--no-mount'])
  assert.ifError(unknownFlagsResult.error)
  assert.equal(unknownFlagsResult.status, 0, `${unknownFlagsResult.stdout}\n${unknownFlagsResult.stderr}`)
  assert.equal(readFileSync(join(unknownFlagsFixture.projectDir, '.agents/skills/nuxt-conventions/SKILL.md'), 'utf8'), '# nuxt-conventions v2\n')
  assert.equal(existsSync(unknownFlagsFixture.engineLog), false)

  for (const args of [['--version', '--no-mount'], ['--no-mount', '-v'], ['--version=', '--no-mount'], ['--version', '', '--no-mount']]) {
    const missingValueFixture = createInstallerFixture(t)
    const missingValueResult = missingValueFixture.runPiped(script, args)
    assert.ifError(missingValueResult.error)
    assert.equal(missingValueResult.status, 0, `缺值参数 ${JSON.stringify(args)} 应回退 latest 成功安装：${missingValueResult.stderr}`)
    assert.equal(readFileSync(join(missingValueFixture.projectDir, '.agents/skills/nuxt-conventions/SKILL.md'), 'utf8'), '# nuxt-conventions v2\n')
    assert.equal(existsSync(missingValueFixture.engineLog), false)
  }

  const mixedValidFixture = createInstallerFixture(t)
  const mixedValidResult = mixedValidFixture.runPiped(script, ['', '--foo', 'ignored-bare', '-v', '20261210-v1', 'extra-bare', '--no-mount'])
  assert.ifError(mixedValidResult.error)
  assert.equal(mixedValidResult.status, 0, `${mixedValidResult.stdout}\n${mixedValidResult.stderr}`)
  assert.equal(readFileSync(join(mixedValidFixture.projectDir, '.agents/skills/nuxt-conventions/SKILL.md'), 'utf8'), '# nuxt-conventions v1\n')
  assert.equal(existsSync(join(mixedValidFixture.projectDir, '.agents/skills/ts-conventions')), false)
})

test('场景 5：校验通过后同名技能目录或符号链接直接覆盖升级并保留无关技能，校验失败不破坏已有目录', (t) => {
  const script = buildMinifiedInstaller()

  const upgradeFixture = createInstallerFixture(t)
  const skillsRoot = join(upgradeFixture.projectDir, '.agents/skills')
  mkdirSync(join(skillsRoot, 'nuxt-conventions'), { recursive: true })
  writeFileSync(join(skillsRoot, 'nuxt-conventions/SKILL.md'), '# old nuxt-conventions\n')
  writeFileSync(join(skillsRoot, 'nuxt-conventions/stale-file.md'), '# should be removed\n')

  const externalTarget = join(upgradeFixture.root, 'external-symlink-target')
  mkdirSync(externalTarget, { recursive: true })
  writeFileSync(join(externalTarget, 'keep.txt'), 'preserve external target\n')
  symlinkSync(externalTarget, join(skillsRoot, 'ts-conventions'))

  mkdirSync(join(skillsRoot, 'custom-local-skill'), { recursive: true })
  writeFileSync(join(skillsRoot, 'custom-local-skill/SKILL.md'), '# custom local skill\n')

  const upgradeResult = upgradeFixture.runPiped(script, ['--no-mount'])
  assert.ifError(upgradeResult.error)
  assert.equal(upgradeResult.status, 0, `${upgradeResult.stdout}\n${upgradeResult.stderr}`)

  assert.equal(readFileSync(join(skillsRoot, 'nuxt-conventions/SKILL.md'), 'utf8'), '# nuxt-conventions v2\n')
  assert.equal(existsSync(join(skillsRoot, 'nuxt-conventions/stale-file.md')), false, '同名目录覆盖前应先移除旧目录避免残留陈旧文件')
  assert.equal(lstatSync(join(skillsRoot, 'ts-conventions')).isSymbolicLink(), false, '同名符号链接应被替换为新版实体目录')
  assert.equal(readFileSync(join(skillsRoot, 'ts-conventions/SKILL.md'), 'utf8'), '# ts-conventions v2\n')
  assert.equal(readFileSync(join(externalTarget, 'keep.txt'), 'utf8'), 'preserve external target\n', '覆盖同名符号链接时不得删除外部目标内容')
  assert.equal(readFileSync(join(skillsRoot, 'custom-local-skill/SKILL.md'), 'utf8'), '# custom local skill\n', '无关本地技能必须完整保留')

  const corruptFixture = createInstallerFixture(t, { corruptLatestSha: true })
  const corruptSkillsRoot = join(corruptFixture.projectDir, '.agents/skills')
  mkdirSync(join(corruptSkillsRoot, 'nuxt-conventions'), { recursive: true })
  writeFileSync(join(corruptSkillsRoot, 'nuxt-conventions/SKILL.md'), '# keep existing on checksum failure\n')
  mkdirSync(join(corruptSkillsRoot, 'custom-local-skill'), { recursive: true })
  writeFileSync(join(corruptSkillsRoot, 'custom-local-skill/SKILL.md'), '# custom local skill\n')

  const corruptResult = corruptFixture.runPiped(script, ['--no-mount'])
  assert.ifError(corruptResult.error)
  assert.equal(corruptResult.status, 2, 'SHA-256 校验失败应返回退出码 2')
  assert.match(corruptResult.stderr, /SHA-256/u)
  assert.equal(readFileSync(join(corruptSkillsRoot, 'nuxt-conventions/SKILL.md'), 'utf8'), '# keep existing on checksum failure\n')
  assert.equal(readFileSync(join(corruptSkillsRoot, 'custom-local-skill/SKILL.md'), 'utf8'), '# custom local skill\n')
})

test('场景 6：截断脚本文本流触发防半截执行，目标项目与缓存目录零写入', (t) => {
  const script = buildMinifiedInstaller()

  for (const ratio of [0.5, 0.85]) {
    const fixture = createInstallerFixture(t)
    const sentinelDir = join(fixture.projectDir, '.agents/skills/custom-local-skill')
    mkdirSync(sentinelDir, { recursive: true })
    writeFileSync(join(sentinelDir, 'SKILL.md'), '# untouched sentinel\n')

    const cutIndex = Math.max(1, Math.floor(script.length * ratio))
    const truncated = script.slice(0, cutIndex)

    const result = fixture.runPiped(truncated, ['--no-mount'])
    assert.ifError(result.error)
    assert.notEqual(result.status, 0, `截断比例 ${ratio} 应以非零退出码终止`)
    assert.equal(existsSync(fixture.npmLog), false, `截断比例 ${ratio} 不得执行 npm`)
    assert.equal(existsSync(fixture.curlLog), false, `截断比例 ${ratio} 不得执行 curl`)
    assert.equal(existsSync(join(fixture.homeDir, '.cache/agent-foundry')), false, `截断比例 ${ratio} 不得创建临时缓存目录`)
    assert.equal(readFileSync(join(sentinelDir, 'SKILL.md'), 'utf8'), '# untouched sentinel\n')
    assert.equal(existsSync(join(fixture.projectDir, '.agents/skills/nuxt-conventions')), false)
  }
})
