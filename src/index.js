import {mountMood,moodKey} from './mood.js'

const final = '[data-local-conversation-final-assistant]:not([data-local-conversation-final-assistant="false"])'
const answer = final + ',[data-turn-response="answer"]'
const turn = '[data-turn-key]'
const skip = [
  '[hidden]', '[inert]', '[aria-hidden="true"]', '.hidden', '.invisible', '[data-app-shell-active-page="false"]',
  '[data-codex-inactive-chat-pane]:not([data-codex-inactive-chat-pane="false"])',
  '[data-local-conversation-user-anchor]', '[data-user-message-bubble]', '[data-markdown-user-message]',
  '[data-message-author-role]:not([data-message-author-role="assistant"])',
  '[data-turn-response]:not([data-turn-response="answer"])', '[data-reasoning]', '[data-thinking]',
  '[data-tool-call]', '[data-tool-result]', '[data-tool-output]', '[data-message-type="reasoning"]',
  '[data-message-type="thinking"]', '[data-message-type="tool"]', '[data-message-type="commentary"]',
  '[data-stream-phase="commentary"]', '[data-local-conversation-final-assistant="false"]',
  '[data-testid*="reasoning"]', '[data-testid*="tool-call"]', '[data-testid*="thinking"]',
  '[data-codex-composer-root]', '[data-codex-terminal]', '[data-ct-hajimi]', '[data-astra-mood]',
  '[contenteditable]:not([contenteditable="false"])', '[role=textbox]', '[role=dialog]', '[role=button]',
  '[role=link]', '[role=toolbar]', '[data-href]', '[data-file-path]', '[data-quote]', '[data-citation]',
  'a,button,textarea,input,select,dialog,pre,code,kbd,samp,blockquote,q,cite,details,summary',
  'script,style,svg,math,.katex,.sr-only'
].join(',')

export function bodyText(el) {
  const parts = []
  function visit(node) {
    if (node.nodeType === 3) { parts.push(node.data); return }
    if (node.nodeType !== 1) return
    if (node.matches(skip) || node.style?.display === 'none' || node.style?.visibility === 'hidden') {
      parts.push(' ')
      return
    }
    const block = node.matches('p,div,li,br,section,tr,td,th,h1,h2,h3,h4,h5,h6')
    if (block) parts.push('\n')
    for (const child of node.childNodes) visit(child)
    if (block) parts.push('\n')
  }
  visit(el)
  return parts.join('').trim()
}

export function activate({root, onCleanup}) {
  const doc = root.ownerDocument || document
  const removeInline=addInlineFace(doc)
  const rows = new Map(), pending = new Set()
  let frame = 0, stopped = false

  // A nested final marker wins over its wider answer container. Keep the
  // decoration outside both, and never fall back to a whole turn's text.
  function group(el) {
    const owner = el.closest(turn)
    if (owner) return owner
    while (el.parentElement?.closest(answer)) el = el.parentElement.closest(answer)
    return el
  }
  function drop(owner) {
    rows.get(owner)?.bar?.remove()
    rows.delete(owner)
  }
  function refresh(owner) {
    if (!owner.isConnected) return drop(owner)
    const candidates = owner.matches(answer) ? [owner] : []
    candidates.push(...owner.querySelectorAll(answer))
    const visible = candidates.filter(el => group(el) === owner && !el.closest(skip) && (el.getClientRects().length || (getComputedStyle(el).display==='contents' && Array.from(el.children).some(child=>child.getClientRects().length))))
    const finals = visible.filter(el => el.matches(final))
    const pool = finals.length ? finals : visible
    if (pool.length !== 1) return drop(owner)
    const body = pool[0]
    let anchor = body
    while (anchor.parentElement?.closest(answer)) anchor = anchor.parentElement.closest(answer)
    const text = bodyText(body)
    const key = moodKey(text)
    const prev = rows.get(owner)
    if (prev?.anchor === anchor && prev.key === key &&
        (!prev.bar || anchor.nextSibling === prev.bar)) return
    const bar = doc.createElement('div')
    const show = key && mountMood(bar, text)
    drop(owner)
    if (show) {
      bar.setAttribute('data-astra-mood', '')
      bar.style.userSelect = 'none'
      anchor.after(bar)
    }
    rows.set(owner, {anchor, key, bar: show ? bar : null})
  }
  function collect(el) {
    if (!el || el.nodeType !== 1) return
    const near = el.closest(answer)
    if (near) pending.add(group(near))
    else for (const item of el.querySelectorAll(answer)) pending.add(group(item))
  }
  function flush() {
    frame = 0
    for (const owner of pending) refresh(owner)
    pending.clear()
  }
  const observer = new MutationObserver(changes => {
    if (stopped) return
    let removed = false
    for (const change of changes) {
      const el = change.target.nodeType === 1 ? change.target : change.target.parentElement
      if (!el) continue
      if (change.type === 'attributes') {
        collect(el)
        const owner = el.closest(turn)
        if (owner && rows.has(owner)) pending.add(owner)
        if (rows.has(el)) pending.add(el)
        continue
      }
      const near = el.closest(answer)
      if (near) pending.add(group(near))
      else for (const added of change.addedNodes) collect(added)
      if (change.removedNodes.length) removed = true
    }
    if (removed) for (const [owner, {anchor, bar}] of rows) {
      if (!owner.isConnected || !owner.contains(anchor) || (bar && anchor.nextSibling !== bar)) pending.add(owner)
    }
    if (!frame && pending.size) frame = requestAnimationFrame(flush)
  })
  function cleanup() {
    if (stopped) return
    stopped = true
    observer.disconnect()
    removeInline()
    cancelAnimationFrame(frame)
    pending.clear()
    for (const owner of rows.keys()) drop(owner)
  }
  onCleanup?.(cleanup)
  observer.observe(doc.body, {subtree:true, childList:true, characterData:true, attributes:true,
    attributeFilter:['hidden','inert','aria-hidden','data-turn-key','data-app-shell-active-page',
      'data-codex-inactive-chat-pane','data-local-conversation-final-assistant','data-turn-response',
      'data-message-author-role','data-message-type','data-reasoning','data-thinking',
      'data-stream-phase','data-tool-call','data-tool-result','data-tool-output']})
  collect(doc.body)
  frame = requestAnimationFrame(flush)
  return cleanup
}

// Only the thirteen emoji in the bundled font participate in fallback.
const emojiData='__INLINE_TTF__'
function addInlineFace(doc){
  const family='AstraInlineFangV11'
  const bin=Uint8Array.from(atob(emojiData),v=>v.charCodeAt(0))
  const face=new FontFace(family,bin.buffer,{unicodeRange:'U+1F409,U+1F602,U+1F979,U+1F60F,U+1F914,U+1F929,U+1F611,U+1F620,U+1F62D,U+1F440,U+1F633,U+1F634,U+1FAF6'})
  const sheet=doc.createElement('style')
  sheet.dataset.astraInline='fang'
  const scope=':is('+answer+',[data-markdown-user-message],[data-user-message-bubble])'
  const omit=':is(a,button,pre,code,kbd,samp,textarea,select,input,[contenteditable=true],[data-tool-call],[data-tool-result],[data-thinking],[data-reasoning],.font-mono,.font-code,.katex,blockquote)'
  const target=':is('+scope+', '+scope+' :is(.font-content,.markdown,.prose,p,li,td,th,h1,h2,h3,h4,h5,h6))'
  sheet.textContent=target+':not('+omit+'):not('+omit+' *){font-family:"Astra Daily Fang", "'+family+'", var(--font-content, var(--font-sans, system-ui)) !important;}'
  let alive=true
  face.load().then(()=>{
    if(!alive)return
    doc.fonts.add(face)
    doc.head.append(sheet)
  }).catch(()=>{sheet.remove();doc.fonts.delete(face)})
  return ()=>{alive=false;sheet.remove();doc.fonts.delete(face)}
}
