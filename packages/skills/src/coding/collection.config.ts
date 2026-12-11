import { defineCollectionHandle } from '#utils/define-collection-handle'

export default defineCollectionHandle({
  packageName: 'coding',
  enabled: true,
  publish: true,
  mcp: false,
  skill: {
    'nuxt-conventions': { enabled: true },
    'nuxt-ui-styling': { enabled: true },
    'shell-conventions': { enabled: true },
    'ts-conventions': { enabled: true },
  },
})
