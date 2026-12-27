import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { moodKey } from '../dist/ct-astra-mood/mood.js'
import { bodyText } from '../src/index.js'
const poses=[
  ['🛡️','我来扛','guard',1],['🛡️🛡️','绝对防御','hide',2],
  ['🛡️👀','先瞄一眼','peek',2],['🛡️✅','测试全绿','pass',2],
  ['🛡️✅👀','龙也绿了','green',3],['🛡️😴','盾在值班','night',2]
]
test('six film poses match exactly as emoji, unqualified forms, and shortcodes',()=>{
  for(const [sequence,name,slug,n] of poses){
    const key='shield-'+slug+':'+n
    for(const str of [sequence,sequence.replaceAll('\ufe0f',''),'['+name+']']){
      assert.equal(moodKey(str),key+'!')
      assert.equal(moodKey('老大，'+str),key)
    }
    assert.equal(moodKey(name),'')
  }
})
test('longest shield match consumes its own eye and leaves unrelated reactions alone',()=>{
  assert.equal(moodKey('看 🛡️✅👀👀'),'shield-green:3|watching:1')
  assert.equal(moodKey('🛡️🛡️🛡️👀'),'shield-hide:2!|shield-peek:2!')
  assert.equal(moodKey('留着 🛡😴🙏😭🤩🎉'),'shield-night:2|crying:3|star-eyes:3')
  assert.equal(moodKey('继续 🛡️✅👀🛡️✅👀'),'shield-green:3')
  assert.equal(moodKey('🐉✅👀'),'fang:1!|watching:1!')
})
test('no composition across line breaks, tags, skipped nodes, unknown emoji, or ZWJ',()=>{
  for(const glue of ['\n',' ','的','[无效]','🐈','。','\t']){
    assert.equal(moodKey('看 🛡️'+glue+'✅👀 完').replaceAll('!',''),'shield-guard:1|watching:1')
    assert.equal(moodKey('看 🛡️✅'+glue+'👀 完').replaceAll('!',''),'shield-pass:2|watching:1')
  }
  assert.equal(moodKey('🛡️‍👀'),'')
  assert.equal(moodKey('[🛡✅👀]'),'')
  const text=data=>({nodeType:3,data})
  const root={nodeType:1,matches:()=>false,childNodes:[text('看 🛡'),{nodeType:1,matches:s=>s.includes('code'),childNodes:[text('✅')]},text('👀')]}
  assert.equal(moodKey(bodyText(root)),'shield-guard:1|watching:1')
})
test('the reveal displaces only the weakest non-peak, ties stay in reading order',()=>{
  assert.equal(moodKey('好 😂😂 😏 🛡️✅ 🛡️✅👀'),'laugh-cry:2|shield-pass:2|shield-green:3')
  assert.equal(moodKey('好 😂😂😂 🙏😭 🤩🎉 🛡️✅👀'),'laugh-cry:3|crying:3|star-eyes:3')
  assert.equal(moodKey('下条 ✅'),'')
})
test('new archive has no runtime permissions and uses only embedded image and font data',()=>{
  const read=p=>readFileSync(new URL('../dist/ct-astra-mood/'+p,import.meta.url),'utf8')
  assert.equal(JSON.parse(read('package.json')).codexTweaks.permissions,undefined)
  const src=read('mood.js')+read('index.js')
  assert.doesNotMatch(src,/\b(?:fetch|WebSocket|XMLHttpRequest|indexedDB|localStorage|eval|require|clipboard|sendBeacon)\b/)
  const pngs=[...src.matchAll(/data:image\/png;base64,([a-z0-9+/=]+)/gi)]
  assert.equal(pngs.length,52)
  const hash=s=>createHash('sha256').update(s).digest('hex')
  assert.equal(new Set(pngs.slice(34,40).map(m=>hash(m[1]))).size,6)
})
