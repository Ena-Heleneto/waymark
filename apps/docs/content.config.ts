import { fileURLToPath } from 'node:url'
import { defineCollection, defineContentConfig } from '@nuxt/content'

export default defineContentConfig({
  collections: {
    docs: defineCollection({ type: 'page', source: '**/*.md' }),
    skills: defineCollection({
      type: 'page',
      source: {
        cwd: fileURLToPath(new URL('./node_modules/@foundry/skills/dist/docs/', import.meta.url)),
        include: '**/*.md',
        exclude: ['README.md'],
        prefix: '/skills',
      },
    }),
  },
})
