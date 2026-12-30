import {ribbon,sample,paintRibbon,paintEdges,edgeThreshold} from './orbital-light.js'

const passive={capture:true,passive:true}
const outside='.fracture-screen,#first-light,.signet,.logo,.stick,.boost,.engine-panel,.plate canvas,input,textarea,select,[contenteditable],[inert],:disabled'
function eligible(node){
  if(!node?.closest||node.closest(outside))return false
  return !node.closest('.scene')||!!node.closest('a,button,summary,[role="button"]')
}

// One transparent, intentionally small drawing surface. Only this layer is
// upscaled. The sky, typography and links never pass through it.
function overlay(){
  const canvas=document.createElement('canvas')
  canvas.className='touch-light'
  canvas.setAttribute('aria-hidden','true')
  canvas.hidden=true
  let ctx
  try{ctx=canvas.getContext('2d',{alpha:true,desynchronized:false})}catch{}
  if(!ctx)return null
  // The drawing routines balance save/restore, so the CSS pixel transform
  // survives between frames until a resize or context restoration.
  let viewWidth,viewHeight
  canvas.oncontextrestored=()=>{viewWidth=0}
  function resize(w,h){
    const ratio=Math.min(w<=1024 ? .8 : 1,Math.sqrt(320000/(w*h)))
    const width=Math.floor(w*ratio),height=Math.floor(h*ratio)
    if(!canvas.width||!canvas.height||Math.abs(width-canvas.width)>width*.1||Math.abs(height-canvas.height)>height*.1){
      canvas.width=width
      canvas.height=height
    }
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    viewWidth=w;viewHeight=h
  }
  function prepare(parent,w,h){
    if(canvas.parentNode!==parent)parent.appendChild(canvas)
    if(w!==viewWidth||h!==viewHeight)resize(w,h)
    ctx.clearRect(0,0,w,h)
    return ctx
  }
  return {canvas,prepare}
}

export function installTouch(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const contrast=matchMedia('(forced-colors: active)')
  const network=navigator.connection
  // Check preferences at gesture start. Change events reset active strokes
  // without reading media queries after every frame's style updates.
  const disabled=()=>document.hidden||reduce.matches||contrast.matches||network?.saveData
  let w=window.innerWidth,h=window.innerHeight
  let surface,parent,gesture,frame=0,busyUntil=0
  let scrollTop=0,armed=0,lastScroll=0,velocity=0,distance=0
  const fading=[]
  // A link may synthesize a click after a horizontal loop has returned
  // to its starting point. Track the maximum excursion, not just the lift.
  let drag
  function trackLink(node,point){
    const link=node?.closest?.('.work-link')
    drag=link?{link,x:point.clientX,y:point.clientY,moved:false}:null
  }
  function checkDrag(point){
    if(drag&&!drag.moved&&Math.hypot(point.clientX-drag.x,point.clientY-drag.y)>12)drag.moved=true
  }
  window.addEventListener('click',e=>{
    if(e.detail>0&&drag?.moved&&e.target.closest?.('.work-link')===drag.link)e.preventDefault()
    drag=null
  },true)
  function reset(){
    if(frame)cancelAnimationFrame(frame)
    frame=armed=busyUntil=lastScroll=velocity=0
    gesture=null
    fading.length=0
    if(surface)surface.canvas.hidden=true
  }
  function schedule(){
    if(frame)return
    if(surface===undefined)surface=overlay()
    if(surface)frame=requestAnimationFrame(draw)
  }
  function draw(now){
    frame=0
    if(document.hidden||!parent?.isConnected||parent.open===false||!w||!h)return reset()
    const ctx=surface.prepare(parent,w,h)
    const speed=velocity*Math.exp(-Math.max(0,now-lastScroll-18)/135)
    const fast=Math.abs(speed)>edgeThreshold
    if(fast)paintEdges(ctx,w,h,distance,speed)
    let active=fast
    if(gesture){
      followPan()
      active=paintRibbon(ctx,gesture.line,now,gesture.source==='touch')||active
      gesture.fresh=false
    }
    for(let i=fading.length-1;i>=0;i--){
      if(paintRibbon(ctx,fading[i],now))active=true
      else fading.splice(i,1)
    }
    const visible=active||(gesture?.source==='touch'&&gesture.line.knots.length>1)
    if(surface.canvas.hidden===visible)surface.canvas.hidden=!visible
    if(active)schedule()
  }

  function begin(node,point,source,id){
    if(gesture&&surface&&!surface.canvas.hidden)schedule()
    if(disabled()||!eligible(node)){gesture=null;armed=0;return}
    const host=node.closest('dialog[open]')||document.body
    if(parent!==host){reset();parent=host}
    const now=performance.now()
    gesture={source,id,line:ribbon(node,point.clientX,point.clientY,now),pan:source==='touch',
      travel:0,changed:now,fresh:false}
    scrollTop=window.scrollY
    armed=0
  }
  function input(point){
    const now=performance.now()
    // A repeated coordinate can arrive while native scrolling is the
    // only source of movement. Keep any unconsumed delta in that case.
    if(!sample(gesture.line,point.clientX,point.clientY,now))return
    gesture.fresh=true
    gesture.travel=0
    if(gesture.source!=='mouse')busyUntil=now+135
    if(parent===document.body)armed=now+350
    schedule()
  }
  // Consume each native delta once, only if no touch position arrived.
  // Retain the displayed bend when the next real sample moves sideways.
  function followPan(){
    if(gesture.fresh||Math.abs(gesture.travel)<2)return
    const {line,travel,changed}=gesture
    gesture.travel=0
    const last=line.knots.at(-1)
    sample(line,last.x,Math.max(0,Math.min(h,last.y-travel)),changed)
  }
  function end(point){
    if(point)input(point)
    else followPan()
    if(gesture.line.knots.length>1){
      if(fading.length===2)fading.shift()
      fading.push(gesture.line)
      schedule()
    }
    gesture=null
  }

  // Touch events own the whole gesture on phones, including the period
  // after Chrome cancels pointer events. Never consume scroll or pinch.
  const listen=(type,fn)=>window.addEventListener(type,fn,passive)
  listen('touchstart',e=>{
    if(e.touches.length!==1)return reset()
    trackLink(e.target,e.touches[0])
    begin(e.target,e.touches[0],'touch',e.touches[0].identifier)
  })
  listen('touchmove',e=>{
    if(e.touches.length!==1)return reset()
    checkDrag(e.touches[0])
    if(gesture?.source==='touch'||gesture?.source==='pointer-touch')input(e.touches[0])
  })
  listen('touchend',e=>{
    if(gesture?.source==='touch'||gesture?.source==='pointer-touch')end(e.changedTouches?.[0])
  })
  listen('pointerdown',e=>{
    if(!e.isPrimary)return reset()
    if(e.button!==0||gesture?.source==='touch')return
    if(e.pointerType==='touch')trackLink(e.target,e)
    else drag=null
    begin(e.target,e,e.pointerType==='touch'?'pointer-touch':e.pointerType,e.pointerId)
  })
  const matches=e=>gesture&&gesture.source!=='touch'&&gesture.id===e.pointerId
  listen('pointermove',e=>{
    if(e.pointerType==='touch'&&e.isPrimary)checkDrag(e)
    // Before native panning starts, Chrome may send several horizontal
    // pointer positions between touchmoves. Reuse the same stroke.
    if(!matches(e)&&!(gesture?.source==='touch'&&e.pointerType==='touch'&&e.isPrimary))return
    for(const point of e.getCoalescedEvents?.()||[])input(point)
    input(e)
  })
  listen('pointercancel',e=>{
    if(!matches(e))return
    if(gesture.source==='pointer-touch'){
      gesture.pan=true
      gesture.fresh=false
      // Pointer-only browsers may send no lift after native cancellation.
      // Accept consecutive scroll updates, then retire the orphan stroke.
      armed=performance.now()+350
    }else end()
  })
  listen('pointerup',e=>{if(matches(e))end(e)})

  listen('wheel',e=>{
    if(e.ctrlKey||disabled()||!eligible(e.target)||e.target.closest('.scene,dialog[open]')){
      armed=0
      return
    }
    if(parent!==document.body){reset();parent=document.body}
    const now=performance.now()
    if(now>=armed)scrollTop=window.scrollY
    armed=now+300
  })
  document.addEventListener('scroll',e=>{
    if(e.target!==document||parent!==document.body||document.hidden)return
    const now=performance.now(),top=window.scrollY,dy=top-scrollTop
    scrollTop=top
    if(gesture?.source==='pointer-touch'&&gesture.pan&&now>armed)gesture=null
    if(!dy||(!gesture?.pan&&(!armed||now>armed)))return
    if(Math.abs(dy)>h*.8){velocity=armed=0;return}
    const elapsed=now-lastScroll
    const dt=!lastScroll||elapsed>100?16.67:Math.max(8,elapsed)
    const rate=Math.max(-3,Math.min(3,dy/dt))
    velocity=elapsed>100||velocity*rate<=0?rate:velocity*.36+rate*.64
    distance+=dy
    lastScroll=now
    armed=now+240
    busyUntil=now+135
    if(gesture?.pan&&!gesture.fresh){
      gesture.travel+=dy
      gesture.changed=now
    }
    if(gesture?.pan||Math.abs(velocity)>edgeThreshold)schedule()
  },passive)
  listen('resize',()=>{w=window.innerWidth;h=window.innerHeight})
  for(const event of ['touchcancel','pagehide','hollow-break'])listen(event,reset)
  // Focus leaving a child link during a pan is not a window blur.
  window.addEventListener('blur',reset)
  document.addEventListener('visibilitychange',reset)
  for(const setting of [reduce,contrast])setting.addEventListener('change',reset)
  network?.addEventListener?.('change',()=>{if(network.saveData)reset()})
  return now=>now<busyUntil
}
