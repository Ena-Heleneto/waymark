<script setup lang="ts">
/**
 * 正文和浏览器页签共用的页面标题。
 */
const title = 'MCP 文档'

useSeoMeta({ title })
</script>

<template>
  <div>
    <h1 text="3xl sm:4xl slate-950" tracking="tight" leading="tight" font="bold" m="0">
      {{ title }}
    </h1>
    <p mt="4" text="slate-600">
      内容待补充
    </p>
  </div>
</template>
