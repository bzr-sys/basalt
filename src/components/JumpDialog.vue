<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { folderLabel, fuzzyScore, sameTitle } from '@/lib'
import { useNotes } from '@/store'
import { useUi } from '@/ui'
import { noteRoute } from '@/router'

const notes = useNotes()
const ui = useUi()
const router = useRouter()
const q = ref('')
const pick = ref(0)
const input = ref<HTMLInputElement>()

const matches = computed(() =>
  notes.all
    .map((n) => ({ n, score: fuzzyScore(q.value, n.title) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => a.score - b.score || b.n.updated.localeCompare(a.n.updated))
    .slice(0, 8)
    .map((x) => x.n)
)
const canCreate = computed(
  () => q.value.trim() !== '' && !notes.mine.some((n) => sameTitle(n.title, q.value))
)
const count = computed(() => matches.value.length + (canCreate.value ? 1 : 0))

watch(q, () => (pick.value = 0))
onMounted(() => nextTick(() => input.value?.focus()))

async function go(i: number) {
  const n = matches.value[i]
  ui.jump = false
  if (n) return router.push(noteRoute(n))
  if (canCreate.value) return router.push(noteRoute(await notes.create('', '', q.value)))
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') ui.jump = false
  else if (e.key === 'ArrowDown' && count.value) pick.value = (pick.value + 1) % count.value
  else if (e.key === 'ArrowUp' && count.value)
    pick.value = (pick.value + count.value - 1) % count.value
  else if (e.key === 'Enter') void go(pick.value)
  else return
  e.preventDefault()
}

function owner(n: { owner: string; folder: string }) {
  return n.owner ? `from ${notes.ownerNames.get(n.owner) ?? '…'}` : folderLabel(n.folder)
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-start justify-center px-3 pt-3 md:pt-[12vh]">
    <div class="absolute inset-0 bg-black/60" @click="ui.jump = false"></div>
    <div
      class="relative w-full max-w-xl overflow-hidden rounded-xl border border-line bg-raised shadow-2xl"
      role="dialog"
      aria-label="Jump to a note"
    >
      <label for="jump" class="sr-only">Jump to a note</label>
      <input
        id="jump"
        ref="input"
        v-model="q"
        class="h-14 w-full border-b border-line bg-transparent px-4 text-base outline-none"
        placeholder="Jump to a note"
        autocomplete="off"
        role="combobox"
        aria-controls="jump-list"
        :aria-activedescendant="count ? `jump-${pick}` : undefined"
        @keydown="onKey"
      />
      <ul id="jump-list" role="listbox" class="max-h-[60vh] overflow-y-auto p-1.5">
        <li
          v-for="(n, i) in matches"
          :id="`jump-${i}`"
          :key="n.owner + n.id"
          role="option"
          :aria-selected="i === pick"
          class="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3"
          :class="i === pick ? 'bg-accent-soft' : ''"
          @mousemove="pick = i"
          @click="go(i)"
        >
          <span
            class="min-w-0 flex-1 truncate font-semibold"
            :class="i === pick ? 'text-accent-ink' : ''"
            >{{ n.title }}</span
          >
          <span class="max-w-[45%] shrink-0 truncate text-sm text-muted">{{ owner(n) }}</span>
        </li>
        <li
          v-if="canCreate"
          :id="`jump-${matches.length}`"
          role="option"
          :aria-selected="pick === matches.length"
          class="flex min-h-12 cursor-pointer items-center rounded-lg px-3 font-bold text-accent"
          :class="pick === matches.length ? 'bg-accent-soft' : ''"
          @mousemove="pick = matches.length"
          @click="go(matches.length)"
        >
          <span class="truncate">+ New note “{{ q.trim() }}”</span>
        </li>
        <li v-if="!count" class="px-3 py-3 text-sm text-muted">No notes yet.</li>
      </ul>
      <p class="hidden gap-4 border-t border-line px-4 py-2 text-xs text-muted md:flex">
        <span>↑↓ choose</span><span>↵ open</span><span>esc close</span>
      </p>
    </div>
  </div>
</template>
