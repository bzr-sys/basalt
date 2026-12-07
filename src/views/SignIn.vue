<script setup lang="ts">
import { bzr } from '@/bazaar'
import LogoMark from '@/components/LogoMark.vue'
</script>

<template>
  <main class="flex min-h-full items-center justify-center px-6 py-12">
    <div class="flex max-w-md flex-col items-start gap-6">
      <div class="flex items-center gap-3">
        <LogoMark :size="48" />
        <span class="text-4xl font-extrabold tracking-tight">basalt</span>
      </div>
      <h1 class="text-2xl leading-snug font-bold">Linked notes that live in your own account.</h1>
      <ul class="flex flex-col gap-2 text-muted">
        <li>Write in markdown, link notes with [[double brackets]].</li>
        <li>See what links back, tag with #words, find anything fast.</li>
        <li>Same notes on every device. Share a note or a folder with people you know.</li>
      </ul>
      <button
        type="button"
        class="h-12 rounded-lg bg-accent px-6 font-bold text-bg hover:brightness-110"
        @click="bzr.login()"
      >
        Sign in with Bazaar
      </button>
    </div>
  </main>
</template>
