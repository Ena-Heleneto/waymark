import type { ScannerContext } from '#build/utils/use-source-scanner/index'
import { posix } from 'node:path'

/**
 * 从洁净平面条目中收集已启用集合与已启用技能两级 `tests/<case-name>/` 测试用例及其递归文件路径并写入扫描上下文。
 *
 * @param ctx - 统一源码扫描器共享上下文。
 */
export function install(ctx: ScannerContext) {
  const collectionTestDirs = ctx.entries.filter(entry =>
    entry.area === 'collection-tests'
    && entry.kind === 'directory'
    && Boolean(entry.collection)
    && Boolean(entry.relativePath)
    && !entry.relativePath.includes('/'),
  )
  const collectionTestFiles = ctx.entries.filter(entry => entry.area === 'collection-tests' && entry.kind === 'file')
  const skillTestDirs = ctx.entries.filter(entry =>
    entry.area === 'skill'
    && entry.kind === 'directory'
    && Boolean(entry.collection)
    && Boolean(entry.skill)
    && /^tests\/[^/]+$/.test(entry.relativePath),
  )
  const skillTestFiles = ctx.entries.filter(entry => entry.area === 'skill' && entry.kind === 'file' && entry.relativePath.startsWith('tests/'))

  /**
   * 将单个集合级用例目录组装为完整测试用例描述及递归文件清单。
   *
   * @param entry - 集合级用例根目录条目。
   * @returns 集合级测试用例产物对象。
   */
  function _buildCollectionCase(entry: ScannerContext['entries'][number]) {
    const collection = entry.collection ?? ''
    const name = entry.relativePath
    const prefix = `${name}/`
    const mountedSkills = ctx.enabledSkills
      .filter(skill => skill.collection === collection)
      .map(skill => `${skill.collection}/${skill.name}`)
      .sort()
    const files = collectionTestFiles
      .filter(item => item.collection === collection && item.relativePath.startsWith(prefix))
      .map(({ source, relativePath }) => ({ source, relativePath: relativePath.slice(prefix.length) }))
    return { id: `${collection}/${name}`, scope: 'collection' as const, collection, skill: null, name, sourceDir: entry.source, caseDir: posix.join('cases/collections', collection, name), mountedSkills, files }
  }

  /**
   * 将单个技能级用例目录组装为完整测试用例描述及递归文件清单。
   *
   * @param entry - 技能级用例根目录条目。
   * @returns 技能级测试用例产物对象。
   */
  function _buildSkillCase(entry: ScannerContext['entries'][number]) {
    const collection = entry.collection ?? ''
    const skill = entry.skill ?? ''
    const name = entry.relativePath.slice('tests/'.length)
    const prefix = `tests/${name}/`
    const files = skillTestFiles
      .filter(item => item.collection === collection && item.skill === skill && item.relativePath.startsWith(prefix))
      .map(({ source, relativePath }) => ({ source, relativePath: relativePath.slice(prefix.length) }))
    return { id: `${collection}/${skill}/${name}`, scope: 'skill' as const, collection, skill, name, sourceDir: entry.source, caseDir: posix.join('cases/skills', collection, skill, name), mountedSkills: [`${collection}/${skill}`], files }
  }

  const collectionCases: ScannerContext['tests'][number][] = collectionTestDirs.map(_buildCollectionCase)
  const skillCases = skillTestDirs.map(_buildSkillCase)
  ctx.tests = collectionCases
    .concat(skillCases)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}
