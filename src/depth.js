import {clamp} from './worlds.js'

// Never replace the browser's scroll physics. Read each visible frame once,
// then move the image and foreground on independent planes.
export function mountDepth(section){
  const pref=matchMedia('(prefers-reduced-motion: reduce)')
  const selector='.exhibit,.trips button,.work-title'
  const nodes=[...section.querySelectorAll(selector)]
  let frame,point=null
  function paint(){
    frame=0
    if(pref.matches||document.hidden)return
    const visible=[]
    for(const card of nodes){
      const b=card.getBoundingClientRect()
      if(b.bottom<0||b.top>innerHeight)continue
      const z=clamp((b.top+b.height*.5-innerHeight*.5)/(innerHeight*.5+b.height*.5),-1,1)
      const u=point?.card===card?2*(point.x-b.left)/b.width-1:0
      const v=point?.card===card?2*(point.y-b.top)/b.height-1:0
      visible.push({card,z,u,v})
    }
    for(const {card,z,u,v} of visible){
      card.style.setProperty('--depth',z.toFixed(3))
      card.style.setProperty('--dx',clamp(u,-1,1).toFixed(3))
      card.style.setProperty('--dy',clamp(v,-1,1).toFixed(3))
    }
  }
  const queue=()=>{if(!frame&&!pref.matches)frame=requestAnimationFrame(paint)}
  const follow=e=>{
    const card=e.target.closest?.(selector)
    point=card?{card,x:e.clientX,y:e.clientY}:null
    queue()
  }
  const clear=()=>{point=null;queue()}
  const events={pointermove:follow,pointerdown:follow,pointerleave:clear,pointerup:clear,pointercancel:clear}
  for(const [name,fn] of Object.entries(events))section.addEventListener(name,fn,{passive:true})
  window.addEventListener('scroll',queue,{passive:true})
  window.addEventListener('resize',queue)
  pref.addEventListener('change',clear)
  queue()
  return ()=>{
    cancelAnimationFrame(frame)
    for(const [name,fn] of Object.entries(events))section.removeEventListener(name,fn)
    window.removeEventListener('scroll',queue);window.removeEventListener('resize',queue)
    pref.removeEventListener('change',clear)
  }
}

// Track a single physical key. Keep hover, touch, pen and cancellation on
// the same path. Native activation, focus and pan gestures remain intact.
export function mountKeys(){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let key
  function reset(){
    if(!key)return
    for(const v of ['--rx','--ry','--glint'])key.style.removeProperty(v)
    key=null
  }
  function point(e){
    const node=e.target.closest?.('.primary,.ghost,header .cv')
    if(node!==key||motion.matches)reset()
    if(!node||motion.matches)return
    key=node
    const box=node.getBoundingClientRect()
    const x=clamp((e.clientX-box.left)/box.width,0,1)
    const y=clamp((e.clientY-box.top)/box.height,0,1)
    const pressure=1+clamp(e.pressure||0,0,1)
    node.style.setProperty('--rx',((.5-y)*9*pressure)+'deg')
    node.style.setProperty('--ry',((x-.5)*11*pressure)+'deg')
    node.style.setProperty('--glint',x*100+'%')
  }
  const listen={pointermove:point,pointerdown:point,pointercancel:reset,pointerup:reset,blur:reset}
  for(const [name,fn] of Object.entries(listen))window.addEventListener(name,fn,{passive:true})
  motion.addEventListener('change',reset)
  return ()=>{
    for(const [name,fn] of Object.entries(listen))window.removeEventListener(name,fn)
    motion.removeEventListener('change',reset);reset()
  }
}
