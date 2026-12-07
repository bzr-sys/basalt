# Basalt

Linked markdown notes on [Bazaar](https://github.com/bzr-sys/bazaar): folders, `[[wiki links]]` with backlinks, jump to a note (Ctrl K), search, `#tags`, a graph, and sharing a note or folder with contacts. Notes live in each user's own Bazaar account and sync across devices.

Live at https://basalt.bzr-apps.dev. Pushes to `main` deploy it (GitHub Pages, `.github/workflows/deploy.yml`).

## Develop

```sh
pnpm install
pnpm dev            # expects Bazaar on localhost:3377, or set VITE_BAZAAR_URI
pnpm test           # unit tests (links, tags, search, layout)
pnpm lint && pnpm format:check && pnpm type-check
pnpm build
```

## How it uses Bazaar

- One collection, `notes`: `{ folder, title, body, updated }`. `folder` is `''` or `'A/B/'`.
- Links, backlinks, tags, search and the graph are worked out in the browser from all loaded notes.
- Sharing is a grant on `notes` for a contact: `{ id }` for one note, `{ folder: { $startsWith } }` for a folder; read, or read + update + insert. Shared notes are read through a context on the owner.
- Same note edited in two places at once: the last save wins.
- Installable (`public/sw.js`); offline it shows a page saying it needs a connection.
