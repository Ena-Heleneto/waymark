<script setup lang="ts">
/**
 * 技能内容集合的最小目录条目结构。
 *
 * @property path - 站内规范路由地址。
 * @property stem - 内容文件的相对茎路径，用于区分集合索引页与子文档页。
 * @property title - 页面展示标题。
 */
interface SkillDirectoryEntry { path: string, stem: string, title: string }

/**
 * 技能侧栏的两级集合分组结构。
 *
 * @property path - 集合根路由地址。
 * @property title - 集合展示名称。
 * @property items - 该集合下的二级技能文档条目列表。
 */
interface SkillCollectionGroup { path: string, title: string, items: SkillDirectoryEntry[] }

/**
 * 当前路由路径的响应式引用，用于计算目录选中态。
 */
const { path: rawPath } = toRefs(useRoute())

/**
 * 从已安装技能文档包一次性查询目录条目，与顶部导航共用同一内容源。
 */
const { data: entries } = await useAsyncData('docs:skills-directory', () =>
  queryCollection('skills').select('path', 'stem', 'title').order('path', 'ASC').all(), { default: () => [] })

/**
 * 记录用户手动收起的集合路径，未记录的集合默认展开。
 */
const collapsedMap = ref<Record<string, boolean>>({})

/**
 * 归一化后的当前路由路径（去掉末尾斜线）。
 */
const currentPath = computed(() => rawPath.value.replace(/\/$/, '') || '/')

/**
 * 判断条目是否为一级技能集合目录索引页。
 *
 * @param entry - 技能内容条目。
 * @returns 为一级集合索引页时返回 `true`。
 */
function isCollectionEntry(entry: SkillDirectoryEntry) {
  return entry.stem.endsWith('/index') && entry.path.startsWith('/skills/') && entry.path.split('/').length === 3
}

/**
 * 将平铺的技能文档条目按一级集合与二级技能组装为两级目录树。
 */
const collectionGroups = computed<SkillCollectionGroup[]>(() => {
  const list = entries.value
  const collections = list.filter(isCollectionEntry)
  const leaves = list.filter(item => !item.stem.endsWith('/index'))

  return collections.map((collection) => {
    const prefix = `${collection.path}/`
    const items = leaves.filter(item => item.path.startsWith(prefix))
    return { path: collection.path, title: collection.title, items }
  })
})

/**
 * 判断指定集合目录当前是否处于展开状态。
 *
 * @param collectionPath - 集合根路由地址。
 * @returns 展开时返回 `true`。
 */
function isExpanded(collectionPath: string) {
  return collapsedMap.value[collectionPath] !== true
}

/**
 * 切换指定集合目录的展开与收起状态。
 *
 * @param collectionPath - 集合根路由地址。
 */
function toggleCollection(collectionPath: string) {
  collapsedMap.value[collectionPath] = isExpanded(collectionPath)
}
</script>

<template>
  <nav aria-label="技能目录">
    <p text="xs slate-500" font="semibold" tracking="widest" mb="4">
      技能文档
    </p>
    <div mb="4">
      <NuxtLink
        to="/skills" :aria-current="currentPath === '/skills' ? 'page' : undefined"
        block="~" px="3" py="2" rounded="lg" un-text="sm slate-700 hover:brand" bg="hover:slate-100" decoration="none"
      >
        <span v-if="currentPath === '/skills'" text="brand" mr="2" aria-hidden="true">当前</span>总览与安装
      </NuxtLink>
    </div>
    <ul v-if="collectionGroups.length" list="none" p="0" m="0" space-y="3">
      <li v-for="group in collectionGroups" :key="group.path">
        <div flex="~" items="center" gap="1">
          <button
            type="button" :aria-expanded="isExpanded(group.path)"
            :aria-label="`${isExpanded(group.path) ? '收起' : '展开'} ${group.title}`"
            w="7" h="7" shrink="0" flex="~" items="center" justify="center" rounded="md"
            border="0" bg="transparent hover:slate-100" text="xs slate-500" cursor="pointer"
            @click="toggleCollection(group.path)"
          >
            {{ isExpanded(group.path) ? '▾' : '▸' }}
          </button>
          <NuxtLink
            :to="group.path" :aria-current="currentPath === group.path ? 'page' : undefined"
            flex="1" min-w="0" px="2" py="2" rounded="lg" font="medium"
            un-text="sm slate-800 hover:brand" bg="hover:slate-100" decoration="none"
          >
            <span v-if="currentPath === group.path" text="brand" mr="2" aria-hidden="true">当前</span>{{ group.title }}
          </NuxtLink>
        </div>
        <ul v-if="isExpanded(group.path) && group.items.length" list="none" pl="7" pr="0" py="1" m="0" space-y="1">
          <li v-for="item in group.items" :key="item.path">
            <NuxtLink
              :to="item.path" :aria-current="currentPath === item.path ? 'page' : undefined"
              block="~" px="3" py="2" rounded="lg"
              un-text="sm slate-600 hover:brand" bg="hover:slate-100" decoration="none"
            >
              <span v-if="currentPath === item.path" text="brand" mr="2" aria-hidden="true">当前</span>{{ item.title }}
            </NuxtLink>
          </li>
        </ul>
      </li>
    </ul>
  </nav>
</template>
