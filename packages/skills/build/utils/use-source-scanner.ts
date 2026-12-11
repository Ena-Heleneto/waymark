import type { CollectionMode, CollectionOption, CollectionSkillOption } from '#utils/define-collection-handle'
import { lstatSync, readdirSync } from 'node:fs'
import { join, posix } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

export default function useSourceScanner(mode: string, root = process.cwd()) {
  /**
   * 本次扫描对应的源码根目录路径。
   */
  const sourceDir = join(root, 'src')

  /**
   * 当前构建模式下已启用的集合清单。
   */
  let collections: { readonly directory: string, readonly config: CollectionOption }[] = []

  /**
   * 当前构建模式下已启用且含正文的技能清单。
   */
  let skills: { readonly collection: string, readonly name: string, readonly source: string, readonly relativeTarget: string, readonly config: CollectionSkillOption }[] = []

  /**
   * 扫描源码根目录下当前构建模式启用的全部集合，缺少集合配置时直接报错阻断。
   *
   * @returns 按目录名排序的已启用集合清单。
   * @throws 缺少集合配置、配置非普通文件或配置导入失败时抛错。
   */
  async function scanEnabledCollections() {
    const names = readdirSync(sourceDir, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .sort()

    const loaded = await Promise.all(names.map(async (name) => {
      const directory = join(sourceDir, name)
      const configurationPath = join(directory, 'collection.config.ts')
      const configuration = lstatSync(configurationPath, { throwIfNoEntry: false })
      if (!configuration)
        throw new Error(`缺少集合配置：${configurationPath}`)
      if (!configuration.isFile())
        throw new Error(`集合配置必须是普通文件：${configurationPath}`)

      const { default: config }: { default: CollectionOption } = await import(pathToFileURL(configurationPath).href)
      const enabled = Boolean(typeof config.enabled === 'function' ? config.enabled(mode as CollectionMode) : config.enabled)
      if (!enabled)
        return

      return { directory, config }
    }))

    collections = loaded.filter(collection => collection !== undefined)
    return collections
  }

  /**
   * 从已启用集合中收集全部已启用且存在 `SKILL.md` 的技能清单。
   *
   * @returns 已启用的技能清单。
   */
  function scanEnabledSkills() {
    skills = collections.flatMap(({ directory, config: { packageName, skill } }) =>
      Object.entries(skill)
        .filter(([, { enabled }]) => enabled)
        .flatMap(([name, config]) => {
          const source = join(directory, name)
          const sourceInfo = lstatSync(source, { throwIfNoEntry: false })
          if (!sourceInfo?.isDirectory() || !lstatSync(join(source, 'SKILL.md'), { throwIfNoEntry: false }))
            return []

          return [{ collection: packageName, name, source, relativeTarget: posix.join('skill', packageName, name), config }]
        }))
    return skills
  }

  return { mode, root, sourceDir, scanEnabledCollections, scanEnabledSkills, getCollections: () => collections, getSkills: () => skills }
}
