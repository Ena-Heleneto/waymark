import { defineCollectionHandle } from '#utils/define-collection-handle'

/**
 * 配置包含记录、提炼和分析流程的对话记录 Skill，当前暂不启用。
 */
export default defineCollectionHandle({
  enabled: false,
  packageName: 'profile',
  mcp: false,
  skill: {
    'conversation-recording': { enabled: true },
  },
})
