import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 将本次自动挂载的脚本路径写入引擎入口的 Bash 源码。
 *
 * @param scripts - 已按稳定顺序排列的 engine 内相对脚本路径。
 * @returns 协调可选隐匿及自动挂载的 Bash 入口。
 * @throws 源脚本读取失败或缺少唯一的挂载列表时抛错。
 */
export function createEngineInstallScript(scripts: string[]): string {
  const packageDir = dirname(fileURLToPath(import.meta.resolve('#package.json')))
  const source = readFileSync(join(packageDir, 'build/engine/install.source.sh'), 'utf8')
  const sections = source.split(/^scripts=\(\)$/mu)
  if (sections.length !== 2)
    throw new Error('引擎 install.source.sh 必须恰好包含一行 scripts=()')

  const quotedScripts = scripts.map(script => `  '${script.replaceAll('\'', '\'\\\'\'')}'`)
  const scriptList = ['scripts=('].concat(quotedScripts, [')']).join('\n')
  return sections.join(scriptList)
}
