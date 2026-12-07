<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { bzr } from '@/bazaar'
import { useNotes } from '@/store'
import { useUi } from '@/ui'
import AppRail from '@/components/AppRail.vue'
import SidePanel from '@/components/SidePanel.vue'
import JumpDialog from '@/components/JumpDialog.vue'
import SignIn from '@/views/SignIn.vue'

const notes = useNotes()
const ui = useUi()
const route = useRoute()
const loggedIn = ref(bzr.isLoggedIn())

bzr.onLogin(async () => {
  loggedIn.value = true
  await notes.start()
})

function onKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'o')) {
    e.preventDefault()
    ui.jump = true
  }
}

onMounted(() => {
  if (loggedIn.value) void notes.start()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

watch(
  () => route.fullPath,
  () => (ui.drawer = false)
)
</script>

<template>
  <SignIn v-if="!loggedIn" />
  <div v-else class="flex h-full overflow-hidden">
    <AppRail class="hidden md:flex" />
    <SidePanel class="hidden w-64 shrink-0 border-r border-line md:flex lg:w-72" />
    <div v-if="ui.drawer" class="fixed inset-0 z-30 md:hidden">
      <div class="absolute inset-0 bg-black/60" @click="ui.drawer = false"></div>
      <SidePanel phone class="absolute inset-y-0 left-0 w-[86%] max-w-80 shadow-2xl" />
    </div>
    <main class="min-w-0 flex-1">
      <RouterView />
    </main>
    <JumpDialog v-if="ui.jump" />
  </div>
</template>
