<script setup lang="ts">
import { useRoute } from 'vue-router'
import { bzr } from '@/bazaar'
import { useNotes } from '@/store'
import { useUi, type Panel } from '@/ui'
import AppIcon from '@/components/AppIcon.vue'
import LogoMark from '@/components/LogoMark.vue'

const ui = useUi()
const notes = useNotes()
const route = useRoute()

const panels: { id: Panel; label: string; icon: 'notes' | 'search' | 'tag' }[] = [
  { id: 'notes', label: 'Notes', icon: 'notes' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'tags', label: 'Tags', icon: 'tag' }
]
const btn = 'flex size-10 items-center justify-center rounded-lg'
</script>

<template>
  <nav
    class="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-line bg-bg py-3"
    aria-label="Basalt"
  >
    <RouterLink to="/" class="mb-3" aria-label="Basalt home"><LogoMark :size="28" /></RouterLink>
    <button
      v-for="p in panels"
      :key="p.id"
      type="button"
      :class="[btn, ui.panel === p.id ? 'bg-raised text-accent' : 'text-muted hover:text-ink']"
      :aria-label="p.label"
      :aria-pressed="ui.panel === p.id"
      :title="p.label"
      @click="ui.panel = p.id"
    >
      <AppIcon :name="p.icon" />
    </button>
    <RouterLink
      to="/graph"
      :class="[
        btn,
        route.path === '/graph' ? 'bg-raised text-accent' : 'text-muted hover:text-ink'
      ]"
      aria-label="Graph"
      title="Graph"
    >
      <AppIcon name="graph" />
    </RouterLink>
    <button
      type="button"
      :class="[btn, 'text-muted hover:text-ink']"
      aria-label="Jump to a note"
      title="Jump to a note (Ctrl K)"
      @click="ui.jump = true"
    >
      <AppIcon name="jump" />
    </button>
    <span class="flex-1"></span>
    <button
      type="button"
      :class="[btn, 'text-muted hover:text-ink']"
      :aria-label="`Sign out ${notes.me?.name ?? ''}`"
      :title="`Sign out ${notes.me?.name ?? ''}`"
      @click="bzr.logOut()"
    >
      <AppIcon name="logout" />
    </button>
  </nav>
</template>
