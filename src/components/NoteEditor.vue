<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { folderLabel, fuzzyScore, unescapeWikiLinks, type Note } from '@/lib'
import { useNotes } from '@/store'
import { useUi } from '@/ui'
import { noteRoute } from '@/router'
import { Wiki, wikiKey, type Suggest } from '@/wiki'

const props = defineProps<{ note: Note; editable: boolean }>()
const notes = useNotes()
const ui = useUi()
const router = useRouter()

const suggest = ref<Suggest | null>(null)
const dismissedAt = ref(-1)
const pick = ref(0)
const options = computed(() => {
  const s = suggest.value
  if (!s || s.from === dismissedAt.value) return []
  return notes.all
    .filter((n) => n.owner === props.note.owner && n.id !== props.note.id)
    .map((n) => ({ n, score: fuzzyScore(s.query, n.title) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => a.score - b.score || a.n.title.localeCompare(b.n.title))
    .slice(0, 6)
    .map((x) => x.n)
})
const showSuggest = computed(() => !!suggest.value && suggest.value.from !== dismissedAt.value)

async function open(target: string) {
  const found = notes.resolve(props.note, target)
  if (found) return router.push(noteRoute(found))
  if (!notes.canCreateIn(props.note.owner, props.note.folder)) return
  await flush()
  const made = await notes.create(props.note.owner, props.note.folder, target)
  await router.push(noteRoute(made))
}

function choose(title: string) {
  const s = suggest.value
  const ed = editor.value
  if (!s || !ed) return
  const after = ed.state.doc.textBetween(s.to, Math.min(s.to + 2, ed.state.doc.content.size))
  ed.chain()
    .focus()
    .command(({ tr }) => {
      tr.insertText(`${title}]]`, s.from, after === ']]' ? s.to + 2 : s.to)
      return true
    })
    .run()
}

function onKey(key: string) {
  if (!showSuggest.value) return false
  const count = options.value.length
  if (key === 'Escape') dismissedAt.value = suggest.value!.from
  else if (key === 'ArrowDown' && count) pick.value = (pick.value + 1) % count
  else if (key === 'ArrowUp' && count) pick.value = (pick.value + count - 1) % count
  else if ((key === 'Enter' || key === 'Tab') && count) choose(options.value[pick.value]!.title)
  else return false
  return true
}

let sent = props.note.body
let timer: ReturnType<typeof setTimeout> | undefined
let pending: string | null = null

async function flush() {
  clearTimeout(timer)
  if (pending === null) return
  const body = pending
  pending = null
  sent = body
  await notes.save(props.note, { body })
}

const editor = useEditor({
  extensions: [
    StarterKit.configure({ link: { openOnClick: false } }),
    Markdown,
    TaskList,
    TaskItem.configure({ nested: true }),
    Wiki.configure({
      exists: (t) => !!notes.resolve(props.note, t),
      open: (t) => void open(t),
      tag: (t) => ui.searchFor('#' + t),
      suggest: (s) => {
        if (s?.query !== suggest.value?.query) pick.value = 0
        suggest.value = s
      },
      key: onKey
    })
  ],
  content: props.note.body,
  contentType: 'markdown',
  editable: props.editable,
  editorProps: {
    attributes: { class: 'note-text', 'aria-label': 'Note text', 'aria-multiline': 'true' }
  },
  onUpdate: ({ editor }) => {
    pending = unescapeWikiLinks(editor.getMarkdown()).trimEnd()
    clearTimeout(timer)
    timer = setTimeout(() => void flush().catch(console.error), 500)
  },
  onBlur: () => void flush().catch(console.error)
})

// Someone else changed it (another device, a contact): show theirs unless typing here
watch(
  () => props.note.body,
  (body) => {
    const ed = editor.value
    if (!ed || body === sent || ed.isFocused || pending !== null) return
    sent = body
    ed.commands.setContent(body, { contentType: 'markdown', emitUpdate: false })
  }
)

// Links light up or dim as notes come and go
watch(
  () => notes.all.map((n) => n.owner + n.title).join('\n'),
  () => editor.value?.view.dispatch(editor.value.state.tr.setMeta(wikiKey, true))
)

onBeforeUnmount(() => void flush().catch(console.error))
defineExpose({ flush })
</script>

<template>
  <div class="relative">
    <EditorContent :editor="editor" />
    <div
      v-if="showSuggest"
      class="fixed z-40 w-72 max-w-[calc(100vw-24px)] overflow-hidden rounded-lg border border-line bg-raised shadow-2xl"
      :style="{
        left: `min(${suggest!.left}px, calc(100vw - 300px))`,
        top: `${suggest!.top + 6}px`
      }"
      role="listbox"
      aria-label="Link to"
    >
      <button
        v-for="(n, i) in options"
        :key="n.id"
        type="button"
        role="option"
        :aria-selected="i === pick"
        class="flex w-full flex-col items-start px-3 py-2 text-left"
        :class="i === pick ? 'bg-accent-soft' : ''"
        @mousedown.prevent="choose(n.title)"
      >
        <span class="truncate text-sm font-semibold" :class="i === pick ? 'text-accent-ink' : ''">{{
          n.title
        }}</span>
        <span v-if="n.folder" class="truncate text-xs text-muted">{{ folderLabel(n.folder) }}</span>
      </button>
      <p v-if="!options.length" class="px-3 py-2 text-sm text-muted">
        {{
          suggest!.query
            ? `No note “${suggest!.query}” yet. Open the link to start it.`
            : 'Type a title'
        }}
      </p>
    </div>
  </div>
</template>
