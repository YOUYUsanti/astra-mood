import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { zip } from './zip.mjs'

const root = new URL('../', import.meta.url)
const bytes = path => readFileSync(new URL(path, root))
const text = path => bytes(path).toString('utf8').replaceAll('\r\n', '\n')
// Keep the published CRLF format stable across build platforms.
const release = str => Buffer.from(str.replaceAll('\n', '\r\n'))

function replaceOnce(source, token, value) {
  const parts = source.split(token)
  assert.equal(parts.length, 2, 'Expected one ' + token)
  return parts.join(value)
}

const manifest = text('src/manifest.json')
const { name, version } = JSON.parse(manifest)
assert.equal(name, 'ct-astra-mood')
assert.equal(version, JSON.parse(text('package.json')).version)
assert.match(version, /^\d+\.\d+\.\d+$/)
const sprites = JSON.parse(text('assets/expressions.json'))
const ids = new Set()
const aliases = new Set()
for (const item of sprites) {
  assert.match(item.id, /^[a-z0-9-]+$/)
  assert(!ids.has(item.id), 'Duplicate id ' + item.id)
  ids.add(item.id)
  for (const emoji of item.keys) {
    assert(!aliases.has(emoji), 'Duplicate emoji ' + emoji)
    aliases.add(emoji)
  }
  assert(item.states.length > 0, 'Missing state for ' + item.id)
  item.states = item.states.map(([label, filename]) => {
    assert.match(filename, /^[a-z0-9-]+\.png$/)
    const png = bytes('assets/stickers/' + filename)
    assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a', filename)
    return [label, 'data:image/png;base64,' + png.toString('base64')]
  })
}

// The host only needs activate(). Expose bodyText in source for offline tests.
const host = replaceOnce(text('src/index.js'), 'export function bodyText', 'function bodyText')
const files = {
  'index.js': release(replaceOnce(host, '__INLINE_TTF__', bytes('assets/AstraDaily-Fang.ttf').toString('base64'))),
  'mood.js': release(replaceOnce(text('src/mood.js'), '/* @stickers */[]', JSON.stringify(sprites))),
  'package.json': release(manifest)
}

if (process.argv.includes('--verify')) {
  const expected = JSON.parse(text('scripts/checksums.json'))
  const actual = Object.fromEntries(Object.entries(files).map(([file, content]) =>
    [file, createHash('sha256').update(content).digest('hex')]))
  assert.deepEqual(actual, expected, 'Plugin files differ from the original release')
  console.log('All three SHA-256 digests match version ' + version)
}

const dir = new URL('dist/' + name + '/', root)
mkdirSync(dir, { recursive: true })
for (const [filename, data] of Object.entries(files)) writeFileSync(new URL(filename, dir), data)
const archive = 'dist/' + name + '-' + version + '.zip'
writeFileSync(new URL(archive, root), zip(files))
console.log('Built ' + archive)

// The offline page uses the same generated module and font as the plugin.
const demo = replaceOnce(text('demo/template.html'), '__FANG__', bytes('assets/AstraDaily-Fang.ttf').toString('base64'))
const script = files['mood.js'].toString('utf8').replace(/^export function /gm, 'function ')
assert(!/<\/script/i.test(script))
writeFileSync(new URL('dist/astra-mood-demo.html', root), replaceOnce(demo, '__SCRIPT__', script))
console.log('Built dist/astra-mood-demo.html')
