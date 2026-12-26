import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { crc32, inflateRawSync } from 'node:zlib'
import { bodyText } from '../src/index.js'
import { activate } from '../dist/ct-astra-mood/index.js'
import { moodKey, mountMood } from '../dist/ct-astra-mood/mood.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url))
const catalog = JSON.parse(read('assets/expressions.json'))
const manifest = JSON.parse(read('dist/ct-astra-mood/package.json'))

test('the package exposes only its renderer and needs no runtime dependency', () => {
  assert.equal(typeof activate, 'function')
  assert.equal(manifest.codexTweaks.apiVersion, 3)
  assert.deepEqual(manifest.codexTweaks.entrypoints, { renderer: 'index.js' })
  assert.deepEqual(manifest.dependencies, {})
})

test('each emoji alias maps to its published mood', () => {
  for (const { keys, id } of catalog) {
    for (const k of keys) assert.equal(moodKey('Hi ' + k), id + ':1', k)
  }
})

test('the inline dragon and the other dragon characters stay distinct', () => {
  assert.equal(moodKey('🐉 龙'), 'fang:1')
  assert.equal(moodKey('白龙🐉！'), 'fang:1')
  assert.equal(moodKey('龙🐉\uFE0F'), 'fang:1')
  assert.equal(moodKey('🐲 龙'), '')
  assert.equal(moodKey('🐉🐉🐉'), 'fang:2!')
})

test('emoji variation selectors, modifiers and joined sequences', () => {
  assert.equal(moodKey('❤️'), 'heart:1!')
  assert.equal(moodKey('累了😮‍💨'), 'speechless:1')
  assert.equal(moodKey('👩‍👩‍👧 🫶🏽 ❤️‍🔥 🐈'), '')
})

test('related emoji escalate the same slot across lines and cap at three', () => {
  for (const [s, id] of [
    ['😂🤣😹😆', 'laugh-cry'], ['惊喜🤩😍🥳', 'star-eyes'],
    ['生气😠😡💢', 'angry'], ['难过😭😿😢', 'crying']
  ]) assert.equal(moodKey(s), id + ':3')
  assert.equal(moodKey('再试😂\n接着🤣'), 'laugh-cry:2')
  assert.equal(moodKey('想想🤔🧐'), 'thinking:1')
})

test('keep the first three distinct moods but allow later repeats to upgrade them', () => {
  assert.equal(moodKey('啊😂 [再测一个] 🐉 🤔 😹🤣'), 'laugh-cry:3|test:1|fang:1')
  assert.equal(moodKey('笑😂'), 'laugh-cry:1')
  assert.equal(moodKey('接下来没有表情'), '')
})

test('shortcodes resolve by exact name, keeping dedicated illustrations', () => {
  assert.equal(moodKey('[彻底笑爆]'), 'laugh-cry:3!')
  assert.equal(moodKey('好 [防御展开] 🐉'), 'defend:1|fang:1')
  assert.equal(moodKey('[防御龙] [再测一个]'), 'fang:1!|test:1!')
  assert.equal(moodKey('[未知标签]'), '')
})

test('a standalone row is distinct from inline text', () => {
  assert.equal(moodKey('🐉'), 'fang:1!')
  assert.equal(moodKey('收到🐉'), 'fang:1')
  assert.equal(moodKey('🐉 😂 🤔'), 'fang:1!|laugh-cry:1!|thinking:1!')
  assert.equal(moodKey('🐉 😂 🤔 😳'), 'fang:1|laugh-cry:1|thinking:1')
})

// Minimal fixtures for the text walker. Each element advertises only the
// tags and attributes used here. These tests do not launch a desktop client.
function element(selector, ...children) {
  return {
    nodeType: 1,
    matches: s => s.split(',').includes(selector),
    childNodes: children.map(item =>
      typeof item === 'string' ? { nodeType: 3, data: item } : item)
  }
}

test('the walker excludes code, quotations, links, user text and controls', () => {
  const tags = ['code','pre','blockquote','a','button','[hidden]','[data-tool-call]',
    '[data-thinking]','[data-user-message-bubble]','[data-astra-mood]','[data-reasoning]']
  const ignored = tags.map(tag => element(tag, '😭'))
  const msg = element('div', element('p', '来了', element('em','🐉')), ...ignored)
  assert.equal(bodyText(msg), '来了🐉')
  assert.equal(moodKey(bodyText(msg)), 'fang:1')
})

test('a message without a reaction needs no DOM decoration', () => {
  assert.equal(mountMood(null, '只是文字'), false)
})

test('the font and all PNGs in the shipped module match the source assets', () => {
  const host = read('dist/ct-astra-mood/index.js').toString()
  const base64 = host.match(/const emojiData='([^']+)'/)[1]
  assert.deepEqual(Buffer.from(base64, 'base64'), read('assets/AstraDaily-Fang.ttf'))
  const mood = read('dist/ct-astra-mood/mood.js').toString()
  const data = JSON.parse(mood.match(/^const sprites=(.+)$/m)[1])
  for (const [i, sprite] of data.entries()) {
    for (const [j, [, url]] of sprite.states.entries()) {
      const file = catalog[i].states[j][1]
      const png = read('assets/stickers/' + file)
      assert.equal(url, 'data:image/png;base64,' + png.toString('base64'))
      assert.equal(png.readUInt32BE(16), png.readUInt32BE(20))
    }
  }
})

test('the ZIP contains exactly the three generated files at its root', () => {
  const zip = read('dist/ct-astra-mood-' + manifest.version + '.zip')
  const entries = []
  let at = 0
  while (zip.readUInt32LE(at) === 0x04034b50) {
    const nameLength = zip.readUInt16LE(at + 26)
    const name = zip.toString('utf8', at + 30, at + 30 + nameLength)
    assert(['index.js','mood.js','package.json'].includes(name))
    const data = at + 30 + nameLength + zip.readUInt16LE(at + 28)
    const end = data + zip.readUInt32LE(at + 18)
    const bytes = inflateRawSync(zip.subarray(data, end))
    assert.equal(crc32(bytes), zip.readUInt32LE(at + 14))
    assert.deepEqual(bytes, read('dist/ct-astra-mood/' + name))
    entries.push(name)
    at = end
  }
  assert.equal(zip.readUInt32LE(at), 0x02014b50)
  assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50)
  assert.equal(zip.readUInt32LE(zip.length - 6), at)
  assert.deepEqual(entries.sort(), ['index.js','mood.js','package.json'])
})
