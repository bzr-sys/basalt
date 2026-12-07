<script setup lang="ts">
defineProps<{ size?: number }>()
</script>

<template>
  <!-- Three hexagonal basalt columns, the tallest one's top lit -->
  <svg :width="size ?? 28" :height="size ?? 28" viewBox="-36 -36 72 72" aria-hidden="true">
    <polygon
      points="-35,-14 -29.5,-9 -29.5,35 -35,30"
      fill="#3A3F46"
      stroke="#3A3F46"
      stroke-width=".4"
    />
    <polygon
      points="-29.5,-9 -18.5,-9 -18.5,35 -29.5,35"
      fill="#4A5058"
      stroke="#4A5058"
      stroke-width=".4"
    />
    <polygon
      points="-18.5,-9 -13,-14 -13,30 -18.5,35"
      fill="#5A616A"
      stroke="#5A616A"
      stroke-width=".4"
    />
    <polygon
      points="-35,-14 -29.5,-19 -18.5,-19 -13,-14 -18.5,-9 -29.5,-9"
      fill="#8A9099"
      stroke="#8A9099"
      stroke-width=".4"
    />
    <polygon
      points="-11,-30 -5.5,-25 -5.5,35 -11,30"
      fill="#3A3F46"
      stroke="#3A3F46"
      stroke-width=".4"
    />
    <polygon
      points="-5.5,-25 5.5,-25 5.5,35 -5.5,35"
      fill="#4A5058"
      stroke="#4A5058"
      stroke-width=".4"
    />
    <polygon
      points="5.5,-25 11,-30 11,30 5.5,35"
      fill="#5A616A"
      stroke="#5A616A"
      stroke-width=".4"
    />
    <polygon
      points="-11,-30 -5.5,-35 5.5,-35 11,-30 5.5,-25 -5.5,-25"
      fill="#F08A4B"
      stroke="#F08A4B"
      stroke-width=".4"
    />
    <polygon
      points="13,-20 18.5,-15 18.5,35 13,30"
      fill="#3A3F46"
      stroke="#3A3F46"
      stroke-width=".4"
    />
    <polygon
      points="18.5,-15 29.5,-15 29.5,35 18.5,35"
      fill="#4A5058"
      stroke="#4A5058"
      stroke-width=".4"
    />
    <polygon
      points="29.5,-15 35,-20 35,30 29.5,35"
      fill="#5A616A"
      stroke="#5A616A"
      stroke-width=".4"
    />
    <polygon
      points="13,-20 18.5,-25 29.5,-25 35,-20 29.5,-15 18.5,-15"
      fill="#8A9099"
      stroke="#8A9099"
      stroke-width=".4"
    />
  </svg>
</template>
