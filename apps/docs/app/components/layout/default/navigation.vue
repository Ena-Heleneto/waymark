<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

/**
 * 当前路由用于计算技能文档一级入口的选中态。
 */
const route = useRoute()

/**
 * 从内容索引只读取技能文档的一级集合页。
 */
const { data: collections } = await useAsyncData('docs:skill-collections', () => queryCollection('skills')
  .where('stem', 'LIKE', '%/index')
  .where('path', 'LIKE', '/skills/%')
  .where('path', 'NOT LIKE', '/skills/%/%')
  .select('path', 'title')
  .order('path', 'ASC')
  .all(), { default: () => [] })

/**
 * 技能入口按内容索引展开集合，索引为空时直接打开技能文档总览。
 */
const navigationItems = computed<NavigationMenuItem[]>(() => {
  /**
   * 技能总览及其子路由共享一级入口的选中态。
   */
  const skillsEntry = {
    label: '技能文档',
    active: route.path === '/skills' || route.path.startsWith('/skills/'),
  }

  return [
    collections.value.length
      ? {
          ...skillsEntry,
          children: [
            ...collections.value.map(({ path, title }) => ({ label: title, to: path })),
            { label: '技能文档总览', to: '/skills' },
          ],
        }
      : { ...skillsEntry, to: '/skills' },
    { label: 'MCP 文档', to: '/mcp' },
    { label: '与 Spec Kit 协作', to: '/workflow' },
    { label: '项目开发文档', to: '/development' },
  ]
})
</script>

<template>
  <UHeader title="Agent Foundry" to="/" :toggle="false">
    <UNavigationMenu
      as="nav" aria-label="全局导航" color="neutral" variant="link" content-orientation="vertical" highlight
      disable-hover-trigger disable-pointer-leave-close :items="navigationItems"
    />
  </UHeader>
</template>
