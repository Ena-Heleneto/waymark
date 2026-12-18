<script setup lang="ts">
/**
 * 当前路由路径与动态集合参数，用于归一化技能子文档地址并关联所属集合。
 */
const { path: rawPath, params } = useRoute()

/**
 * 去掉末尾斜线，使技能文档地址与内容索引中的规范路径一致。
 */
const path = rawPath.replace(/\/$/, '')

/**
 * 当前技能所属一级集合的规范路由地址。
 */
const collectionPath = `/skills/${String(params.collection)}`

/**
 * 读取技能集合下的完整子文档内容，查询错误保留原有状态。
 */
const { data: page, error } = await useAsyncData(`skill-doc:${path}`, () =>
  queryCollection('skills').path(path).first())

/**
 * 读取所属集合标题，便于详情页展示所属集合标识与返回入口。
 */
const { data: parentCollection } = await useAsyncData(`skill-parent:${collectionPath}`, () =>
  queryCollection('skills').path(collectionPath).where('stem', 'LIKE', '%/index').select('path', 'title').first())

if (error.value)
  throw error.value

if (!page.value)
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: '文档不存在', fatal: true })

useSeoMeta({ title: () => page.value?.title, description: () => page.value?.description })
</script>

<template>
  <div v-if="page" grid="~ cols-1 lg:cols-[15rem_minmax(0,1fr)]" gap="10 lg:16">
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
        <p v-if="parentCollection" mb="3" text="xs slate-500" font="semibold" tracking="wide">
          <NuxtLink :to="parentCollection.path" un-text="brand hover:slate-900" decoration="none">
            {{ parentCollection.title }}
          </NuxtLink>
          <span mx="2" aria-hidden="true">/</span>
          <span>{{ page.title }}</span>
        </p>
        <h1 text="3xl slate-950 sm:4xl" tracking="tight" leading="tight" font="bold" m="0">
          {{ page.title }}
        </h1>
        <p v-if="page.description" mt="4" text="slate-600">
          {{ page.description }}
        </p>
        <div mt="8" prose="~ slate" max-w="none">
          <ContentRenderer :value="page" />
        </div>
      </article>
    </div>
  </div>
</template>
