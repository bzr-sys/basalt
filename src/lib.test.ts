import { describe, expect, test } from 'vitest'
import {
  buildTree,
  cleanFolder,
  fuzzyScore,
  layout,
  linkFirstMention,
  linksOf,
  mentions,
  renameLinks,
  search,
  tagsOf,
  unescapeWikiLinks,
  type Note
} from './lib'

const note = (title: string, body: string): Note => ({
  id: title,
  owner: '',
  folder: '',
  title,
  body,
  updated: ''
})

describe('links', () => {
  test('targets, aliases and parts', () => {
    expect(linksOf('See [[Soil mix]], [[Budget 2027|budget]] and [[Soil mix#Ratio]].')).toEqual([
      'Soil mix',
      'Budget 2027'
    ])
  })
  test('unescape what the markdown writer escaped', () => {
    expect(unescapeWikiLinks('See \\[\\[Soil mix\\]\\] and \\[x\\]')).toBe(
      'See [[Soil mix]] and \\[x\\]'
    )
  })
  test('rename keeps alias', () => {
    expect(renameLinks('[[soil mix|mix]] [[Other]] [[Soil mix]]', 'Soil mix', 'Potting mix')).toBe(
      '[[Potting mix|mix]] [[Other]] [[Potting mix]]'
    )
  })
  test('mentions skip links', () => {
    expect(mentions('the greenhouse build starts', 'Greenhouse build')).toBe(true)
    expect(mentions('see [[Greenhouse build]]', 'Greenhouse build')).toBe(false)
    expect(linkFirstMention('[[A]] then greenhouse build', 'Greenhouse build')).toBe(
      '[[A]] then [[greenhouse build]]'
    )
  })
})

test('tags: words, not headings or code', () => {
  expect(tagsOf('#Garden and #build/2027\n# Heading\n`#code` x#y #2027')).toEqual([
    'garden',
    'build/2027'
  ])
})

test('fuzzy: substring beats scattered, missing letters fail', () => {
  expect(fuzzyScore('gree', 'Greenhouse build')).toBe(0)
  expect(fuzzyScore('gb', 'Greenhouse build')).toBeGreaterThan(100)
  expect(fuzzyScore('xyz', 'Greenhouse build')).toBe(-1)
})

test('search finds text and titles, with a snippet', () => {
  const hits = search(
    [note('A', 'one Larch frame'), note('Larch', 'nothing'), note('B', 'no')],
    'larch'
  )
  expect(hits.map((h) => h.note.title)).toEqual(['A', 'Larch'])
  expect(hits[0]!.match).toBe('Larch')
})

test('folders typed by people', () => {
  expect(cleanFolder(' Projects / Greenhouse/ ')).toBe('Projects/Greenhouse/')
  expect(cleanFolder('  ')).toBe('')
})

test('layout: linked notes end up closer than unlinked ones', () => {
  const pos = layout(
    ['a', 'b', 'c', 'd'],
    [
      ['a', 'b'],
      ['c', 'd']
    ]
  )
  const d = (x: string, y: string) =>
    Math.hypot(pos.get(x)!.x - pos.get(y)!.x, pos.get(x)!.y - pos.get(y)!.y)
  expect(d('a', 'b')).toBeLessThan(d('a', 'c'))
})

test('tree: nested folders sorted, notes at their folder', () => {
  const t = buildTree([
    { ...note('b', ''), folder: 'P/G/' },
    { ...note('a', ''), folder: '' },
    { ...note('c', ''), folder: 'P/' }
  ])
  expect(t.notes.map((n) => n.title)).toEqual(['a'])
  expect(t.folders[0]!.path).toBe('P/')
  expect(t.folders[0]!.notes.map((n) => n.title)).toEqual(['c'])
  expect(t.folders[0]!.folders[0]!.notes.map((n) => n.title)).toEqual(['b'])
})
