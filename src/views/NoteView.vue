<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { cleanFolder, folderLabel, keyOf } from '@/lib'
import { useNotes } from '@/store'
import { useUi } from '@/ui'
import AppIcon from '@/components/AppIcon.vue'
import PhoneBar from '@/components/PhoneBar.vue'
import NoteEditor from '@/components/NoteEditor.vue'
import LinksPanel from '@/components/LinksPanel.vue'
import ShareDialog from '@/components/ShareDialog.vue'

const props = defineProps<{ id: string; owner?: string }>()
const notes = useNotes()
const ui = useUi()
const router = useRouter()

const note = computed(() => notes.get(props.owner ?? '', props.id))
const editable = computed(() => !!note.value && notes.canEdit(note.value))
const mine = computed(() => note.value?.owner === '')
const linkCount = computed(() => (note.value ? notes.backlinks(note.value).length : 0))
const sheet = ref(false)

const title = ref('')
watch(
  () => note.value?.title,
  (t) => (title.value = t ?? ''),
  { immediate: true }
)
watch(
  () => props.id,
  () => (sheet.value = false)
)

async function rename() {
  if (!note.value || title.value === note.value.title) return
  title.value = await notes.rename(note.value, title.value)
}

async function move() {
  if (!note.value) return
  const to = window.prompt(
    'Move to folder (empty for the top level)',
    folderLabel(note.value.folder)
  )
  if (to === null) return
  await notes.save(note.value, { folder: cleanFolder(to) })
}

async function remove() {
  if (!note.value || !window.confirm(`Delete “${note.value.title}”? This can't be undone.`)) return
  await notes.remove(note.value)
  await router.replace('/')
}

const where = computed(() => {
  const n = note.value
  if (!n) return ''
  const owner = n.owner ? `${notes.ownerNames.get(n.owner) ?? '…'} / ` : ''
  return owner + folderLabel(n.folder)
})
const iconBtn =
  'flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink'
</script>

<template>
  <div class="flex h-full flex-col">
    <PhoneBar :title="note?.title ?? 'basalt'">
      <button
        v-if="note"
        type="button"
        class="h-8 shrink-0 rounded-full border border-line px-3 text-xs font-bold text-accent"
        :aria-label="`${linkCount} notes link here`"
        @click="sheet = true"
      >
        {{ linkCount }} {{ linkCount === 1 ? 'link' : 'links' }}
      </button>
      <button
        v-if="note && mine"
        type="button"
        :class="iconBtn"
        aria-label="Share"
        @click="ui.sharing = true"
      >
        <AppIcon name="share" />
      </button>
    </PhoneBar>

    <p v-if="!notes.ready" class="p-8 text-muted">Loading…</p>
    <div v-else-if="!note" class="flex flex-col items-start gap-3 p-8">
      <p class="text-muted">This note is gone, or no longer shared with you.</p>
      <RouterLink to="/" class="font-bold text-accent">Back to your notes</RouterLink>
    </div>

    <div v-else class="flex min-h-0 flex-1">
      <div class="flex min-w-0 flex-1 flex-col">
        <div class="hidden h-12 shrink-0 items-center gap-2 border-b border-line px-4 md:flex">
          <button
            v-if="mine"
            type="button"
            class="min-w-0 truncate rounded px-1 text-sm text-muted hover:text-ink"
            title="Move to another folder"
            @click="move"
          >
            {{ where || 'Top level' }}
          </button>
          <span v-else class="min-w-0 truncate text-sm text-muted">{{ where }}</span>
          <span class="flex-1"></span>
          <button
            type="button"
            class="h-8 shrink-0 rounded-full border border-line px-3 text-xs font-bold text-accent xl:hidden"
            @click="sheet = true"
          >
            {{ linkCount }} {{ linkCount === 1 ? 'link' : 'links' }}
          </button>
          <button
            v-if="mine"
            type="button"
            class="flex h-9 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold hover:border-accent"
            @click="ui.sharing = true"
          >
            <AppIcon name="share" :size="16" />Share
          </button>
          <button
            v-if="mine"
            type="button"
            :class="iconBtn"
            aria-label="Delete note"
            title="Delete note"
            @click="remove"
          >
            <AppIcon name="trash" :size="18" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto">
          <article class="mx-auto max-w-2xl px-5 pt-6 pb-24 md:px-10 md:pt-10">
            <p v-if="where" class="mb-1 truncate text-sm text-muted md:hidden">
              <button v-if="mine" type="button" class="truncate" @click="move">{{ where }}</button>
              <span v-else>{{ where }}</span>
            </p>
            <label for="title" class="sr-only">Title</label>
            <input
              id="title"
              v-model="title"
              :readonly="!editable"
              class="mb-4 w-full bg-transparent text-3xl leading-tight font-extrabold outline-none md:text-4xl"
              @keydown.enter="($event.target as HTMLInputElement).blur()"
              @blur="rename"
            />
            <p v-if="!editable" class="mb-4 text-sm text-muted">
              Shared with you to read. {{ notes.ownerNames.get(note.owner) ?? 'The owner' }} can
              change it.
            </p>
            <NoteEditor :key="keyOf(note)" :note="note" :editable="editable" />
            <div v-if="mine" class="mt-10 flex gap-2 md:hidden">
              <button
                type="button"
                class="h-11 rounded-lg border border-line px-4 text-sm text-muted"
                @click="move"
              >
                Move
              </button>
              <button
                type="button"
                class="h-11 rounded-lg border border-line px-4 text-sm text-danger"
                @click="remove"
              >
                Delete
              </button>
            </div>
          </article>
        </div>
      </div>

      <aside
        class="hidden w-80 shrink-0 overflow-y-auto border-l border-line bg-panel xl:block"
        aria-label="Links"
      >
        <LinksPanel :note="note" />
      </aside>
    </div>

    <div v-if="sheet && note" class="fixed inset-0 z-30 xl:hidden">
      <div class="absolute inset-0 bg-black/60" @click="sheet = false"></div>
      <section
        class="absolute inset-x-0 bottom-0 max-h-[75%] overflow-y-auto rounded-t-2xl border-t border-line bg-panel md:inset-x-auto md:top-0 md:right-0 md:bottom-0 md:max-h-none md:w-96 md:rounded-none"
        role="dialog"
        aria-label="Links"
      >
        <div class="flex items-center justify-between px-4 pt-3">
          <span class="text-sm font-bold">Links · {{ note.title }}</span>
          <button type="button" :class="iconBtn" aria-label="Close" @click="sheet = false">
            <AppIcon name="close" />
          </button>
        </div>
        <LinksPanel :note="note" />
      </section>
    </div>

    <ShareDialog v-if="ui.sharing && note && mine" :note="note" @close="ui.sharing = false" />
  </div>
</template>
