import type useSourceScanner from '#build/utils/use-source-scanner/index'
import { Buffer } from 'node:buffer'
import { lstatSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseAst, transformWithOxc } from 'vite'

/**
 * 校验并解析前置扫描快照中的两级测试用例契约，拒绝非法集合标识、重复用例标识、缺件、非法元数据或未通过 `defineHandleTest` 包装的校验脚本，并返回按 `id` 字典序排列的完整描述符与零外部依赖 `verify.mjs` 源码。
 *
 * @param rawCases - 统一源码扫描器产出的两级测试用例路径清单。
 * @returns 按 `id` 字典序稳定排列的已校验测试用例解析结果列表。
 * @throws 任一用例违反集合标识、重复 `id`、四项必备条目、`case.json`、`prompt.txt` 或 `verify.ts` 契约时直接抛错。
 */
export default async function resolveTestCases(
  rawCases: Awaited<ReturnType<typeof useSourceScanner>>['tests'],
) {
  /**
   * 引擎前置扫描快照中的单个原始测试用例条目类型。
   */
  type RawTestCase = Awaited<ReturnType<typeof useSourceScanner>>['tests'][number]

  /**
   * 写入 `dist/test/manifest.json` 的标准化测试用例描述符类型。
   *
   * @property id - 全局唯一用例标识。
   * @property scope - 用例作用域（`collection` 或 `skill`）。
   * @property collection - 所属集合名称。
   * @property skill - 所属技能目录名，集合级用例为 `null`。
   * @property name - 用例目录名。
   * @property type - 用例类型（`trigger` 或 `rule`）。
   * @property description - 可选用例说明。
   * @property timeoutMs - 可选单组会话超时毫秒数。
   * @property mountedSkills - 实验组待挂载技能键列表。
   * @property caseDir - 相对 `dist/test/` 的用例产物目录。
   */
  interface TestCaseDescriptor {
    readonly id: string
    readonly scope: 'collection' | 'skill'
    readonly collection: string
    readonly skill: string | null
    readonly name: string
    readonly type: 'trigger' | 'rule'
    readonly description?: string
    readonly timeoutMs?: number
    readonly mountedSkills: readonly string[]
    readonly caseDir: string
  }

  /**
   * 集合标识符格式校验正则（小写字母、数字及内部连字符）。
   */
  const _identifier = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/u

  /**
   * 源码 `verify.ts` 允许引用的测试包装器路径别名。
   */
  const _handleTestImport = '#utils/define-handle-test'

  /**
   * `defineHandleTest` 附加在默认导出函数上的运行时品牌符号。
   */
  const _handleTestBrand = Symbol.for('foundry.skills.handleTest')

  /**
   * 注入至产物 `verify.mjs` 顶部的零依赖内联 `defineHandleTest` 实现源码。
   */
  const _inlineHandleTestHelper = [
    'function __defineHandleTest(handler) {',
    '  if (typeof handler !== \'function\')',
    '    throw new TypeError(\'defineHandleTest 必须传入测试校验回调函数\')',
    '  const wrapped = context => handler(context)',
    '  Object.defineProperty(wrapped, Symbol.for(\'foundry.skills.handleTest\'), { value: true })',
    '  return wrapped',
    '}',
  ].join('\n')

  /**
   * 读取并校验 `case.json` 元数据，确保为合法 JSON 对象且 `type`、`description`、`timeoutMs` 符合契约。
   *
   * @param caseJsonPath - `case.json` 源绝对路径。
   * @returns 校验通过的标准化元数据对象。
   */
  async function _parseCaseJson(caseJsonPath: string) {
    const rawText = await readFile(caseJsonPath, 'utf8')
    let parsed: unknown
    try {
      parsed = JSON.parse(rawText)
    }
    catch (cause) {
      throw new Error(`测试用例 case.json 不是合法 JSON：${caseJsonPath}`, { cause })
    }

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
      throw new Error(`测试用例 case.json 顶层必须是 JSON 对象：${caseJsonPath}`)

    const rawType: unknown = Reflect.get(parsed, 'type')
    if (rawType !== 'trigger' && rawType !== 'rule')
      throw new Error(`测试用例 case.json 缺少合法 type（须为 "trigger" 或 "rule"）：${caseJsonPath}`)

    const rawDescription: unknown = Reflect.get(parsed, 'description')
    if (rawDescription !== undefined && typeof rawDescription !== 'string')
      throw new Error(`测试用例 case.json 的 description 必须为字符串：${caseJsonPath}`)

    const rawTimeoutMs: unknown = Reflect.get(parsed, 'timeoutMs')
    if (rawTimeoutMs !== undefined && (typeof rawTimeoutMs !== 'number' || !Number.isInteger(rawTimeoutMs) || rawTimeoutMs <= 0))
      throw new Error(`测试用例 case.json 的 timeoutMs 必须为正整数：${caseJsonPath}`)

    return { type: rawType, description: rawDescription, timeoutMs: rawTimeoutMs } as const
  }

  /**
   * 将 `verify.ts` 转换为零外部依赖的纯 ESM `verify.mjs` 源码，校验仅使用白名单依赖并验证默认导出携带 `defineHandleTest` 品牌标识。
   *
   * @param verifyPath - `verify.ts` 源绝对路径。
   * @returns 可直接落盘为 `dist/test/.../verify.mjs` 的零依赖纯 ESM 源码。
   */
  async function _compileAndVerifyScript(verifyPath: string) {
    const tsSource = await readFile(verifyPath, 'utf8')
    const { code } = await transformWithOxc(tsSource, verifyPath, { lang: 'ts' })
    const ast = parseAst(code)

    const importDeclarations = ast.body.filter(node => node.type === 'ImportDeclaration')
    const invalidImport = importDeclarations.find(({ source: { value } }) =>
      typeof value !== 'string' || (value !== _handleTestImport && !value.startsWith('node:')),
    )
    if (invalidImport)
      throw new Error(`测试用例 verify.ts 仅允许导入 node:* 内置模块与 ${_handleTestImport}：${verifyPath}（发现 ${String(invalidImport.source.value)}）`)

    const exportAllSpecifiers = ast.body
      .filter(node => node.type === 'ExportAllDeclaration')
      .map(({ source: { value } }) => value)
    const exportNamedSpecifiers = ast.body
      .filter(node => node.type === 'ExportNamedDeclaration')
      .map(({ source }) => source?.value)
      .filter(value => value !== undefined)
    const invalidExport = exportAllSpecifiers
      .concat(exportNamedSpecifiers)
      .find(value => typeof value !== 'string' || !value.startsWith('node:'))
    if (invalidExport !== undefined)
      throw new Error(`测试用例 verify.ts 仅允许导出或重导出 node:* 内置模块：${verifyPath}（发现 ${String(invalidExport)}）`)

    const handleTestImports = importDeclarations.filter(({ source: { value } }) => value === _handleTestImport)
    const handleTestSpecifiers = handleTestImports.flatMap(({ specifiers }) => specifiers)
    const invalidSpecifier = handleTestSpecifiers.find(specifier =>
      specifier.type !== 'ImportSpecifier'
      || specifier.imported.type !== 'Identifier'
      || specifier.imported.name !== 'defineHandleTest',
    )
    if (invalidSpecifier)
      throw new Error(`测试用例 verify.ts 仅允许从 ${_handleTestImport} 具名导入 defineHandleTest：${verifyPath}`)

    const strippedBody = handleTestImports
      .toSorted((a, b) => b.start - a.start)
      .reduce((text, { start, end }) => `${text.slice(0, start)}${text.slice(end)}`, code)
    const handleTestBindings = handleTestSpecifiers.map(specifier => `const ${specifier.local.name} = __defineHandleTest;`)
    const compiledLines = handleTestBindings.length > 0
      ? [_inlineHandleTestHelper].concat(handleTestBindings, [strippedBody])
      : [strippedBody]
    const compiledCode = compiledLines.join('\n')

    const encodedScript = Buffer.from(compiledCode, 'utf8').toString('base64')
    const dataUrl = `data:text/javascript;base64,${encodedScript}`
    let importedModule: unknown
    try {
      importedModule = await import(dataUrl)
    }
    catch (cause) {
      throw new Error(`测试用例 verify.ts 加载校验失败：${verifyPath}`, { cause })
    }

    const defaultExport: unknown = typeof importedModule === 'object' && importedModule !== null
      ? Reflect.get(importedModule, 'default')
      : undefined
    if (typeof defaultExport !== 'function' || Reflect.get(defaultExport, _handleTestBrand) !== true)
      throw new Error(`测试用例 verify.ts 默认导出必须通过 defineHandleTest 包装：${verifyPath}`)

    return compiledCode
  }

  /**
   * 校验单个原始测试用例的全部契约要求并组装完整描述符与编译后校验源码。
   *
   * @param rawCase - 引擎快照中的单个原始测试用例记录。
   * @returns 包含标准化描述符、源文件路径清单与编译后 `verify.mjs` 源码的解析结果。
   */
  async function _resolveCase(rawCase: RawTestCase) {
    if (!_identifier.test(rawCase.collection))
      throw new Error(`测试用例集合标识格式无效：${JSON.stringify(rawCase.collection)}（${rawCase.sourceDir}）`)

    const fileEntries = rawCase.files.map(file => [file.relativePath, file] as const)
    const fileByRelativePath = new Map(fileEntries)
    const caseJsonEntry = fileByRelativePath.get('case.json')
    if (!caseJsonEntry)
      throw new Error(`测试用例缺少必需文件 case.json：${rawCase.sourceDir}`)

    const promptEntry = fileByRelativePath.get('prompt.txt')
    if (!promptEntry)
      throw new Error(`测试用例缺少必需文件 prompt.txt：${rawCase.sourceDir}`)

    const workspaceInfo = lstatSync(join(rawCase.sourceDir, 'workspace'), { throwIfNoEntry: false })
    if (!workspaceInfo?.isDirectory())
      throw new Error(`测试用例缺少必需的普通目录 workspace/：${rawCase.sourceDir}`)

    const verifyEntry = fileByRelativePath.get('verify.ts')
    if (!verifyEntry)
      throw new Error(`测试用例缺少必需文件 verify.ts：${rawCase.sourceDir}`)

    const validationTasks = [
      _parseCaseJson(caseJsonEntry.source),
      readFile(promptEntry.source, 'utf8'),
      _compileAndVerifyScript(verifyEntry.source),
    ] as const
    const [metadata, promptText, verifyCode] = await Promise.all(validationTasks)
    if (!promptText.trim())
      throw new Error(`测试用例 prompt.txt 内容不能为空：${promptEntry.source}`)

    const baseDescriptor: TestCaseDescriptor = { id: rawCase.id, scope: rawCase.scope, collection: rawCase.collection, skill: rawCase.skill, name: rawCase.name, type: metadata.type, mountedSkills: rawCase.mountedSkills, caseDir: rawCase.caseDir }
    const descriptionField = metadata.description === undefined ? undefined : { description: metadata.description }
    const timeoutField = metadata.timeoutMs === undefined ? undefined : { timeoutMs: metadata.timeoutMs }
    const descriptor: TestCaseDescriptor = Object.assign({}, baseDescriptor, descriptionField, timeoutField)
    return { descriptor, sourceDir: rawCase.sourceDir, files: rawCase.files, verifyCode }
  }

  const reversedIdEntries = rawCases
    .map(({ id, sourceDir }) => [id, sourceDir] as const)
    .reverse()
  const firstSourceById = new Map(reversedIdEntries)
  const duplicateCase = rawCases.find(({ id, sourceDir }) => firstSourceById.get(id) !== sourceDir)
  if (duplicateCase)
    throw new Error(`测试用例标识重复：${duplicateCase.id}\n${firstSourceById.get(duplicateCase.id)}\n${duplicateCase.sourceDir}`)

  const resolveTasks = rawCases.map(_resolveCase)
  const resolvedCases = await Promise.all(resolveTasks)
  return resolvedCases.toSorted((a, b) => (a.descriptor.id < b.descriptor.id ? -1 : a.descriptor.id > b.descriptor.id ? 1 : 0))
}
