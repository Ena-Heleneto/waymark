import type { ScannerContext } from '#build/utils/use-source-scanner/index'
import { posix } from 'node:path'

/**
 * 从洁净平面条目中提取每个已启用技能的技能包产物（排除顶层 `tests/`，保留技能自身 `README.md`）并写入扫描上下文。
 *
 * @param ctx - 统一源码扫描器共享上下文。
 */
export function install(ctx: ScannerContext) {
  const skillFileEntries = ctx.entries.filter(entry =>
    entry.area === 'skill'
    && entry.kind === 'file'
    && !entry.relativePath.startsWith('tests/'),
  )

  /**
   * 组装单个已启用技能的产物描述及排除 `tests/` 后的洁净文件清单。
   *
   * @param skill - 已启用技能基准项。
   * @param skill.collection - 所属集合名称。
   * @param skill.name - 技能目录名。
   * @param skill.source - 技能源目录绝对路径。
   * @param skill.config - 技能配置对象。
   * @returns 技能包产物对象。
   */
  function _buildSkillArtifact({ collection, name, source, config }: ScannerContext['enabledSkills'][number]) {
    const files = skillFileEntries
      .filter(entry => entry.collection === collection && entry.skill === name)
      .map(({ source: fileSource, relativePath }) => ({ source: fileSource, relativePath }))
    return { collection, name, source, relativeTarget: posix.join('skill', collection, name), config, files }
  }

  ctx.skills = ctx.enabledSkills.map(_buildSkillArtifact)
}
