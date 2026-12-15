<script setup lang="ts">
/**
 * 将首页注册到站点根路径，并让章节使用全宽正文。
 */
definePageMeta({ path: '/', fullWidth: true })

/**
 * 首页浏览器标题直接使用站点名称。
 */
useHead({ title: 'Agent Foundry', titleTemplate: '%s' })

/**
 * 在 Skills 首帧成功后显示模型，失败时恢复静态图。
 */
const skillsModelReady = ref(false)
</script>

<template>
  <div>
    <HomeSection id="skills" aria-labelledby="skills-title" bg="[#eae7de]" text="[#211b16]">
      <code font="mono" text="xs sm:sm [#625a50]">@foundry/skills</code>
      <h1
        id="skills-title" mt="2" font="[Georgia,Source_Han_Serif_CN,serif] normal" leading="none"
        tracking="[-0.065em]" text="[clamp(4.5rem,10.5vw,9rem)]"
      >
        Skills
      </h1>
      <p mt="2" font="[Georgia,Source_Han_Serif_CN,serif]" text="2xl sm:3xl">
        技能包
      </p>
      <p mt="4 lg:6" max-w="110" text="sm sm:base [#514b43]" leading="relaxed">
        把一类任务的做法沉淀成可复用的技能，按集合归档。Agent 执行任务时按需取用。
      </p>
      <UButton to="/skills" color="neutral" size="lg" trailing-icon="i-lucide-arrow-right" :ui="{ base: 'tw:mt-6' }">
        阅读技能文档
      </UButton>
      <template #visual>
        <HomeModelScene
          v-show="skillsModelReady" :create-scene="useSkillsScene" aria-label="夹着纸页的橙色立体文件夹"
          @ready="skillsModelReady = true" @failure="skillsModelReady = false"
        />
        <img
          v-if="!skillsModelReady" src="/images/home/skills-folder.png" alt="夹着纸页的橙色立体文件夹" width="768" height="648"
          fetchpriority="high" block="~" w="full" h="auto"
        >
      </template>
    </HomeSection>
    <HomeSection id="mcp" aria-labelledby="mcp-title" bg="[#191512]" text="[#f4efe6]">
      <code font="mono" text="xs sm:sm [#cebbac]">foundry-skills-mcp</code>
      <h2
        id="mcp-title" mt="2" font="[Georgia,Source_Han_Serif_CN,serif] normal" leading="none" tracking="[-0.065em]"
        text="[clamp(4.5rem,10.5vw,9rem)]"
      >
        MCP
      </h2>
      <p mt="2" font="[Georgia,Source_Han_Serif_CN,serif]" text="2xl sm:3xl">
        模型上下文协议
      </p>
      <p mt="4 lg:6" max-w="110" text="sm sm:base [#d7cfc4]" leading="relaxed">
        通过 Model Context Protocol 把外部工具、资源与提示词接入 Agent，用统一的方式传递上下文。
      </p>
      <UButton
        to="/mcp" color="neutral" size="lg" trailing-icon="i-lucide-arrow-right"
        :ui="{ base: 'tw:mt-6 tw:bg-[#f4efe6] tw:text-[#211b16] tw:hover:bg-[#e6ded2] tw:focus-visible:outline-[#f4efe6]' }"
      >
        阅读 MCP 文档
      </UButton>
      <template #visual>
        <img
          src="/images/home/mcp-network.png" alt="以橙色中心节点连接多个几何体的模型" width="768" height="648" loading="lazy"
          block="~" w="full" h="auto"
        >
      </template>
    </HomeSection>
  </div>
</template>
