<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { PermissionType, type Link, type Permission } from '@bzr/bazaar'
import { bzr } from '@/bazaar'
import { folderLabel, type Note } from '@/lib'
import { shareTargetOf, useNotes, type ShareTarget } from '@/store'
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps<{ note: Note }>()
const emit = defineEmits<{ close: [] }>()
const notes = useNotes()

const scope = ref<'note' | 'folder'>('note')
const person = ref('')
const edit = ref(false)
const busy = ref(false)
const error = ref('')
const loaded = ref(false)
const names = reactive(new Map<string, string>())
const allLinks = ref<Link[]>([])
const linkEdit = ref(false)
const copied = ref('')
const manual = ref('')

const target = computed<ShareTarget>(() =>
  scope.value === 'folder'
    ? { kind: 'folder', folder: props.note.folder }
    : { kind: 'note', id: props.note.id }
)
const same = (a: ShareTarget | null, b: ShareTarget) =>
  !!a &&
  (a.kind === 'note'
    ? b.kind === 'note' && a.id === b.id
    : b.kind === 'folder' && a.folder === b.folder)
const current = computed(() =>
  notes.shares.filter(
    (p): p is Permission & { granteeId: string } =>
      'granteeId' in p && same(shareTargetOf(p), target.value)
  )
)
const links = computed(() =>
  allLinks.value.filter((l) => same(shareTargetOf(l.permission), target.value))
)
const people = computed(() =>
  notes.contacts
    .filter((c) => !current.value.some((p) => p.granteeId === c.user.id))
    .sort((a, b) => a.user.name.localeCompare(b.user.name))
)

function nameOf(id: string) {
  const c = notes.contacts.find((x) => x.user.id === id)
  if (c) return c.user.name
  if (!names.has(id)) {
    names.set(id, '…')
    bzr.social
      .getUser({ userId: id })
      .then((u) => names.set(id, u.name))
      .catch(() => names.set(id, 'Someone'))
  }
  return names.get(id)!
}

async function run(f: () => Promise<unknown>) {
  busy.value = true
  error.value = ''
  try {
    await f()
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    busy.value = false
  }
}

const load = () =>
  run(async () => {
    ;[allLinks.value] = await Promise.all([notes.listLinks(), notes.loadSharing()])
  }).then(() => (loaded.value = true))
onMounted(async () => {
  await load()
  // Open on what is already shared: the folder, if only it is
  const targets = notes.shares.map(shareTargetOf)
  const folder: ShareTarget = { kind: 'folder', folder: props.note.folder }
  if (props.note.folder && targets.some((t) => same(t, folder)) && !current.value.length)
    scope.value = 'folder'
})

function share() {
  if (!person.value) return
  void run(async () => {
    await notes.share(props.note, target.value, person.value, edit.value)
    person.value = ''
  })
}

function newLink() {
  void run(async () => {
    await notes.createLink(props.note, target.value, linkEdit.value)
    allLinks.value = await notes.listLinks()
  })
}

function revoke(link: Link) {
  void run(async () => {
    await notes.deleteLink(link.id)
    allLinks.value = await notes.listLinks()
  })
}

async function copy(link: Link) {
  manual.value = ''
  try {
    await navigator.clipboard.writeText(link.url)
    copied.value = link.id
    setTimeout(() => (copied.value = ''), 2000)
  } catch {
    manual.value = link.url
  }
}

function findPeople() {
  bzr.social.openPopup(null, () => void load())
}
</script>

<template>
  <div class="fixed inset-0 z-40 flex items-end justify-center md:items-center">
    <div class="absolute inset-0 bg-black/60" @click="emit('close')"></div>
    <section
      class="relative flex max-h-[90%] w-full flex-col gap-5 overflow-y-auto rounded-t-2xl border border-line bg-panel p-5 md:max-w-md md:rounded-2xl"
      role="dialog"
      aria-labelledby="share-title"
    >
      <div class="flex items-center gap-2">
        <h2 id="share-title" class="flex-1 text-lg font-extrabold">Share</h2>
        <button
          type="button"
          class="-mr-2 flex size-11 items-center justify-center text-muted"
          aria-label="Close"
          @click="emit('close')"
        >
          <AppIcon name="close" />
        </button>
      </div>

      <fieldset v-if="note.folder" class="flex min-w-0 flex-col gap-2">
        <legend class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">What</legend>
        <label
          class="flex min-h-11 items-center gap-3 rounded-lg border border-line px-3"
          :class="scope === 'note' ? 'border-accent' : ''"
        >
          <input v-model="scope" type="radio" value="note" class="accent-accent" />
          <span class="min-w-0 py-2 break-words">Just “{{ note.title }}”</span>
        </label>
        <label
          class="flex min-h-11 items-center gap-3 rounded-lg border border-line px-3"
          :class="scope === 'folder' ? 'border-accent' : ''"
        >
          <input v-model="scope" type="radio" value="folder" class="accent-accent" />
          <span class="min-w-0 py-2 break-words"
            >Folder {{ folderLabel(note.folder) }}, with everything in it</span
          >
        </label>
      </fieldset>
      <p v-else class="text-sm text-muted">“{{ note.title }}”</p>

      <section>
        <h3 class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">Shared with</h3>
        <ul class="flex flex-col gap-1">
          <li v-for="p in current" :key="p.id" class="flex min-h-11 items-center gap-3">
            <span class="min-w-0 flex-1 truncate">{{ nameOf(p.granteeId) }}</span>
            <span class="text-sm text-muted">{{
              p.types.includes(PermissionType.UPDATE) ? 'can edit' : 'can read'
            }}</span>
            <button
              type="button"
              class="h-9 rounded-md px-2 text-sm text-danger hover:bg-raised"
              :disabled="busy"
              :aria-label="`Stop sharing with ${nameOf(p.granteeId)}`"
              @click="run(() => notes.unshare(p.id))"
            >
              Remove
            </button>
          </li>
          <li v-if="loaded && !current.length" class="text-sm text-muted">
            Nobody yet. Only you can see it.
          </li>
        </ul>
      </section>

      <form class="flex flex-col gap-2" @submit.prevent="share">
        <h3 class="text-xs font-bold tracking-wider text-muted uppercase">Add someone</h3>
        <template v-if="people.length">
          <label for="person" class="sr-only">Person</label>
          <select
            id="person"
            v-model="person"
            class="h-11 rounded-lg border border-line bg-bg px-3"
          >
            <option value="" disabled>Choose a contact</option>
            <option v-for="c in people" :key="c.id" :value="c.user.id">{{ c.user.name }}</option>
          </select>
          <div class="flex gap-2">
            <label for="access" class="sr-only">Access</label>
            <select
              id="access"
              v-model="edit"
              class="h-11 flex-1 rounded-lg border border-line bg-bg px-3"
            >
              <option :value="false">Can read</option>
              <option :value="true">Can edit</option>
            </select>
            <button
              type="submit"
              class="h-11 rounded-lg bg-accent px-5 font-bold text-bg disabled:opacity-50"
              :disabled="busy || !person"
            >
              Share
            </button>
          </div>
        </template>
        <p v-else-if="loaded" class="text-sm text-muted">No contacts left to add.</p>
        <button type="button" class="self-start text-sm font-bold text-accent" @click="findPeople">
          Find people on Bazaar
        </button>
      </form>

      <section class="flex flex-col gap-2">
        <h3 class="text-xs font-bold tracking-wider text-muted uppercase">Share a link</h3>
        <p class="text-sm text-muted">
          For people who aren’t your contacts yet. Anyone signed in to Bazaar who opens it gets
          access.
        </p>
        <ul v-if="links.length" class="flex flex-col gap-1">
          <li v-for="l in links" :key="l.id" class="flex min-h-11 flex-wrap items-center gap-x-3">
            <span class="min-w-0 flex-1 text-sm"
              >{{ l.permission.types.includes(PermissionType.UPDATE) ? 'Can edit' : 'Can read' }} ·
              {{ l.users.length }} of {{ l.limit }} used</span
            >
            <button
              type="button"
              class="h-9 rounded-md px-2 text-sm font-bold text-accent hover:bg-raised"
              @click="copy(l)"
            >
              {{ copied === l.id ? 'Copied' : 'Copy' }}
            </button>
            <button
              type="button"
              class="h-9 rounded-md px-2 text-sm text-danger hover:bg-raised"
              :disabled="busy"
              @click="revoke(l)"
            >
              Revoke
            </button>
          </li>
        </ul>
        <input
          v-if="manual"
          :value="manual"
          readonly
          class="h-11 rounded-lg border border-line bg-bg px-3 text-sm"
          aria-label="Link, copy it from here"
          @focus="($event.target as HTMLInputElement).select()"
        />
        <div class="flex gap-2">
          <label for="link-access" class="sr-only">Access for the link</label>
          <select
            id="link-access"
            v-model="linkEdit"
            class="h-11 flex-1 rounded-lg border border-line bg-bg px-3"
          >
            <option :value="false">Can read</option>
            <option :value="true">Can edit</option>
          </select>
          <button
            type="button"
            class="h-11 rounded-lg border border-line px-5 font-bold disabled:opacity-50"
            :disabled="busy"
            @click="newLink"
          >
            Create link
          </button>
        </div>
      </section>

      <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
      <p class="text-xs text-muted">
        The notes stay in your account. Remove someone and their access ends at once. Edits made at
        the same time by two people: the last save wins.
      </p>
    </section>
  </div>
</template>
