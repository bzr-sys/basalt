import { createRouter, createWebHistory } from 'vue-router'
import type { Note } from '@/lib'
import HomeView from '@/views/HomeView.vue'

export const noteRoute = (n: Pick<Note, 'owner' | 'id'>) =>
  n.owner ? `/s/${n.owner}/${n.id}` : `/n/${n.id}`

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/n/:id', component: () => import('@/views/NoteView.vue'), props: true },
    { path: '/s/:owner/:id', component: () => import('@/views/NoteView.vue'), props: true },
    { path: '/graph', component: () => import('@/views/GraphView.vue') },
    { path: '/:rest(.*)', redirect: '/' }
  ]
})
