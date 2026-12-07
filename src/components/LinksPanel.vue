<script setup lang="ts">
import { computed } from 'vue'
import { linkFirstMention, linksOf, mentions, sameTitle, type Note } from '@/lib'
import { useNotes } from '@/store'
import { noteRoute } from '@/router'

const props = defineProps<{ note: Note }>()
const notes = useNotes()

/** The line in `from` that links here */
function lineLinking(from: Note) {
  const line = from.body
    .split('\n')
    .find((l) => linksOf(l).some((t) => sameTitle(t, props.note.title)))
  return line?.replace(/^[\s#>*-]*(\[[ x]\]\s*)?/, '').trim() ?? ''
}

const backlinks = computed(() => notes.backlinks(props.note))
const outgoing = computed(() =>
  linksOf(props.note.body).map((t) => ({ title: t, note: notes.resolve(props.note, t) }))
)
const unlinked = computed(() =>
  notes.all.filter(
    (n) =>
      n.owner === props.note.owner &&
      n.id !== props.note.id &&
      !backlinks.value.includes(n) &&
      mentions(n.body, props.note.title)
  )
)

function link(n: Note) {
  void notes.save(n, { body: linkFirstMention(n.body, props.note.title) })
}
</script>

<template>
  <div class="flex flex-col gap-6 p-4">
    <section>
      <h2 class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">
        Linked from · {{ backlinks.length }}
      </h2>
      <ul class="flex flex-col gap-2">
        <li v-for="n in backlinks" :key="n.id">
          <RouterLink
            :to="noteRoute(n)"
            class="block rounded-lg bg-raised px-3 py-2 hover:ring-1 hover:ring-accent"
          >
            <span class="block truncate text-sm font-bold">{{ n.title }}</span>
            <span class="line-clamp-2 text-xs break-words text-muted">{{ lineLinking(n) }}</span>
          </RouterLink>
        </li>
        <li v-if="!backlinks.length" class="text-sm text-muted">
          No note links here yet. Write [[{{ note.title }}]] in one.
        </li>
      </ul>
    </section>

    <section>
      <h2 class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">
        Links to · {{ outgoing.length }}
      </h2>
      <ul class="flex flex-wrap gap-2">
        <li v-for="o in outgoing" :key="o.title">
          <RouterLink
            v-if="o.note"
            :to="noteRoute(o.note)"
            class="flex h-8 items-center rounded-full border border-line px-3 text-sm text-accent hover:border-accent"
            >{{ o.title }}</RouterLink
          >
          <span
            v-else
            class="flex h-8 items-center rounded-full border border-dashed border-line px-3 text-sm text-muted"
            :title="`No note “${o.title}” yet`"
            >{{ o.title }}</span
          >
        </li>
        <li v-if="!outgoing.length" class="text-sm text-muted">None.</li>
      </ul>
    </section>

    <section v-if="unlinked.length">
      <h2 class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">
        Mentioned, not linked · {{ unlinked.length }}
      </h2>
      <ul class="flex flex-col gap-2">
        <li v-for="n in unlinked" :key="n.id" class="flex items-center gap-2">
          <RouterLink
            :to="noteRoute(n)"
            class="min-w-0 flex-1 truncate text-sm hover:text-accent"
            >{{ n.title }}</RouterLink
          >
          <button
            v-if="notes.canEdit(n)"
            type="button"
            class="h-8 shrink-0 rounded-md border border-line px-3 text-xs font-bold text-accent hover:border-accent"
            :aria-label="`Link ${note.title} in ${n.title}`"
            @click="link(n)"
          >
            Link
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
