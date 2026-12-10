<script setup lang="ts">
/**
 * 从已安装技能包读取根文档，标题、描述和正文共享同一来源。
 */
const { data: page, error } = await useAsyncData('skills:guide', () => queryCollection('skills').path('/skills').first())

if (error.value)
  throw error.value

useSeoMeta({ title: () => page.value?.title || '技能文档', description: () => page.value?.description })
</script>

<template>
  <article min-w="0" max-w="190" w="full">
    <h1 text="3xl sm:4xl slate-950" tracking="tight" leading="tight" font="bold" m="0">
      {{ page?.title || '技能文档' }}
    </h1>
    <p v-if="page?.description" mt="4" text="slate-600">
      {{ page.description }}
    </p>
    <div v-if="page" mt="8" prose="~ slate" max-w="none">
      <ContentRenderer :value="page" />
    </div>
    <p v-else mt="4" text="slate-600">
      使用指南暂未提供，请稍后再试。
    </p>
  </article>
</template>
