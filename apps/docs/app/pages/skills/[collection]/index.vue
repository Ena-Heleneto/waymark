<script setup lang="ts">
/**
 * 去掉末尾斜线，使集合地址与内容索引中的规范路径一致。
 */
const path = useRoute().path.replace(/\/$/, '')

/**
 * 仅使用集合的目录索引生成标题，查询错误保留原有状态。
 */
const { data: collection, error } = await useAsyncData(`skill-collection:${path}`, () => {
  return queryCollection('skills').path(path).where('stem', 'LIKE', '%/index').select('title').first()
})

if (error.value)
  throw error.value

if (!collection.value)
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: '文档不存在', fatal: true })

/**
 * 浏览器页签使用文档包声明的集合标题。
 */
useSeoMeta({ title: () => collection.value?.title })
</script>

<template>
  <div v-if="collection">
    <h1 text="3xl sm:4xl slate-950" tracking="tight" leading="tight" font="bold" m="0">
      {{ collection.title }}
    </h1>
    <p mt="4" text="slate-600">
      内容待补充
    </p>
  </div>
</template>
