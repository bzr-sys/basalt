<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import type { Folder } from '@/lib'
import { noteRoute } from '@/router'
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps<{ folder: Folder; depth: number; canAdd: (path: string) => boolean }>()
const emit = defineEmits<{ add: [path: string] }>()
const route = useRoute()
const open = ref(true)
const pad = computed(() => `${props.depth * 14 + 8}px`)
</script>

<template>
  <div>
    <div v-if="folder.name" class="group flex items-center rounded-md hover:bg-raised">
      <button
        type="button"
        class="flex min-h-9 flex-1 items-center gap-1 truncate text-left text-sm text-muted"
        :style="{ paddingLeft: pad }"
        :aria-expanded="open"
        @click="open = !open"
      >
        <AppIcon
          name="chevron"
          :size="14"
          :class="open ? 'rotate-90' : ''"
          class="shrink-0 transition"
        />
        <span class="truncate">{{ folder.name }}</span>
      </button>
      <button
        v-if="canAdd(folder.path)"
        type="button"
        class="flex size-9 shrink-0 items-center justify-center text-muted hover:text-accent"
        :aria-label="`New note in ${folder.name}`"
        @click="emit('add', folder.path)"
      >
        <AppIcon name="plus" :size="16" />
      </button>
    </div>
    <div v-if="open || !folder.name">
      <TreeFolder
        v-for="f in folder.folders"
        :key="f.path"
        :folder="f"
        :depth="depth + (folder.name ? 1 : 0)"
        :can-add="canAdd"
        @add="(p: string) => emit('add', p)"
      />
      <RouterLink
        v-for="n in folder.notes"
        :key="n.id"
        :to="noteRoute(n)"
        class="flex min-h-9 items-center truncate rounded-md pr-2 text-sm hover:bg-raised"
        :class="route.path === noteRoute(n) ? 'bg-raised font-semibold text-ink' : 'text-ink/85'"
        :style="{ paddingLeft: `${(depth + (folder.name ? 1 : 0)) * 14 + 26}px` }"
      >
        <span class="truncate">{{ n.title }}</span>
      </RouterLink>
    </div>
  </div>
</template>
