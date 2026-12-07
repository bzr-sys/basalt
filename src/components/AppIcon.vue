<script setup lang="ts">
const paths = {
  notes: 'M4 6.5h6l2 2h8v9.5H4z',
  search: 'M10.5 16a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM20 20l-5.5-5.5',
  tag: 'M4 12V4h8l8 8-8 8zM8.5 8.5h.01',
  graph:
    'M6 6l6 6M12 12l6-4M12 12l-2 7M6 6a2 2 0 1 0 0 .01M18 8a2 2 0 1 0 0 .01M10 19a2 2 0 1 0 0 .01',
  jump: 'M13 4l-7 9h6l-1 7 7-9h-6z',
  share: 'M12 4v11M7 9l5-5 5 5M5 14v6h14v-6',
  plus: 'M12 5v14M5 12h14',
  folder: 'M4 6.5h6l2 2h8v9.5H4zM12 11v5M9.5 13.5h5',
  menu: 'M4 7h16M4 12h16M4 17h10',
  close: 'M6 6l12 12M18 6L6 18',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13',
  people:
    'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .8 3 3 3 6',
  chevron: 'M9 6l6 6-6 6',
  back: 'M15 6l-6 6 6 6',
  links:
    'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10'
} as const

defineProps<{ name: keyof typeof paths; size?: number }>()
</script>

<template>
  <svg
    :width="size ?? 20"
    :height="size ?? 20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name]" />
  </svg>
</template>
