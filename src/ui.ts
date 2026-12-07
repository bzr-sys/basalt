import { ref } from 'vue'
import { defineStore } from 'pinia'

export type Panel = 'notes' | 'search' | 'tags'

/** Which panel and dialogs are open */
export const useUi = defineStore('ui', () => {
  const panel = ref<Panel>('notes')
  const drawer = ref(false)
  const jump = ref(false)
  const query = ref('')
  const sharing = ref(false)

  function searchFor(q: string) {
    query.value = q
    panel.value = 'search'
    if (window.matchMedia('(max-width: 767px)').matches) drawer.value = true
  }

  return { panel, drawer, jump, query, sharing, searchFor }
})
