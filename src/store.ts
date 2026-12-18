import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  GranteeType,
  PermissionType,
  type BazaarContext,
  type Contact,
  type FilterObject,
  type Link,
  type Permission,
  type SubscribeListener,
  type User
} from '@bzr/bazaar'
import { bzr } from '@/bazaar'
import {
  folderLabel,
  keyOf,
  linksOf,
  renameLinks,
  sameTitle,
  tagsOf,
  type Note,
  type NoteDoc
} from '@/lib'

const NOTES = 'notes'
const LINK_LIMIT = 10

export type ShareTarget = { kind: 'note'; id: string } | { kind: 'folder'; folder: string }

export function shareFilter(t: ShareTarget): FilterObject {
  return t.kind === 'note' ? { id: t.id } : { folder: { $startsWith: t.folder } }
}

/** What a grant of mine shares, read back from its filter */
export function shareTargetOf(p: { filter?: unknown }): ShareTarget | null {
  const f = p.filter as { id?: unknown; folder?: { $startsWith?: unknown } } | undefined
  if (typeof f?.id === 'string') return { kind: 'note', id: f.id }
  if (typeof f?.folder?.$startsWith === 'string')
    return { kind: 'folder', folder: f.folder.$startsWith }
  return null
}

export const useNotes = defineStore('notes', () => {
  const byKey = reactive(new Map<string, Note>())
  const ownerNames = reactive(new Map<string, string>())
  /** What each other account lets me do */
  const grants = reactive(new Map<string, Permission[]>())
  const me = ref<User | null>(null)
  const ready = ref(false)
  const contexts = new Map<string, Promise<BazaarContext>>()
  const unsubs = new Map<string, () => unknown>()

  const all = computed(() => [...byKey.values()])
  const mine = computed(() => all.value.filter((n) => n.owner === ''))
  const sharedOwners = computed(() => [...new Set(all.value.map((n) => n.owner).filter(Boolean))])

  function listener(owner: string): SubscribeListener<NoteDoc> {
    const put = (doc: NoteDoc) => byKey.set(keyOf({ owner, id: doc.id }), { ...doc, owner })
    return {
      onInitial: put,
      onAdd: put,
      onChange: (_old, doc) => put(doc),
      onDelete: (doc) => byKey.delete(keyOf({ owner, id: doc.id }))
    }
  }

  function collection(owner: string) {
    if (!owner) return Promise.resolve(bzr.collection<NoteDoc>(NOTES))
    return contextFor(owner).then((ctx) => ctx.collection<NoteDoc>(NOTES))
  }

  function contextFor(owner: string) {
    let ctx = contexts.get(owner)
    if (!ctx) {
      ctx = bzr.createContext({ ownerId: owner })
      contexts.set(owner, ctx)
    }
    return ctx
  }

  /** (Re)subscribe to what another account shares with me */
  async function follow(owner: string) {
    await unsubs.get(owner)?.()
    for (const k of [...byKey.keys()]) if (k.startsWith(owner + ':')) byKey.delete(k)
    const granted = await bzr.permissions.granted.list({ collectionName: NOTES, ownerId: owner })
    grants.set(
      owner,
      granted.map((g) => g.permission)
    )
    if (!granted.length) {
      grants.delete(owner)
      unsubs.delete(owner)
      const ctx = contexts.get(owner)
      contexts.delete(owner)
      await (await ctx)?.close()
      return
    }
    if (!ownerNames.has(owner)) {
      bzr.social
        .getUser({ userId: owner })
        .then((u) => ownerNames.set(owner, u.name))
        .catch(() => ownerNames.set(owner, 'Someone'))
    }
    const col = await collection(owner)
    unsubs.set(owner, await col.subscribeAll({}, listener(owner)))
  }

  async function start() {
    me.value = await bzr.social.getUser()
    unsubs.set('', await bzr.collection<NoteDoc>(NOTES).subscribeAll({}, listener('')))
    ready.value = true
    const refollow = (g: { ownerId: string }) => void follow(g.ownerId).catch(console.error)
    await bzr.permissions.granted.subscribe(
      { collectionName: NOTES },
      { onInitial: refollow, onAdd: refollow, onChange: refollow, onDelete: refollow }
    )
  }

  function get(owner: string, id: string) {
    return byKey.get(keyOf({ owner, id }))
  }

  /** The note a [[link]] in `from` points at: same account first */
  function resolve(from: { owner: string }, target: string): Note | undefined {
    const same = all.value.filter((n) => n.owner === from.owner && sameTitle(n.title, target))
    return same[0]
  }

  const linksByKey = computed(() => {
    const m = new Map<string, string[]>()
    for (const n of all.value) m.set(keyOf(n), linksOf(n.body))
    return m
  })

  function backlinks(note: Note): Note[] {
    return all.value.filter(
      (n) =>
        n.owner === note.owner &&
        n.id !== note.id &&
        linksByKey.value.get(keyOf(n))!.some((t) => sameTitle(t, note.title))
    )
  }

  const tagCounts = computed(() => {
    const m = new Map<string, number>()
    for (const n of all.value) for (const t of tagsOf(n.body)) m.set(t, (m.get(t) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  })

  function uniqueTitle(owner: string, wanted: string) {
    let title = wanted
    for (let i = 2; all.value.some((n) => n.owner === owner && sameTitle(n.title, title)); i++)
      title = `${wanted} ${i}`
    return title
  }

  async function create(owner: string, folder: string, title: string, body = ''): Promise<Note> {
    const doc: Omit<NoteDoc, 'id'> = {
      folder,
      title: uniqueTitle(owner, title.trim() || 'Untitled'),
      body,
      updated: new Date().toISOString()
    }
    const id = await (await collection(owner)).insertOne(doc)
    const note = { ...doc, id, owner }
    byKey.set(keyOf(note), note)
    return note
  }

  async function save(note: Note, patch: Partial<Omit<NoteDoc, 'id'>>) {
    const full = { ...patch, updated: new Date().toISOString() }
    byKey.set(keyOf(note), { ...(byKey.get(keyOf(note)) ?? note), ...full })
    await (await collection(note.owner)).updateOne(note.id, full)
  }

  /** Rename and point links in this account's notes at the new title */
  async function rename(note: Note, title: string) {
    const to = uniqueTitle(note.owner, title.trim() || 'Untitled')
    if (to === note.title) return to
    const from = note.title
    await save(note, { title: to })
    for (const n of backlinks({ ...note, title: from })) {
      await save(n, { body: renameLinks(n.body, from, to) }).catch(console.error)
    }
    return to
  }

  async function remove(note: Note) {
    byKey.delete(keyOf(note))
    await (await collection(note.owner)).deleteOne(note.id)
  }

  // Sharing: only my own notes, with my contacts

  const contacts = ref<Contact[]>([])
  const shares = ref<Permission[]>([])

  async function loadSharing() {
    const [c, p] = await Promise.all([
      bzr.social.contacts.list(),
      bzr.permissions.list({ collectionName: NOTES })
    ])
    contacts.value = c
    shares.value = p
  }

  const shareTypes = (edit: boolean) =>
    edit
      ? [PermissionType.READ, PermissionType.UPDATE, PermissionType.INSERT]
      : [PermissionType.READ]

  async function share(note: Note, target: ShareTarget, userId: string, edit: boolean) {
    const what =
      target.kind === 'folder' ? `the folder ${folderLabel(target.folder)}` : `“${note.title}”`
    await bzr.permissions.create(
      {
        collectionName: NOTES,
        granteeType: GranteeType.USER,
        granteeId: userId,
        types: shareTypes(edit),
        filter: shareFilter(target)
      },
      {
        message: `${me.value?.name ?? 'Someone'} shared ${what} with you`.slice(0, 250),
        path: `/s/${me.value?.id}/${note.id}`
      }
    )
    await loadSharing()
  }

  /** Links: for people who aren't contacts yet. Each signed-in user who opens one gets access */
  const listLinks = (): Promise<Link[]> => bzr.permissions.links.list({ collectionName: NOTES })

  function createLink(note: Note, target: ShareTarget, edit: boolean) {
    const name = target.kind === 'folder' ? folderLabel(target.folder) : note.title
    return bzr.permissions.links.create(
      { collectionName: NOTES, types: shareTypes(edit), filter: shareFilter(target) },
      name.slice(0, 30),
      LINK_LIMIT
    )
  }

  const deleteLink = (linkId: string) => bzr.permissions.links.delete(linkId)

  async function unshare(permissionId: string) {
    await bzr.permissions.delete(permissionId)
    await loadSharing()
  }

  function allows(owner: string, type: PermissionType, folder: string, id?: string) {
    if (owner === '') return true
    return (grants.get(owner) ?? []).some((p) => {
      if (!p.types.includes(type)) return false
      const t = shareTargetOf(p)
      return t?.kind === 'folder' ? folder.startsWith(t.folder) : t?.id === id
    })
  }
  const canEdit = (note: Note) => allows(note.owner, PermissionType.UPDATE, note.folder, note.id)
  const canCreateIn = (owner: string, folder: string) =>
    allows(owner, PermissionType.INSERT, folder)

  return {
    all,
    mine,
    sharedOwners,
    ownerNames,
    me,
    ready,
    start,
    get,
    resolve,
    backlinks,
    tagCounts,
    create,
    save,
    rename,
    remove,
    contacts,
    shares,
    loadSharing,
    share,
    unshare,
    listLinks,
    createLink,
    deleteLink,
    canEdit,
    canCreateIn
  }
})
