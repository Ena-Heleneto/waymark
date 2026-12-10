import { defineConfig } from 'vite'
import vitePluginCurl from '#build/core/vite-plugin-curl/index'
import vitePluginEngine from '#build/core/vite-plugin-engine/index'
import vitePluginPackSha from '#build/core/vite-plugin-pack-sha/index'
import vitePluginSkill from '#build/core/vite-plugin-skill/index'
import vitePluginVersion from '#build/core/vite-plugin-version/index'
import vitePluginDocs from '#build/docs/vite-plugin-docs/index'
/**
 * 将核心安装产物和包含使用指南的文档分别写入 dist/core 和 dist/docs。
 * 构建由技能虚拟入口驱动，各插件从 Vite 环境读取当次模式。
 */
export default defineConfig({
  publicDir: false,
  plugins: [vitePluginSkill(), vitePluginCurl(), vitePluginVersion(), vitePluginEngine(), vitePluginPackSha(), vitePluginDocs()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: { input: ['virtual:skill'] },
  },
})
