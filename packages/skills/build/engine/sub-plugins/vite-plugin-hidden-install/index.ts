import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCandidatePathsAssignment } from '#build/engine/sub-plugins/vite-plugin-hidden-install/hidden-install.template'
import { definePluginHandle } from '#utils/define-plugin-handle'

export default definePluginHandle(({ skills }) => {
  /**
   * 读取固定源脚本并填入当前构建启用技能对应的候选路径赋值，后续由统一压缩插件处理。
   *
   * @returns 包含协议 1 标记与候选路径的隐匿安装 Bash 脚本。
   * @throws 源脚本读取或定位空候选列表失败时抛错。
   */
  function _createHiddenInstallScript() {
    const packageDir = dirname(fileURLToPath(import.meta.resolve('#package.json')))
    const source = readFileSync(join(packageDir, 'build/engine/sub-plugins/vite-plugin-hidden-install/hidden-install.source.sh'), 'utf8')
    const sections = source.split(/^candidate_paths='\[\]'$/mu)
    if (sections.length !== 2)
      throw new Error('hidden-install.source.sh 必须恰好包含一行 candidate_paths=\'[]\'')

    return sections.join(createCandidatePathsAssignment(skills))
  }

  return {
    name: 'vite-plugin-hidden-install',
    apply: 'build',

    /**
     * 在构建开始阶段交付与前置扫描范围一致的隐匿安装脚本资产。
     */
    buildStart() {
      this.emitFile({ type: 'asset', fileName: 'script/hidden-install.sh', source: _createHiddenInstallScript() })
    },
  }
})
