import type { CollectionOption } from '#utils/define-collection-handle'
import { lstatSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * 校验已启用集合与技能的路径安全边界：拒绝非法目录名、任意层级的软链接以及跨集合大小写重名技能。
 *
 * @param input - 待执行安全校验的扫描结果。
 * @param input.collections - 已启用的集合清单（每项含 `directory` 与 `config`）。
 * @param input.skills - 已启用的技能清单（每项含 `name` 与 `source`）。
 * @throws 目录名越界、包含软链接或存在同名/仅大小写不同的技能安装名时直接抛错。
 */
export default function assertSourceSecurity(input: {
  readonly collections: readonly { readonly directory: string, readonly config: CollectionOption }[]
  readonly skills: readonly { readonly name: string, readonly source: string }[]
}) {
  /**
   * 校验集合或技能名称为安全的单个目录名，防止路径穿越。
   *
   * @param name - 待校验的名称值。
   * @param label - 用于定位配置字段来源的说明。
   * @throws 名称为空、非字符串、包含路径分隔符、空字节或盘符前缀时直接抛错。
   */
  function assertDirectoryName(name: unknown, label: string): asserts name is string {
    if (typeof name !== 'string' || !name || name === '.' || name === '..' || /[/\\]/.test(name) || name.includes('\0') || /^[a-z]:/i.test(name))
      throw new Error(`${label} 必须是单个目录名：${JSON.stringify(name)}`)
  }

  /**
   * 递归检查目标路径及其全部子项，禁止任何位置包含软链接。
   *
   * @param targetPath - 待检查的目录或文件实际路径。
   * @throws 遇到软链接时携带其路径直接抛错，不跟随链接。
   */
  function assertNoSymlinks(targetPath: string) {
    const stats = lstatSync(targetPath)
    if (stats.isSymbolicLink())
      throw new Error(`技能源不能包含软链接：${targetPath}`)
    if (stats.isDirectory()) {
      for (const name of readdirSync(targetPath).sort())
        assertNoSymlinks(join(targetPath, name))
    }
  }

  for (const { directory, config } of input.collections) {
    assertDirectoryName(config.packageName, `${directory}/collection.config.ts 的 packageName`)
    for (const [skillName, skillConfig] of Object.entries(config.skill)) {
      if (!skillConfig.enabled)
        continue

      assertDirectoryName(skillName, `${directory}/collection.config.ts 的技能名`)
      const skillSource = join(directory, skillName)
      if (lstatSync(skillSource, { throwIfNoEntry: false })?.isSymbolicLink())
        throw new Error(`技能源不能包含软链接：${skillSource}`)
    }
  }

  const sourcesByName = new Map<string, string>()
  for (const { name, source } of input.skills) {
    assertNoSymlinks(source)
    const normalizedName = name.toLowerCase()
    const previousSource = sourcesByName.get(normalizedName)
    if (previousSource !== undefined)
      throw new Error(`安装目录 .agents/skills/${name} 存在同名技能（安装名按小写比较）\n${previousSource}\n${source}`)

    sourcesByName.set(normalizedName, source)
  }
}
