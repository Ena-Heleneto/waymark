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
  <div grid="~ cols-1 lg:cols-[15rem_minmax(0,1fr)]" gap="10 lg:16">
    <aside un-hidden="~" lg:block="~">
      <div position="sticky" top="28">
        <SkillsDirectory />
      </div>
    </aside>
    <div min-w="0">
      <details block="~" un-hidden="lg:~" mb="5" border="~ slate-200" rounded="lg" bg="white">
        <summary p="4" cursor="pointer" text="sm" font="medium">
          浏览技能目录
        </summary>
        <div p="4" border="t slate-100">
          <SkillsDirectory />
        </div>
      </details>
      <article min-w="0" max-w="190" w="full">
        <h1 text="3xl slate-950 sm:4xl" tracking="tight" leading="tight" font="bold" m="0">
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
    </div>
  </div>
</template>
