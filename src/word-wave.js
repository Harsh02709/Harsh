// Range measurement happens only after a stationary press. Keep the original
// DOM, browser focus, link activation and native scroll entirely intact.
const excluded='input,textarea,select,[contenteditable],pre,code,canvas,svg,video,[inert],.stick,.boost'
export function wordAt(target,x,y,doc=document){
  const caret=doc.caretPositionFromPoint?.(x,y)
  const text=caret?.offsetNode??doc.caretRangeFromPoint?.(x,y)?.startContainer
  // With user-select:none some mobile browsers return the parent or no caret.
  const nodes=text?.nodeType===3&&target.contains(text)?[text]:
    Array.from(target.childNodes).filter(n=>n.nodeType===3)
  const range=doc.createRange()
  for(const node of nodes){
    if(!node.data.trim())continue
    range.selectNodeContents(node)
    const inside=r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom
    if(!inside(range.getBoundingClientRect()))continue
    for(const match of node.data.matchAll(/\S+/gu)){
      range.setStart(node,match.index)
      range.setEnd(node,match.index+match[0].length)
      const rects=range.getClientRects()
      if(rects.length===1&&inside(rects[0]))return {word:match[0],box:rects[0],el:node.parentElement}
    }
  }
}

export function installWordWave(){
  const quiet=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
  let timer,layer,origin
  function clear(){
    clearTimeout(timer)
    origin=null
    layer?.remove()
    layer=null
  }
  function appear(target,x,y){
    origin=null
    if(!target.isConnected||document.hidden||quiet.matches)return
    const hit=wordAt(target,x,y)
    if(!hit||!hit.el.animate)return
    const {word,box,el}=hit
    const style=getComputedStyle(el)
    const wave=document.createElement('span')
    wave.className='word-wave'
    wave.setAttribute('aria-hidden','true')
    wave.textContent=word
    Object.assign(wave.style,{
      left:box.left+'px',top:box.top+'px',height:box.height+'px',lineHeight:box.height+'px',
      fontSize:style.fontSize,fontFamily:style.fontFamily,fontStyle:style.fontStyle,
      fontWeight:style.fontWeight,letterSpacing:style.letterSpacing,textTransform:style.textTransform,
      backgroundPosition:'center'
    })
    layer=wave
    ;(el.closest('dialog[open]')||document.body).append(wave)
    // The refracted highlight is painted through one word only.
    const shimmer=wave.animate([
      {opacity:0,transform:'translateY(0)',backgroundSize:'10% 30%'},
      {opacity:1,transform:'translateY(-.047em)',backgroundSize:'105% 108%',offset:.29},
      {opacity:.86,transform:'translateY(.022em)',backgroundSize:'178% 192%',offset:.61},
      {opacity:0,transform:'translateY(0)',backgroundSize:'325% 320%'}
    ],{duration:760,easing:'ease-out'})
    shimmer.onfinish=shimmer.oncancel=()=>{if(layer===wave)clear()}
  }
  const passive={passive:true,capture:true}
  addEventListener('pointerdown',e=>{
    clear()
    const target=e.target
    if(!e.isPrimary||e.button!==0||!target.closest?.('#root')||target.closest(excluded)||
      quiet.matches||navigator.connection?.saveData)return
    const {clientX:x,clientY:y}=e
    origin={x,y}
    timer=setTimeout(()=>appear(target,x,y),145)
  },passive)
  addEventListener('pointermove',e=>{
    if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>8)clear()
  },passive)
  addEventListener('pointerup',()=>{if(origin)clear()},passive)
  for(const name of ['scroll','pointercancel','resize','pagehide','blur','hollow-break']){
    addEventListener(name,clear,name==='blur'?false:passive)
  }
  document.addEventListener('visibilitychange',clear)
}
