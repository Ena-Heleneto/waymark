import { createSpeckitMountScript } from '#src/workflow/plugin/vite-plugin-speckit-mount/mount-script'
import { definePluginHandle } from '#utils/define-plugin-handle'

export default definePluginHandle(({ skills }) => ({
  name: 'vite-plugin-speckit-mount',
  apply: 'build',

  /**
   * 消费前置扫描注入的 `workflow` 技能清单并生成自包含挂载脚本资产。
   */
  async generateBundle() {
    const workflowSkills = skills.filter(skill => skill.collection === 'workflow')
    const source = await createSpeckitMountScript(workflowSkills)
    if (source)
      this.emitFile({ type: 'asset', fileName: 'script/speckit-mount.sh', source })
  },
}))
