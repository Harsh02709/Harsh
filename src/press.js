// Add to each control's own transform so centred, rotated and animated
// controls keep their placement. Never intercept clicks, scrolling or capture.
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const held=new Map()
const running=new WeakMap()
const neutral='perspective(500px) translate3d(0,0,0) rotateX(0deg) rotateY(0deg)'

function release(id,cancel=false){
  const item=held.get(id)
  if(!item)return
  held.delete(id)
  const {node,animation,down}=item
  if(running.get(node)!==animation)return
  if(cancel||reduced.matches||!node.isConnected){animation.cancel();return}
  // Even a quick tap gets one full press before rebounding.
  animation.finished.then(()=>{
    if(running.get(node)!==animation)return
    animation.cancel()
    if(reduced.matches||!node.isConnected)return
    const bounce=node.animate([
      {transform:down},
      {transform:'perspective(500px) translate3d(0,-.45px,5px) rotateX(0deg) rotateY(0deg)',offset:.62},
      {transform:neutral}
    ],{duration:260,easing:'cubic-bezier(.2,.65,.34,1)',composite:'add'})
    running.set(node,bounce)
  },()=>{})
}

function press(e,id){
  const node=e.target.closest?.('button:enabled,a[href],summary,[role="button"]')
  if(!node?.animate||reduced.matches||node.closest('.signet,.logo,[inert],[aria-disabled="true"]'))return
  release(id,true)
  running.get(node)?.cancel()
  const box=node.getBoundingClientRect()
  const tilt=(point,origin,size)=>Math.max(-1,Math.min(1,2*(point-origin)/Math.max(1,size)-1))
  const x=id==='key'?0:tilt(e.clientX,box.left,box.width)
  const y=id==='key'?0:tilt(e.clientY,box.top,box.height)
  const depth=Math.min(32,3200/Math.max(box.width,box.height,1))
  const down='perspective(500px) translate3d(0,2px,-'+depth+'px) rotateX('+(2-y*4)+'deg) rotateY('+x*5+'deg)'
  const animation=node.animate([{transform:neutral},{transform:down}],
    {duration:72,easing:'ease-out',fill:'forwards',composite:'add'})
  held.set(id,{node,animation,down})
  running.set(node,animation)
}
const clear=()=>{for(const id of held.keys())release(id,true)}
window.addEventListener('pointerdown',e=>{if(e.button===0)press(e,e.pointerId)},true)
window.addEventListener('pointerup',e=>release(e.pointerId),true)
window.addEventListener('pointercancel',e=>release(e.pointerId,true),true)
window.addEventListener('keydown',e=>{
  if(!e.repeat&&(e.key==='Enter'||e.key===' '))press(e,'key')
},true)
window.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')release('key')},true)
window.addEventListener('blur',clear)
window.addEventListener('pagehide',clear)
reduced.addEventListener('change',clear)
