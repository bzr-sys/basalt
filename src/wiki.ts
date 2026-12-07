import { Extension } from '@tiptap/core'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node } from '@tiptap/pm/model'
import { linkTarget } from '@/lib'

export type Suggest = { query: string; from: number; to: number; left: number; top: number }

export type WikiOptions = {
  exists: (target: string) => boolean
  open: (target: string) => void
  tag: (tag: string) => void
  /** `[[` typed before the cursor, or null */
  suggest: (s: Suggest | null) => void
  /** The suggestion list takes this key */
  key: (key: string) => boolean
}

export const wikiKey = new PluginKey<DecorationSet>('wiki')

const WIKI = /\[\[([^\]\n]+?)\]\]/g
const TAG = /(^|[\s(])#([\p{L}\p{N}_/-]*\p{L}[\p{L}\p{N}_/-]*)/gu

function decorate(doc: Node, exists: (t: string) => boolean) {
  const decos: Decoration[] = []
  doc.descendants((node, pos, parent) => {
    if (!node.isText || parent?.type.name === 'codeBlock') return
    if (node.marks.some((m) => m.type.name === 'code')) return
    const text = node.text!
    for (const m of text.matchAll(WIKI)) {
      const s = pos + m.index
      const e = s + m[0].length
      const target = linkTarget(m[1]!)
      decos.push(
        Decoration.inline(s, s + 2, { class: 'wl-b' }),
        Decoration.inline(s + 2, e - 2, {
          class: exists(target) ? 'wl' : 'wl missing',
          'data-target': target
        }),
        Decoration.inline(e - 2, e, { class: 'wl-b' })
      )
    }
    for (const m of text.matchAll(TAG)) {
      const s = pos + m.index + m[1]!.length
      decos.push(Decoration.inline(s, s + 1 + m[2]!.length, { class: 'tag', 'data-tag': m[2]! }))
    }
  })
  return DecorationSet.create(doc, decos)
}

/** Live links and tags in the text, `[[` suggestions */
export const Wiki = Extension.create<WikiOptions>({
  name: 'wiki',

  addOptions() {
    return {
      exists: () => true,
      open: () => {},
      tag: () => {},
      suggest: () => {},
      key: () => false
    }
  },

  addProseMirrorPlugins() {
    const o = this.options
    return [
      new Plugin<DecorationSet>({
        key: wikiKey,
        state: {
          init: (_, state: EditorState) => decorate(state.doc, o.exists),
          apply: (tr, old) =>
            tr.docChanged || tr.getMeta(wikiKey) ? decorate(tr.doc, o.exists) : old
        },
        props: {
          decorations: (state) => wikiKey.getState(state),
          handleClick: (_view, _pos, event) => {
            const el = (event.target as HTMLElement).closest<HTMLElement>('.wl, .tag')
            if (el?.dataset.target) o.open(el.dataset.target)
            else if (el?.dataset.tag) o.tag(el.dataset.tag)
            return !!el
          },
          handleKeyDown: (_view, event) => o.key(event.key)
        },
        view: () => ({
          update: (view) => {
            const sel = view.state.selection
            if (!sel.empty || !view.hasFocus()) return o.suggest(null)
            const $from = sel.$from
            const before = $from.parent.textBetween(0, $from.parentOffset, undefined, '￼')
            const m = /\[\[([^\]\n|#]*)$/.exec(before)
            if (!m) return o.suggest(null)
            const c = view.coordsAtPos(sel.from)
            o.suggest({
              query: m[1]!,
              from: sel.from - m[1]!.length,
              to: sel.from,
              left: c.left,
              top: c.bottom
            })
          }
        })
      })
    ]
  }
})
