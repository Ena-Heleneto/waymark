<template>
  <section min-h="[calc(100svh_-_var(--ui-header-height))]" scroll-mt="[var(--ui-header-height)]" flex="~" items="center">
    <UContainer
      :ui="{ base: 'tw:grid tw:max-w-[100rem] tw:items-center tw:gap-6 tw:px-5 tw:py-7 tw:sm:px-8 tw:lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] tw:lg:gap-12 tw:lg:px-12 tw:lg:py-10' }"
    >
      <div min-w="0">
        <slot />
      </div>
      <figure order="first lg:last" min-w="0" m="0">
        <slot name="visual" />
      </figure>
    </UContainer>
  </section>
</template>
