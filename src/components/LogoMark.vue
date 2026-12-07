<script setup lang="ts">
defineProps<{ size?: number }>()
</script>

<template>
  <!-- Three hexagonal column tops, the tallest lit -->
  <svg :width="size ?? 28" :height="size ?? 28" viewBox="0 0 44 44" aria-hidden="true">
    <polygon points="4,14 9,11 14,14 14,40 4,40" fill="#3A3F46" />
    <polygon points="17,7 22,4 27,7 27,40 17,40" fill="#F08A4B" />
    <polygon points="30,11 35,8 40,11 40,40 30,40" fill="#5A616A" />
  </svg>
</template>
