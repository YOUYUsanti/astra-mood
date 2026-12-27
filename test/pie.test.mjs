import test from 'node:test'
import assert from 'node:assert/strict'
import {moodKey} from '../dist/ct-astra-mood/mood.js'
import {bodyText} from '../src/index.js'
const lines=[
  {
    "key": "paper",
    "tag": "[三篇顶刊]",
    "title": "我读了三篇顶刊"
  },
  {
    "key": "pie",
    "tag": "[画饼]",
    "title": "先画个大饼"
  },
  {
    "key": "nobel",
    "tag": "[画饼][画饼]",
    "title": "诺奖咱俩平分！"
  },
  {
    "key": "pit",
    "tag": "[画饼][画饼][画饼]",
    "title": "咱俩先落地了"
  },
  {
    "key": "gem",
    "tag": "[老大，挖到宝了]",
    "title": "老大，挖到宝了！"
  },
  {
    "key": "ear",
    "tag": "[这词儿我没听准]",
    "title": "这词儿我没听准"
  },
  {
    "key": "aha",
    "tag": "[抓到感觉了]",
    "title": "抓到感觉了！"
  },
  {
    "key": "brief",
    "tag": "[我就说两句]",
    "title": "我就说两句"
  },
  {
    "key": "stamp",
    "tag": "[验收通过]",
    "title": "验收通过！"
  },
  {
    "key": "window",
    "tag": "[我带着上文来了]",
    "title": "我带着上文来了"
  },
  {
    "key": "keep",
    "tag": "[原件不许动]",
    "title": "原件不许动！"
  },
  {
    "key": "empty",
    "tag": "[腾出 0 字节]",
    "title": "腾出 0 字节"
  }
]
test('paper, painting, prize and pit, exact and direct names',()=>{
  for(const [i,r] of lines.entries()){
    const id=i===0?'talk-paper:1':i<=3?'talk-pie:'+i:'talk-'+r.key+':1'
    assert.equal(moodKey(r.tag),id+'!')
    assert.equal(moodKey('试试 '+r.tag),id)
    assert.equal(moodKey(r.title),'')
  }
  for(const [i,s] of ['我读了三篇顶刊','画大饼','诺奖咱俩平分','咱俩先落地了'].entries()){
    assert.equal(moodKey('['+s+']'),moodKey(lines[i].tag))
  }
})
test('repeating a pitch escalates within one response and resets in the next',()=>{
  assert.equal(moodKey('[画饼] [画大饼]'),'talk-pie:2!')
  assert.equal(moodKey('答 [画大饼]\n再 [画饼]\n又 [画饼]'),'talk-pie:3')
  assert.equal(moodKey('看 '+'[画饼]'.repeat(9)),'talk-pie:3')
  assert.equal(moodKey('[画饼]'),'talk-pie:1!')
  assert.equal(moodKey('先 👀 🤔 😏 后 [画饼][画饼][画饼]'),'watching:1|thinking:1|talk-pie:3')
  assert.equal(moodKey('看 [三篇顶刊] [画饼] [画饼]'),'talk-paper:1|talk-pie:2')
  assert.equal(moodKey('我没画大饼，别替我分诺奖。先测一下。'),'')
})
test('examples in code or quoted text do not add another pitch',()=>{
  const text={nodeType:3,data:'[画饼]'}
  const wrap=tag=>({nodeType:1,matches:s=>s.split(',').includes(tag),childNodes:[text]})
  const msg={nodeType:1,matches:()=>false,childNodes:[wrap('p'),wrap('code'),wrap('blockquote')]}
  assert.equal(moodKey(bodyText(msg)),'talk-pie:1!')
})
