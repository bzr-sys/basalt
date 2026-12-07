<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { buildTree, cleanFolder, search } from '@/lib'
import { useNotes } from '@/store'
import { useUi, type Panel } from '@/ui'
import { noteRoute } from '@/router'
import { bzr } from '@/bazaar'
import AppIcon from '@/components/AppIcon.vue'
import LogoMark from '@/components/LogoMark.vue'
import TreeFolder from '@/components/TreeFolder.vue'

defineProps<{ phone?: boolean }>()

const notes = useNotes()
const ui = useUi()
const route = useRoute()
const router = useRouter()

const myTree = computed(() => buildTree(notes.mine))
const sharedTrees = computed(() =>
  notes.sharedOwners.map((owner) => ({
    owner,
    name: notes.ownerNames.get(owner) ?? '…',
    tree: buildTree(notes.all.filter((n) => n.owner === owner))
  }))
)
const hits = computed(() => search(notes.all, ui.query))

/** New notes go next to the open one */
const currentFolder = computed(() => {
  const id = route.params.id as string | undefined
  return id && !route.params.owner ? (notes.get('', id)?.folder ?? '') : ''
})

async function add(owner: string, folder: string) {
  const n = await notes.create(owner, folder, 'Untitled')
  await router.push(noteRoute(n))
}

async function addFolder() {
  const name = window.prompt('New folder (use / for one inside another)', currentFolder.value)
  if (name === null || !cleanFolder(name)) return
  await add('', cleanFolder(name))
}

const tabs: { id: Panel; label: string; icon: 'notes' | 'search' | 'tag' }[] = [
  { id: 'notes', label: 'Notes', icon: 'notes' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'tags', label: 'Tags', icon: 'tag' }
]
</script>

<template>
  <aside
    class="flex h-full flex-col bg-panel"
    :aria-label="tabs.find((t) => t.id === ui.panel)!.label"
  >
    <div v-if="phone" class="flex items-center gap-2 border-b border-line px-3 pt-3 pb-2">
      <LogoMark :size="26" />
      <span class="flex-1 text-lg font-extrabold">basalt</span>
      <button
        type="button"
        class="flex size-11 items-center justify-center text-muted"
        aria-label="Close"
        @click="ui.drawer = false"
      >
        <AppIcon name="close" />
      </button>
    </div>
    <nav v-if="phone" class="flex gap-1 border-b border-line px-2 py-2" aria-label="Panels">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        class="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold"
        :class="ui.panel === t.id ? 'bg-raised text-accent' : 'text-muted'"
        :aria-pressed="ui.panel === t.id"
        @click="ui.panel = t.id"
      >
        <AppIcon :name="t.icon" :size="18" />{{ t.label }}
      </button>
      <RouterLink
        to="/graph"
        class="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold text-muted"
      >
        <AppIcon name="graph" :size="18" />Graph
      </RouterLink>
    </nav>

    <template v-if="ui.panel === 'notes'">
      <div class="flex items-center gap-1 px-3 pt-3 pb-1">
        <h2 class="flex-1 text-xs font-bold tracking-wider text-muted uppercase">My notes</h2>
        <button
          type="button"
          class="flex size-9 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink"
          aria-label="New note"
          title="New note"
          @click="add('', currentFolder)"
        >
          <AppIcon name="plus" :size="18" />
        </button>
        <button
          type="button"
          class="flex size-9 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink"
          aria-label="New folder"
          title="New folder"
          @click="addFolder"
        >
          <AppIcon name="folder" :size="18" />
        </button>
      </div>
      <div class="flex-1 overflow-y-auto px-2 pb-4">
        <TreeFolder :folder="myTree" :depth="0" :can-add="() => true" @add="(p) => add('', p)" />
        <p v-if="notes.ready && !notes.mine.length" class="px-2 py-2 text-sm text-muted">
          No notes yet.
        </p>
        <section v-for="s in sharedTrees" :key="s.owner" class="mt-5">
          <h2
            class="flex items-center gap-1.5 px-2 pb-1 text-xs font-bold tracking-wider text-muted uppercase"
          >
            <AppIcon name="people" :size="14" />From {{ s.name }}
          </h2>
          <TreeFolder
            :folder="s.tree"
            :depth="0"
            :can-add="(p) => notes.canCreateIn(s.owner, p)"
            @add="(p) => add(s.owner, p)"
          />
        </section>
      </div>
    </template>

    <template v-else-if="ui.panel === 'search'">
      <div class="p-3">
        <label for="search" class="sr-only">Search all notes</label>
        <input
          id="search"
          v-model="ui.query"
          type="search"
          placeholder="Search all notes"
          class="h-11 w-full rounded-lg border border-line bg-bg px-3 text-base outline-none focus:border-accent"
        />
      </div>
      <p v-if="ui.query.trim()" class="px-4 pb-2 text-xs text-muted">
        {{ hits.length }} {{ hits.length === 1 ? 'note' : 'notes' }}
      </p>
      <ul class="flex-1 overflow-y-auto px-2 pb-4">
        <li v-for="h in hits" :key="h.note.owner + h.note.id">
          <RouterLink :to="noteRoute(h.note)" class="block rounded-md px-2 py-2 hover:bg-raised">
            <span class="block truncate text-sm font-semibold">{{ h.note.title }}</span>
            <span class="line-clamp-2 text-xs break-words text-muted"
              >{{ h.before
              }}<mark class="rounded bg-accent-soft text-accent-ink">{{ h.match }}</mark
              >{{ h.after }}</span
            >
          </RouterLink>
        </li>
      </ul>
    </template>

    <template v-else>
      <h2 class="px-4 pt-4 pb-2 text-xs font-bold tracking-wider text-muted uppercase">Tags</h2>
      <ul class="flex flex-1 flex-wrap content-start gap-2 overflow-y-auto px-3 pb-4">
        <li v-for="[tag, count] in notes.tagCounts" :key="tag">
          <button
            type="button"
            class="flex h-9 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-sm text-accent-ink"
            @click="ui.searchFor('#' + tag)"
          >
            #{{ tag }} <span class="text-xs text-muted">{{ count }}</span>
          </button>
        </li>
        <li v-if="!notes.tagCounts.length" class="px-1 text-sm text-muted">
          Write #words in a note to tag it.
        </li>
      </ul>
    </template>

    <div v-if="phone" class="border-t border-line p-2">
      <button
        type="button"
        class="flex h-11 w-full items-center gap-2 rounded-lg px-3 text-sm text-muted"
        @click="bzr.logOut()"
      >
        <AppIcon name="logout" :size="18" />Sign out {{ notes.me?.name }}
      </button>
    </div>
  </aside>
</template>
