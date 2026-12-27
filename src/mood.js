// Local presentation only. Compare emoji and named reactions within one final answer.
const sprites=/* @stickers */[]
const byKey=new Map(),byName=new Map()
for (const item of sprites) {
  for (const k of item.keys) byKey.set(k,item)
  byName.set(item.name,{item,level:1})
  for(const [i,[name]] of item.states.entries()){
    if(!byName.has(name))byName.set(name,{item,level:i+1})
  }
}
// Named jokes always retain their own art, even when a mood has the same pose.
for(const item of sprites)if(!item.keys.length)byName.set(item.name,{item,level:1})
const splitter=new Intl.Segmenter('zh',{granularity:'grapheme'})
const apologies=new Set(['🙏','🙇','🙇‍♀','🙇‍♂'])
const celebrations=new Set(['🎉','🎊','👏'])

// All classes finish counting before the bar is limited to three. Only a
// level-three reaction can displace a resident. Keep stable encounter order.
// New shield poses are distinct jokes. Their rank is independent of the
// number of frames, so the last reveal competes with the old tier-3 moods.
const rank=m=>m.item.tier ?? m.n
function chooseMoods(index){
  const bar=[]
  for(const mood of index.values()){
    if(bar.length<3){bar.push(mood);continue}
    if(rank(mood)!==3)continue
    let weakest=0
    for(let i=1;i<bar.length;i++)if(rank(bar[i])<=rank(bar[weakest]))weakest=i
    if(rank(bar[weakest])===3)break
    bar.splice(weakest,1)
    bar.push(mood)
  }
  return bar
}
const onlyTokens=/^(?:\s|\p{Extended_Pictographic}|\uFE0F|\u200D|\[[^\]\n]{1,16}\])+$/u
// Only a literal shield opens a combo. Never cross whitespace, tags,
// skipped DOM content, unknown emoji, or the end of this pictograph run.
function collectRun(seq,tokens){
  const graphemes=Array.from(splitter.segment(seq), x=>x.segment.replaceAll('\ufe0f',''))
  for(let i=0;i<graphemes.length;i++){
    let key=graphemes[i]
    if(key==='🛡'){
      for(let len=Math.min(3,graphemes.length-i);len>=2;len--){
        const combo=graphemes.slice(i,i+len).join('')
        if(!byKey.has(combo))continue
        key=combo
        i+=len-1
        break
      }
    }
    const item=byKey.get(key)
    if(item||apologies.has(key))tokens.push({item,key})
  }
}
function reactions(text){
  const index=new Map()
  let apology=false, excitement=false, celebration=false
  const commit=({item,level=1,key},solo)=>{
    if(apologies.has(key)){apology=true;return}
    if(item.id==='star-eyes'){
      if(celebrations.has(key))celebration=true
      else excitement=true
    }
    const prior=index.get(item.id)
    const n=Math.min(item.states.length,Math.max(level,(prior?.n||0)+1))
    index.set(item.id,{item,n,solo:solo||!!prior?.solo})
  }
  if(!/[\[\p{Extended_Pictographic}]/u.test(text))return []
  for(const line of text.split(/\n+/)){
    if(!/[\[\p{Extended_Pictographic}]/u.test(line))continue
    const one=onlyTokens.test(line)
    const tokens=[]
    for(const chunk of line.split(/(\[[^\]\n]{1,16}\])/gu)){
      if(chunk.startsWith('[')&&chunk.endsWith(']')){
        const named=byName.get(chunk.slice(1,-1))
        if(named)tokens.push(named)
      } else if(/\p{Extended_Pictographic}/u.test(chunk)){
        // Skip plain prose before segmentation, keeping skin tones and ZWJ families intact.
        for (const seq of chunk.matchAll(/(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u200d\ufe0e\ufe0f])+/gu)){
          collectRun(seq[0],tokens)
        }
      }
    }
    for(const t of tokens)commit(t,one&&tokens.length<=3)
  }
  // A supporting gesture has no slot of its own. Never count a single
  // intense emoji as multiple beats. Pairs work across lines in either order.
  const peak=id=>{
    const mood=index.get(id)
    if(mood)mood.n=Math.min(3,mood.item.states.length)
  }
  if(apology)peak('crying')
  if(excitement && celebration)peak('star-eyes')
  return chooseMoods(index)
}
// This short signature is the only part cached by the host.
export function moodKey(text){
  return reactions(text).map(({item,n,solo})=>item.id+':'+(item.tier??n)+(solo?'!':'')).join('|')
}
const sheet=`
:host{display:block;width:100%;max-width:100%;min-width:0;margin:8px 0 7px;user-select:none;-webkit-user-select:none;line-height:1.2;box-sizing:border-box;text-align:left}
section{display:flex;flex-wrap:wrap;align-items:flex-end;gap:clamp(5px,1.5vw,14px);max-width:100%;padding:2px 0 3px;box-sizing:border-box}
button{appearance:none;display:flex;flex-flow:column nowrap;align-items:center;gap:5px;padding:4px 4px 5px;min-width:0;border:0;border-radius:13px;background:transparent;color:inherit;font:500 12px/1.4 "Microsoft YaHei UI",sans-serif;cursor:zoom-in}
button:is(:hover,:focus-visible,[aria-pressed="true"]){background:#9972df19;outline:1px solid #9667df42}
button[aria-pressed="true"]{cursor:zoom-out}
img{display:block;pointer-events:none;object-fit:contain}
span{color:inherit;opacity:.85;white-space:nowrap}
aside{position:fixed;inset:auto;pointer-events:none;margin:0;padding:10px 14px 12px;z-index:2147483600;box-sizing:border-box;background:Canvas;color:CanvasText;box-shadow:0 6px 30px #220f451f;border:1px solid #8862af40;border-radius:18px;text-align:center;font:600 14px/1.5 "Microsoft YaHei UI",sans-serif}
aside img{margin:0 auto 6px;width:min(148px,47vw);height:min(148px,47vw)}
`
export function mountMood(host,text){
  const list=reactions(text)
  if(!list.length)return false
  const doc=host.ownerDocument, view=host.attachShadow({mode:'open'})
  const make=t=>doc.createElement(t)
  const style=make('style'),panel=make('section')
  style.textContent=sheet
  panel.setAttribute('aria-label','白龙心情')
  view.append(style,panel)
  for (const reaction of list){
    const {item,solo}=reaction, n=rank(reaction)
    const [label,src]=item.states[reaction.n-1]
    const size=solo && list.length===1?112:solo?88:n===3?96:n===2?78:64
    const button=make('button'),img=make('img'),tag=make('span')
    button.type='button';button.dataset.mood=item.id;button.dataset.level=String(n)
    button.setAttribute('aria-label',label+'，点击放大')
    button.setAttribute('aria-pressed','false')
    img.alt='';img.draggable=false;img.width=img.height=size;img.src=src
    tag.textContent=label;button.append(img,tag);panel.append(button)
    const pop=make('aside'),big=make('img')
    pop.popover='auto';pop.setAttribute('aria-hidden','true')
    big.alt='';big.src=src;big.draggable=false;pop.append(big,doc.createTextNode(label));view.append(pop)
    let pinned=false,timer
    const reset=()=>{
      clearTimeout(timer);pinned=false;button.setAttribute('aria-pressed','false')
      if(pop.matches(':popover-open'))pop.hidePopover()
    }
    const show=()=>{
      if(!button.isConnected||!pop.showPopover)return
      if(!pop.matches(':popover-open'))pop.showPopover()
      const a=button.getBoundingClientRect(),width=pop.offsetWidth,height=pop.offsetHeight
      const x=Math.max(4,Math.min(innerWidth-width-4,a.x+(a.width-width)/2))
      const y=a.y>height+12?a.y-height-8:Math.max(4,Math.min(innerHeight-height-4,a.bottom+8))
      pop.style.left=x+'px';pop.style.top=y+'px'
    }
    pop.addEventListener('beforetoggle',e=>{if(e.newState==='closed'){pinned=false;button.setAttribute('aria-pressed','false')}})
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')timer=setTimeout(show,120)})
    button.addEventListener('pointerleave',()=>{clearTimeout(timer);if(!pinned)reset()})
    button.addEventListener('click',e=>{
      e.stopPropagation();clearTimeout(timer)
      if(pinned)return reset()
      show();pinned=true;button.setAttribute('aria-pressed','true')
    })
  }
  return true
}
