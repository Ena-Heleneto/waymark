import { defineCollectionHandle } from '#utils/define-collection-handle'

/**
 * 评估技能集合当前暂不启用。
 */
export default defineCollectionHandle({
  enabled: false,
  packageName: 'eval',
  mcp: false,
  skill: {
    'eval-short-rule': {
      enabled: false,
    },
    'eval-with-reference': {
      enabled: true,
    },
    'eval-workflow-guide': {
      enabled: true,
    },
    'mcp-build-smoke': {
      enabled: true,
    },
  },
})
