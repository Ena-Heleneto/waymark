#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

/**
 * 单组 ACP 会话默认超时时间（毫秒）。
 */
const DEFAULT_TIMEOUT_MS = 180_000

/**
 * 默认 ACP 驱动可执行命令。
 */
const DEFAULT_DRIVER_CMD = 'agy'

/**
 * 允许的用例类型枚举集合。
 */
const VALID_TYPES = new Set(['trigger', 'rule'])

/**
 * 允许的实验分组模式枚举集合。
 */
const VALID_GROUPS = new Set(['both', 'baseline', 'treatment'])

/**
 * 当前运行入口所在的独立测试包根目录绝对路径。
 */
const PACKAGE_DIR = dirname(fileURLToPath(import.meta.url))

/**
 * 生成命令行使用帮助文本。
 *
 * @returns 完整的中文命令行用法说明。
 */
function formatHelpText() {
  return [
    '用法：node run.mjs [options]',
    '',
    '选项：',
    '  --collection <name>                 仅运行或列出指定集合的用例（含集合级与下属技能级）',
    '  --skill <name>                      仅运行或列出指定技能的用例（可与 --collection 组合）',
    '  --case <name>                       按用例目录名或完整 id 精准筛选',
    '  --type <trigger|rule>               仅运行或列出触发类或规则类用例',
    '  --group <both|baseline|treatment>   执行分组模式，默认 both',
    '  --out <dir>                         自定义运行档案与报告归档目录（默认 <dist/test>/runs/<run-id>）',
    '  --timeout <ms>                      单组 ACP 会话超时毫秒数（默认 180000，正整数）',
    '  --driver-cmd <bin>                  指定 ACP 驱动命令（默认 agy）',
    '  --driver-arg <arg>                  传给自定义驱动命令的参数（可重复指定）',
    '  --list                              仅列出筛选匹配的用例清单并退出（退出码 0）',
    '  --help, -h                          显示本帮助说明并退出（退出码 0）',
    '',
    '示例：',
    '  node run.mjs --list',
    '  node run.mjs --collection coding --type rule --list',
    '  node run.mjs --case rule-comments-and-wrapper --group treatment',
    '',
  ].join('\n')
}

/**
 * 校验非空字符串参数，若显式传入空串或纯空白则抛出错误。
 *
 * @param flagName - 命令行参数名。
 * @param value - 原始参数值。
 * @returns 未传入时返回 `undefined`，合法时返回去首尾空白后的字符串。
 * @throws 参数为空字符串或纯空白时抛错。
 */
function assertNonEmptyOption(flagName, value) {
  if (value === undefined)
    return undefined

  const trimmed = value.trim()
  if (!trimmed)
    throw new Error(`参数 ${flagName} 不能为空`)

  return trimmed
}

/**
 * 解析并严格校验命令行参数。
 *
 * @param argv - 命令行参数列表（不含 `node` 与脚本路径）。
 * @returns 标准化后的 CLI 选项对象。
 * @throws 存在未知参数、位置参数、缺值或非法枚举/数值时抛错。
 */
function parseCliOptions(argv) {
  const { values } = parseArgs({
    args: argv,
    strict: true,
    allowPositionals: false,
    options: {
      'collection': { type: 'string' },
      'skill': { type: 'string' },
      'case': { type: 'string' },
      'type': { type: 'string' },
      'group': { type: 'string' },
      'out': { type: 'string' },
      'timeout': { type: 'string' },
      'driver-cmd': { type: 'string' },
      'driver-arg': { type: 'string', multiple: true },
      'list': { type: 'boolean', default: false },
      'help': { type: 'boolean', short: 'h', default: false },
    },
  })

  if (values.help)
    return { help: true, list: false }

  const collection = assertNonEmptyOption('--collection', values.collection)
  const skill = assertNonEmptyOption('--skill', values.skill)
  const caseName = assertNonEmptyOption('--case', values.case)
  const outDir = assertNonEmptyOption('--out', values.out)
  const driverCmd = assertNonEmptyOption('--driver-cmd', values['driver-cmd']) ?? DEFAULT_DRIVER_CMD
  const driverArgs = values['driver-arg'] ?? []

  const type = values.type
  if (type !== undefined && !VALID_TYPES.has(type))
    throw new Error(`参数 --type 无效：${JSON.stringify(type)}；仅支持 trigger 或 rule`)

  const group = values.group ?? 'both'
  if (!VALID_GROUPS.has(group))
    throw new Error(`参数 --group 无效：${JSON.stringify(group)}；仅支持 both、baseline 或 treatment`)

  let timeoutMs = DEFAULT_TIMEOUT_MS
  if (values.timeout !== undefined) {
    if (!/^\d+$/u.test(values.timeout))
      throw new Error(`参数 --timeout 必须是正整数毫秒：${JSON.stringify(values.timeout)}`)

    const parsedTimeout = Number(values.timeout)
    if (!Number.isSafeInteger(parsedTimeout) || parsedTimeout <= 0)
      throw new Error(`参数 --timeout 必须是正整数毫秒：${JSON.stringify(values.timeout)}`)

    timeoutMs = parsedTimeout
  }

  return { help: false, list: Boolean(values.list), collection, skill, caseName, type, group, outDir, timeoutMs, driverCmd, driverArgs }
}

/**
 * 读取并校验同目录下的测试包构建清单 `manifest.json`。
 *
 * @param baseDir - 独立测试包根目录绝对路径。
 * @returns 已通过基础结构校验的清单对象。
 * @throws 清单文件缺失、JSON 非法或结构不符合 schemaVersion 1 契约时抛错。
 */
async function loadManifest(baseDir) {
  const manifestPath = join(baseDir, 'manifest.json')
  const rawText = await readFile(manifestPath, 'utf8')
  const manifest = JSON.parse(rawText)
  if (typeof manifest !== 'object' || manifest === null || manifest.schemaVersion !== 1 || !Array.isArray(manifest.cases))
    throw new Error(`测试清单格式无效：${manifestPath}`)

  return manifest
}

/**
 * 按 CLI 筛选条件过滤测试用例清单。
 *
 * @param cases - 清单中的全部测试用例描述符列表。
 * @param filters - 筛选参数对象。
 * @param filters.collection - 可选集合过滤名。
 * @param filters.skill - 可选技能过滤名。
 * @param filters.caseName - 可选用例目录名或完整 `id`。
 * @param filters.type - 可选用例类型（`trigger` 或 `rule`）。
 * @returns 满足全部筛选条件的测试用例列表。
 */
function filterCases(cases, { collection, skill, caseName, type }) {
  return cases.filter(item =>
    (collection === undefined || item.collection === collection)
    && (skill === undefined || item.skill === skill)
    && (caseName === undefined || item.name === caseName || item.id === caseName)
    && (type === undefined || item.type === type),
  )
}

/**
 * 格式化单条测试用例的清单展示行。
 *
 * @param item - 单个测试用例描述符。
 * @returns 含用例标识、类型、作用域、挂载技能与说明的展示行。
 */
function formatCaseLine(item) {
  const skillsLabel = item.mountedSkills.join(', ')
  const descriptionSuffix = item.description ? ` - ${item.description}` : ''
  return `${item.id}  [${item.type} | ${item.scope}]  skills: ${skillsLabel}${descriptionSuffix}`
}

/**
 * 预留给后续对照执行引擎接入的编排入口占位。
 *
 * @param matchedCases - 通过筛选的待执行测试用例列表。
 * @returns 返回非零退出码并在标准错误流输出明确提示。
 */
async function executeComparisonSuite(matchedCases) {
  if (!matchedCases.length) {
    process.stderr.write('错误：当前筛选条件未匹配任何测试用例。\n')
    return 1
  }

  process.stderr.write(`已匹配 ${matchedCases.length} 个测试用例；当前测试包仅包含清单与筛选入口，对照执行引擎尚未接入，可使用 --list 查看用例清单。\n`)
  return 1
}

/**
 * 独立测试包 CLI 主入口，协调参数解析、帮助与清单输出及对照执行编排。
 *
 * @param argv - 命令行参数列表。
 * @returns 进程退出码（`0` 表示成功，`1` 表示参数非法或执行失败）。
 */
async function main(argv) {
  let options
  try {
    options = parseCliOptions(argv)
  }
  catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    process.stderr.write(`参数错误：${message}\n请使用 --help 查看用法。\n`)
    return 1
  }

  if (options.help) {
    process.stdout.write(formatHelpText())
    return 0
  }

  const manifest = await loadManifest(PACKAGE_DIR)
  const matchedCases = filterCases(manifest.cases, options)

  if (options.list) {
    if (!matchedCases.length) {
      process.stdout.write('未匹配任何测试用例。\n')
      return 0
    }

    const lines = matchedCases.map(formatCaseLine)
    process.stdout.write(`${lines.join('\n')}\n`)
    return 0
  }

  return executeComparisonSuite(matchedCases)
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code
  },
  (error) => {
    const message = error instanceof Error ? error.message : String(error)
    process.stderr.write(`执行失败：${message}\n`)
    process.exitCode = 1
  },
)
