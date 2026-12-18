<script setup lang="ts">
/**
 * 当前路由路径，用于归一化集合文档地址。
 */
const { path: rawPath } = useRoute()

/**
 * 去掉末尾斜线，使集合地址与内容索引中的规范路径一致。
 */
const path = rawPath.replace(/\/$/, '')

/**
 * 读取集合目录索引的完整文档内容，查询错误保留原有状态。
 */
const { data: collection, error } = await useAsyncData(`skill-collection:${path}`, () =>
  queryCollection('skills').path(path).where('stem', 'LIKE', '%/index').first())

if (error.value)
  throw error.value

if (!collection.value)
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: '文档不存在', fatal: true })

useSeoMeta({ title: () => collection.value?.title, description: () => collection.value?.description })
</script>

<template>
  <div v-if="collection" grid="~ cols-1 lg:cols-[15rem_minmax(0,1fr)]" gap="10 lg:16">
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
          {{ collection.title }}
        </h1>
        <p v-if="collection.description" mt="4" text="slate-600">
          {{ collection.description }}
        </p>
        <div mt="8" prose="~ slate" max-w="none">
          <ContentRenderer :value="collection" />
        </div>
      </article>
    </div>
  </div>
</template>
