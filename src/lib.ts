// Pure note logic: links, tags, search, graph layout. No Bazaar, no DOM.

export type NoteDoc = {
  id: string
  /** '' for the top level, else 'Projects/Greenhouse/' */
  folder: string
  title: string
  body: string
  /** ISO time */
  updated: string
}

/** A note and whose account it lives in ('' = mine) */
export type Note = NoteDoc & { owner: string }

export const keyOf = (n: { owner: string; id: string }) => `${n.owner}:${n.id}`

const WIKI = /\[\[([^\]\n]+?)\]\]/g
const TAG = /(^|[\s(])#([\p{L}\p{N}_/-]*\p{L}[\p{L}\p{N}_/-]*)/gu

/** `[[Target|shown]]` and `[[Target#part]]` both point at Target */
export function linkTarget(inner: string): string {
  return inner.split('|')[0]!.split('#')[0]!.trim()
}

export function linksOf(body: string): string[] {
  const out = new Set<string>()
  for (const m of body.matchAll(WIKI)) {
    const t = linkTarget(m[1]!)
    if (t) out.add(t)
  }
  return [...out]
}

export function tagsOf(body: string): string[] {
  const out = new Set<string>()
  for (const m of body.replace(/`[^`\n]*`/g, '').matchAll(TAG)) out.add(m[2]!.toLowerCase())
  return [...out]
}

export const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The markdown writer escapes brackets; wiki links have to stay as typed */
export function unescapeWikiLinks(md: string): string {
  return md.replace(
    /\\\[\\\[(.+?)\\\]\\\]/g,
    (_, inner: string) => `[[${inner.replace(/\\(.)/g, '$1')}]]`
  )
}

/** Point links at a renamed note, keeping `|shown` and `#part` */
export function renameLinks(body: string, from: string, to: string): string {
  return body.replace(WIKI, (all, inner: string) => {
    if (!sameTitle(linkTarget(inner), from)) return all
    const rest = inner.slice(inner.split('|')[0]!.split('#')[0]!.length)
    return `[[${to}${rest}]]`
  })
}

/** Says the title in plain text, outside links */
export function mentions(body: string, title: string): boolean {
  if (title.trim().length < 3) return false
  return body.replace(WIKI, ' ').toLowerCase().includes(title.trim().toLowerCase())
}

/** Turn the first plain mention of title into a link */
export function linkFirstMention(body: string, title: string): string {
  const parts = body.split(/(\[\[[^\]\n]+?\]\])/)
  const lower = title.toLowerCase()
  for (let i = 0; i < parts.length; i += 2) {
    const at = parts[i]!.toLowerCase().indexOf(lower)
    if (at < 0) continue
    const p = parts[i]!
    parts[i] = `${p.slice(0, at)}[[${p.slice(at, at + title.length)}]]${p.slice(at + title.length)}`
    break
  }
  return parts.join('')
}

/** Letters of q in order; lower is better, -1 = no match */
export function fuzzyScore(q: string, text: string): number {
  const a = q.toLowerCase().trim()
  const b = text.toLowerCase()
  if (!a) return 0
  const direct = b.indexOf(a)
  if (direct >= 0) return direct
  let at = -1
  let gaps = 0
  for (const c of a) {
    const next = b.indexOf(c, at + 1)
    if (next < 0) return -1
    gaps += next - at - 1
    at = next
  }
  return 100 + gaps
}

export type Hit = { note: Note; before: string; match: string; after: string }

/** Every note whose title or text has q, with a snippet */
export function search(notes: Note[], q: string): Hit[] {
  const needle = q.trim().toLowerCase()
  if (!needle) return []
  const hits: Hit[] = []
  for (const note of notes) {
    const at = note.body.toLowerCase().indexOf(needle)
    if (at >= 0) {
      const start = Math.max(0, at - 40)
      hits.push({
        note,
        before: (start > 0 ? '…' : '') + note.body.slice(start, at).replace(/\s+/g, ' '),
        match: note.body.slice(at, at + needle.length),
        after: note.body.slice(at + needle.length, at + needle.length + 60).replace(/\s+/g, ' ')
      })
    } else if (note.title.toLowerCase().includes(needle)) {
      hits.push({ note, before: '', match: '', after: note.body.slice(0, 80).replace(/\s+/g, ' ') })
    }
  }
  return hits
}

export function folderLabel(folder: string): string {
  return folder ? folder.slice(0, -1).split('/').join(' / ') : ''
}

/** 'a / b' or 'a/b/' typed by a person → 'a/b/' */
export function cleanFolder(input: string): string {
  const parts = input
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.length ? parts.join('/') + '/' : ''
}

export type Point = { x: number; y: number }

/** Force layout, same result for the same input */
export function layout(ids: string[], edges: [string, string][], steps = 300): Map<string, Point> {
  const n = ids.length
  const pos = new Map<string, Point>()
  ids.forEach((id, i) => {
    const a = i * 2.39996 // golden angle spiral
    const r = 30 * Math.sqrt(i + 1)
    pos.set(id, { x: Math.cos(a) * r, y: Math.sin(a) * r })
  })
  const links = edges.filter(([a, b]) => a !== b && pos.has(a) && pos.has(b))
  const ideal = 90
  for (let s = 0; s < steps; s++) {
    const heat = 1 - s / steps
    const move = new Map(ids.map((id) => [id, { x: 0, y: 0 }]))
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const p = pos.get(ids[i]!)!
        const q = pos.get(ids[j]!)!
        const dx = p.x - q.x || 0.01
        const dy = p.y - q.y || 0.01
        const d2 = Math.max(dx * dx + dy * dy, 25)
        const f = (ideal * ideal) / d2
        const mi = move.get(ids[i]!)!
        const mj = move.get(ids[j]!)!
        mi.x += dx * f * 0.05
        mi.y += dy * f * 0.05
        mj.x -= dx * f * 0.05
        mj.y -= dy * f * 0.05
      }
    }
    for (const [a, b] of links) {
      const p = pos.get(a)!
      const q = pos.get(b)!
      const dx = q.x - p.x
      const dy = q.y - p.y
      const d = Math.hypot(dx, dy) || 1
      const f = ((d - ideal) / d) * 0.1
      move.get(a)!.x += dx * f
      move.get(a)!.y += dy * f
      move.get(b)!.x -= dx * f
      move.get(b)!.y -= dy * f
    }
    for (const id of ids) {
      const p = pos.get(id)!
      const m = move.get(id)!
      // pull toward the middle so loose notes stay near
      m.x -= p.x * 0.01
      m.y -= p.y * 0.01
      const len = Math.hypot(m.x, m.y)
      const cap = 20 * heat + 0.5
      const k = len > cap ? cap / len : 1
      p.x += m.x * k
      p.y += m.y * k
    }
  }
  return pos
}

export type Folder = { name: string; path: string; folders: Folder[]; notes: Note[] }

/** Notes into nested folders, both sorted by name */
export function buildTree(notes: Note[], extraFolders: string[] = []): Folder {
  const root: Folder = { name: '', path: '', folders: [], notes: [] }
  const at = (path: string): Folder => {
    let f = root
    for (const part of path.split('/').filter(Boolean)) {
      const p = `${f.path}${part}/`
      let next = f.folders.find((x) => x.path === p)
      if (!next) {
        next = { name: part, path: p, folders: [], notes: [] }
        f.folders.push(next)
      }
      f = next
    }
    return f
  }
  for (const path of extraFolders) at(path)
  for (const n of notes) at(n.folder).notes.push(n)
  const sort = (f: Folder) => {
    f.folders.sort((a, b) => a.name.localeCompare(b.name))
    f.notes.sort((a, b) => a.title.localeCompare(b.title))
    f.folders.forEach(sort)
  }
  sort(root)
  return root
}
