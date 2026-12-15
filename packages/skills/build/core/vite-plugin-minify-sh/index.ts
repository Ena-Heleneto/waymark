import type { Stmt } from 'sh-syntax/sync'
import type { Plugin, Rolldown } from 'vite'
import { createSourceIndex, parse, print, walk } from 'sh-syntax/sync'

export default function vitePluginMinifySh(): Plugin {
  /**
   * 递归判断 Bash 语句能否整体折叠为单行，同时保留复合语句体与 heredoc 边界。
   *
   * @param statement - 待检查的 Bash AST 语句节点。
   * @returns 语句及其管道或条件链可安全排成一行时返回 `true`。
   */
  function _canFoldStatement(statement: Stmt): boolean {
    if (statement.redirs.some(redirection => redirection.hdoc))
      return false

    const command = statement.cmd
    if (command?.type === 'BinaryCmd')
      return command.x !== null && command.y !== null && _canFoldStatement(command.x) && _canFoldStatement(command.y)

    return command === null || ['CallExpr', 'DeclClause', 'LetClause', 'ArithmCmd', 'TestClause'].includes(command.type)
  }

  /**
   * 压缩单份 Bash 脚本的续行、业务注释与布局空白，自动原样保留首行 shebang 及紧随其后的机器协议头，并保留字面量与 heredoc 边界。
   *
   * @param source - 待压缩的 Bash 脚本源码。
   * @returns 压缩后的 Bash 脚本正文。
   */
  function _minifyShellScript(source: string): string {
    const lines = source.split('\n')
    const hasShebang = lines[0]?.startsWith('#!') ?? false
    const hasProtocolHeader = hasShebang && /^# foundry-[a-z0-9-]+-interface:\s*\d+\s*$/u.test(lines[1] ?? '')
    const preserveHeaderLines = hasProtocolHeader ? 2 : hasShebang ? 1 : 0
    const body = lines.slice(preserveHeaderLines).join('\n')

    const script = parse(body, { keepComments: false })
    walk(script, (node) => {
      if (node.type !== 'SglQuoted' || node.dollar || !node.value.includes('\n'))
        return

      node.dollar = true
      node.value = node.value.replaceAll('\\', '\\\\').replaceAll('\n', '\\n')
    })

    const sourceIndex = createSourceIndex(body)
    const replacements: { start: number, end: number, value: string }[] = []
    walk(script, (node) => {
      if (node.type !== 'Stmt' || !_canFoldStatement(node))
        return

      const start = sourceIndex(node.start)
      const end = sourceIndex(node.end)
      const original = body.slice(start, end)
      if (!original.includes('\n') || original.includes('<<'))
        return false

      const folded = print(node, { singleLine: true })
      const separator = original.endsWith(';') && !folded.endsWith(';') ? ';' : ''
      replacements.push({ start, end, value: folded + separator })
      return false
    })

    const foldedBody = replacements
      .sort((a, b) => b.start - a.start)
      .reduce((text, { start, end, value }) => text.slice(0, start) + value + text.slice(end), body)
    const minifiedBody = print(foldedBody, { minify: true, keepComments: true })
    return lines.slice(0, preserveHeaderLines).concat([minifiedBody]).join('\n')
  }

  return {
    name: 'vite-plugin-minify-sh',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      /**
       * 在所有资产产出完毕后统一压缩本次构建生成的全部 `.sh` 脚本资产。
       *
       * @param _options - 输出配置项。
       * @param bundle - 本次构建的产物集合。
       */
      handler(_options, bundle) {
        const shellAssets = Object.values(bundle)
          .filter((output): output is Rolldown.OutputAsset & { source: string } =>
            output.type === 'asset'
            && output.fileName.endsWith('.sh')
            && typeof output.source === 'string')
        shellAssets.forEach(asset => Reflect.set(asset, 'source', _minifyShellScript(asset.source)))
      },
    },
  }
}
