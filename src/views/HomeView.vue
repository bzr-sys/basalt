<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useNotes } from '@/store'
import { useUi } from '@/ui'
import { folderLabel } from '@/lib'
import { noteRoute } from '@/router'
import PhoneBar from '@/components/PhoneBar.vue'

const notes = useNotes()
const ui = useUi()
const router = useRouter()

const recent = computed(() =>
  [...notes.all].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 8)
)

async function first() {
  const n = await notes.create(
    '',
    '',
    'Welcome',
    'Link notes with [[Ideas]]. Tag them with #start.'
  )
  await router.push(noteRoute(n))
}
</script>

<template>
  <div class="flex h-full flex-col">
    <PhoneBar title="basalt" />
    <div class="flex-1 overflow-y-auto px-5 py-8 md:px-12 md:py-14">
      <div class="mx-auto flex max-w-xl flex-col gap-6">
        <p v-if="!notes.ready" class="text-muted">Loading notes…</p>
        <template v-else-if="!notes.all.length">
          <h1 class="text-2xl font-extrabold">Start your notes</h1>
          <p class="text-muted">
            Your notes stay in your Bazaar account and show up on every device you sign in on.
          </p>
          <button
            type="button"
            class="h-12 self-start rounded-lg bg-accent px-6 font-bold text-bg hover:brightness-110"
            @click="first"
          >
            Write the first note
          </button>
        </template>
        <template v-else>
          <h1 class="text-2xl font-extrabold">Recently changed</h1>
          <ul class="flex flex-col">
            <li v-for="n in recent" :key="n.owner + n.id">
              <RouterLink
                :to="noteRoute(n)"
                class="flex min-h-12 items-center gap-3 border-b border-line py-2 hover:text-accent"
              >
                <span class="flex-1 truncate font-semibold">{{ n.title }}</span>
                <span class="shrink-0 truncate text-sm text-muted">{{
                  n.owner ? `from ${notes.ownerNames.get(n.owner) ?? '…'}` : folderLabel(n.folder)
                }}</span>
              </RouterLink>
            </li>
          </ul>
          <button
            type="button"
            class="hidden h-11 items-center gap-3 self-start rounded-lg border border-line px-4 text-muted hover:text-ink md:flex"
            @click="ui.jump = true"
          >
            Jump to a note <kbd class="font-mono text-xs">Ctrl K</kbd>
          </button>
        </template>
      </div>
    </div>
  </div>
</template>
