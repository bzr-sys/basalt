<script setup lang="ts">
import { useUi } from '@/ui'
import AppIcon from '@/components/AppIcon.vue'

defineProps<{ title: string }>()
const ui = useUi()
</script>

<template>
  <!-- Phone header: menu, title, then whatever the screen adds -->
  <header class="flex h-14 shrink-0 items-center gap-1 border-b border-line px-1 md:hidden">
    <button
      type="button"
      class="flex size-11 shrink-0 items-center justify-center"
      aria-label="Notes and folders"
      @click="ui.drawer = true"
    >
      <AppIcon name="menu" :size="22" />
    </button>
    <span class="min-w-0 flex-1 truncate font-bold">{{ title }}</span>
    <slot />
    <button
      type="button"
      class="flex size-11 shrink-0 items-center justify-center"
      aria-label="Jump to a note"
      @click="ui.jump = true"
    >
      <AppIcon name="jump" :size="20" />
    </button>
  </header>
</template>
