<script setup lang="ts">
/**
 * 读取当前页面声明的正文宽度。
 */
const route = useRoute()
</script>

<template>
  <div min-h="screen" bg="slate-50" text="slate-900">
    <NuxtLink to="#main-content" position="absolute" left="4" top="-20 focus:4" z="60" bg="white" p="3" un-text="brand">
      跳到正文
    </NuxtLink>
    <LayoutDefaultNavigation />
    <UMain id="main-content" tabindex="-1">
      <UContainer :ui="{ base: route.meta.fullWidth === true ? 'tw:max-w-none tw:p-0!' : 'tw:py-8 tw:lg:py-12' }">
        <slot />
      </UContainer>
    </UMain>
  </div>
</template>
