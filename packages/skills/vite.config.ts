import { defineConfig } from 'vite'
import vitePluginCurl from '#build/core/vite-plugin-curl/index'
import vitePluginMinifySh from '#build/core/vite-plugin-minify-sh/index'
import vitePluginPackSha from '#build/core/vite-plugin-pack-sha/index'
import vitePluginSkill from '#build/core/vite-plugin-skill/index'
import vitePluginVersion from '#build/core/vite-plugin-version/index'
import vitePluginDocs from '#build/docs/vite-plugin-docs/index'
import vitePluginEngine from '#build/engine/index'
import vitePluginTest from '#build/test/vite-plugin-test/index'

export default defineConfig({
  publicDir: false,
  plugins: [vitePluginEngine(), vitePluginSkill(), vitePluginCurl(), vitePluginVersion(), vitePluginPackSha(), vitePluginDocs(), vitePluginTest(), vitePluginMinifySh()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: { input: ['virtual:skill'] },
  },
})
