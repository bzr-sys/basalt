<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { keyOf, layout, linksOf, type Note } from '@/lib'
import { useNotes } from '@/store'
import { noteRoute } from '@/router'
import AppIcon from '@/components/AppIcon.vue'
import PhoneBar from '@/components/PhoneBar.vue'

const notes = useNotes()
const router = useRouter()
const owner = ref('')
const hover = ref<string | null>(null)

const shown = computed(() => notes.all.filter((n) => n.owner === owner.value))
const edges = computed(() => {
  const out: [string, string][] = []
  for (const n of shown.value)
    for (const t of linksOf(n.body)) {
      const to = notes.resolve(n, t)
      if (to && to.id !== n.id) out.push([keyOf(n), keyOf(to)])
    }
  return out
})
const degree = computed(() => {
  const d = new Map<string, number>()
  for (const [a, b] of edges.value) {
    d.set(a, (d.get(a) ?? 0) + 1)
    d.set(b, (d.get(b) ?? 0) + 1)
  }
  return d
})
const pos = computed(() => layout(shown.value.map(keyOf), edges.value))
const neighbours = computed(() => {
  const h = hover.value
  const s = new Set<string>()
  if (h)
    for (const [a, b] of edges.value)
      if (a === h) s.add(b)
      else if (b === h) s.add(a)
  return s
})

const radius = (k: string) => 7 + 3 * Math.sqrt(degree.value.get(k) ?? 0)
const hex = (x: number, y: number, r: number) =>
  [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const a = (Math.PI / 3) * i - Math.PI / 2
      return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`
    })
    .join(' ')

const state = (k: string) =>
  !hover.value ? 'idle' : k === hover.value ? 'on' : neighbours.value.has(k) ? 'near' : 'off'
const fill = (k: string) =>
  ({ idle: '#5A616A', on: '#F08A4B', near: '#E6E3DE', off: '#31363C' })[state(k)]

// Pan and zoom
const zoom = ref(1)
const pan = ref({ x: 0, y: 0 })
let drag: { x: number; y: number; px: number; py: number; moved: boolean } | null = null
const svg = ref<SVGSVGElement>()

function down(e: PointerEvent) {
  drag = { x: e.clientX, y: e.clientY, px: pan.value.x, py: pan.value.y, moved: false }
  svg.value?.setPointerCapture(e.pointerId)
}
function moveTo(e: PointerEvent) {
  if (!drag) return
  const dx = e.clientX - drag.x
  const dy = e.clientY - drag.y
  if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
  pan.value = { x: drag.px + dx, y: drag.py + dy }
}
function up() {
  setTimeout(() => (drag = null))
}
function wheel(e: WheelEvent) {
  setZoom(zoom.value * (e.deltaY < 0 ? 1.1 : 1 / 1.1))
}
const setZoom = (z: number) => (zoom.value = Math.min(4, Math.max(0.25, z)))

function open(n: Note) {
  if (drag?.moved) return
  void router.push(noteRoute(n))
}
</script>

<template>
  <div class="flex h-full flex-col">
    <PhoneBar title="Graph" />
    <div class="relative min-h-0 flex-1 overflow-hidden bg-bg">
      <svg
        ref="svg"
        class="h-full w-full touch-none select-none"
        role="img"
        :aria-label="`Graph of ${shown.length} notes and ${edges.length} links`"
        @pointerdown="down"
        @pointermove="moveTo"
        @pointerup="up"
        @pointercancel="up"
        @wheel.prevent="wheel"
      >
        <g
          :style="{
            transform: `translate(calc(50% + ${pan.x}px), calc(50% + ${pan.y}px)) scale(${zoom})`
          }"
        >
          <line
            v-for="([a, b], i) in edges"
            :key="i"
            :x1="pos.get(a)!.x"
            :y1="pos.get(a)!.y"
            :x2="pos.get(b)!.x"
            :y2="pos.get(b)!.y"
            :stroke="hover && (a === hover || b === hover) ? '#F08A4B' : '#31363C'"
            stroke-width="1.5"
          />
          <g
            v-for="n in shown"
            :key="keyOf(n)"
            class="cursor-pointer"
            @pointerenter="hover = keyOf(n)"
            @pointerleave="hover = null"
            @click="open(n)"
          >
            <polygon
              :points="hex(pos.get(keyOf(n))!.x, pos.get(keyOf(n))!.y, radius(keyOf(n)))"
              :fill="fill(keyOf(n))"
            />
            <text
              v-if="zoom >= 0.7 || state(keyOf(n)) !== 'idle'"
              :x="pos.get(keyOf(n))!.x"
              :y="pos.get(keyOf(n))!.y + radius(keyOf(n)) + 14"
              text-anchor="middle"
              font-size="12"
              :fill="state(keyOf(n)) === 'off' ? '#5A616A' : '#C9C6C0'"
              :font-weight="state(keyOf(n)) === 'on' ? 700 : 400"
            >
              {{ n.title.length > 28 ? n.title.slice(0, 27) + '…' : n.title }}
            </text>
          </g>
        </g>
      </svg>

      <p
        v-if="notes.ready && !shown.length"
        class="absolute inset-0 flex items-center justify-center text-muted"
      >
        No notes to show.
      </p>

      <div v-if="notes.sharedOwners.length" class="absolute top-3 left-3">
        <label for="graph-owner" class="sr-only">Whose notes</label>
        <select
          id="graph-owner"
          v-model="owner"
          class="h-10 rounded-lg border border-line bg-raised px-3 text-sm"
        >
          <option value="">My notes</option>
          <option v-for="o in notes.sharedOwners" :key="o" :value="o">
            From {{ notes.ownerNames.get(o) ?? '…' }}
          </option>
        </select>
      </div>
      <div class="absolute right-3 bottom-3 flex flex-col gap-1.5">
        <button
          type="button"
          class="flex size-11 items-center justify-center rounded-lg border border-line bg-raised"
          aria-label="Zoom in"
          @click="setZoom(zoom * 1.25)"
        >
          <AppIcon name="plus" />
        </button>
        <button
          type="button"
          class="flex size-11 items-center justify-center rounded-lg border border-line bg-raised text-xl"
          aria-label="Zoom out"
          @click="setZoom(zoom / 1.25)"
        >
          −
        </button>
      </div>
      <p class="absolute bottom-3 left-3 text-xs text-muted">
        {{ shown.length }} notes · {{ edges.length }} links
      </p>
    </div>
  </div>
</template>
