import {extend,palette,slipstream,trail} from './orbital-light.js'

const ignore='.signet,.logo,.stick,.boost,.engine-panel,.plate canvas,input,textarea,select,[contenteditable],[inert],:disabled'
const action='button,a,summary,[role="button"]'

export function installTouch(){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const contrast=matchMedia('(forced-colors: active)')
  const connection=navigator.connection
  const disabled=()=>document.hidden||motion.matches||contrast.matches||connection?.saveData
  const passive={passive:true,capture:true}
  const strokes=[]
  let layer,ctx,host,active,frame=0
  let busyUntil=0
  let w=window.innerWidth,h=window.innerHeight
  // Avoid forcing layout after the background has updated its CSS.
  window.addEventListener('resize',()=>{
    w=window.innerWidth
    h=window.innerHeight
  },passive)
  let top=0,armedUntil=0,shift=0,speed=0,lastScroll=0

  function clear(){
    cancelAnimationFrame(frame)
    frame=0
    busyUntil=armedUntil=lastScroll=speed=0
    active=null
    strokes.length=0
    if(layer)layer.hidden=true
  }
  function wake(){
    if(frame)return
    if(!layer){
      layer=document.createElement('canvas')
      layer.className='touch-light'
      layer.hidden=true
      layer.setAttribute('aria-hidden','true')
      // Keep this transparent layer in the page compositor. The Android
      // direct drawing path can cover the entire page in black while active.
      try{ctx=layer.getContext('2d',{alpha:true,desynchronized:false})}catch{}
    }
    if(!ctx)return
    if(layer.parentNode!==host)host.appendChild(layer)
    frame=requestAnimationFrame(draw)
  }
  function draw(now){
    frame=0
    if(disabled()||!host.isConnected||host.open===false||!w||!h){clear();return}
    // Android can keep scrolling while touchmove is silent, then deliver
    // one large batch. Use only the unmatched document travel while held.
    // A real sample in the same frame always wins, whichever arrived first.
    if(active?.pan){
      if(!active.fresh&&active.travel){
        const {x,y}=active.last
        trace(x,Math.max(0,Math.min(h,y-active.travel)),performance.now())
      }
      active.travel=0
      active.fresh=false
    }
    const density=Math.min(window.devicePixelRatio||1,w<=1024?1:1.5,Math.sqrt(600000/(w*h)))
    const width=Math.floor(w*density),height=Math.floor(h*density)
    // Browser chrome changes the viewport repeatedly during a mobile pan.
    // Scale the existing buffer through small changes instead of clearing
    // and reallocating it on every step of the toolbar animation.
    if(Math.abs(layer.width-width)>width*.08||Math.abs(layer.height-height)>height*.08||!layer.width||!layer.height){
      layer.width=width
      layer.height=height
    }
    ctx.setTransform(layer.width/w,0,0,layer.height/h,0,0)
    ctx.clearRect(0,0,w,h)
    const velocity=speed*Math.exp(-Math.max(0,now-lastScroll)/124)
    const scrolling=Math.abs(velocity)>.018
    if(scrolling)slipstream(ctx,w,h,shift,velocity)
    for(let i=strokes.length-1;i>=0;i--){
      const {path,colors}=strokes[i]
      trail(ctx,path,now,colors)
      if(!path.length)strokes.splice(i,1)
    }
    if(scrolling||strokes.length){
      if(layer.hidden)layer.hidden=false
      frame=requestAnimationFrame(draw)
    }else layer.hidden=true
  }
  // Only user-driven document motion supplies streaks. Measuring the actual
  // scroll includes momentum and keeps both edges in sync through reversals.
  function arm(){
    top=window.scrollY
    armedUntil=performance.now()+420
  }
  function scroll(e){
    if(e.target!==document||disabled())return
    const now=performance.now(),y=window.scrollY,delta=y-top
    top=y
    if(!delta||host!==document.body)return
    if(active?.pan&&Math.abs(delta)<h*.8){
      active.travel+=delta
    }else if(!armedUntil||now>armedUntil)return
    const dt=lastScroll?Math.max(8,Math.min(64,now-lastScroll)):16
    const next=Math.max(-2.8,Math.min(2.8,delta/dt))
    speed=now-lastScroll>100||next*speed<=0?next:.46*speed+.54*next
    busyUntil=now+155
    lastScroll=now
    shift+=delta
    armedUntil=now+250
    wake()
  }
  function press(e,point=e){
    const target=e.target
    if(disabled()||!target.closest)return
    if(point===e){
      if(!e.isPrimary){clear();return}
      if(e.button!==0)return
    }
    armedUntil=0
    if(target.closest(ignore)||target.closest('.scene')&&!target.closest(action))return
    const parent=target.closest('dialog[open]')||document.body
    if(host!==parent){clear();host=parent}
    top=window.scrollY
    active={id:e.pointerId,touch:point!==e||e.pointerType==='touch',pan:point!==e,travel:0,fresh:false,
      path:[],colors:palette(target),
      last:{x:point.clientX,y:point.clientY,at:performance.now(),distance:0}}
  }
  function follow(point){
    if(!active||disabled()){clear();return}
    active.fresh=true
    active.travel=0
    if(!trace(point.clientX,point.clientY,performance.now()))return
    wake()
  }
  function trace(x,y,now){
    const {last,path}=active
    const next=extend(path,last,x,y,now)
    if(next===last)return
    if(active.touch)busyUntil=now+155
    active.last=next
    if(!strokes.includes(active)){
      if(strokes.length===3)strokes.shift()
      strokes.push(active)
    }
    if(active.touch&&host===document.body)armedUntil=now+420
    return true
  }
  function release(e){
    if(!active||active.id!==e.pointerId)return
    // Native panning cancels the pointer stream but continues sending touches.
    if(e.type==='pointercancel'&&active.touch){
      active.pan=true
      active.fresh=false
      return
    }
    if(e.type==='pointerup')follow(e)
    active=null
  }
  window.addEventListener('pointerdown',press,passive)
  // A second swipe can interrupt kinetic scrolling before the browser
  // delivers another pointerdown. Start from the real touch in that case.
  window.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){clear();return}
    if(!active?.touch||active.pan)press(e,e.touches[0])
  },passive)
  window.addEventListener('wheel',e=>{
    if(e.ctrlKey||disabled()||!e.target.closest||e.target.closest(ignore+',.scene,dialog[open]')){
      armedUntil=0
      return
    }
    if(host!==document.body){clear();host=document.body}
    if(performance.now()>=armedUntil)arm()
    else armedUntil=performance.now()+420
  },passive)
  document.addEventListener('scroll',scroll,passive)
  window.addEventListener('pointermove',e=>{
    if(!active||active.id!==e.pointerId)return
    for(const point of e.getCoalescedEvents?.()||[])follow(point)
    follow(e)
  },passive)
  window.addEventListener('pointerup',release,passive)
  window.addEventListener('pointercancel',release,passive)
  window.addEventListener('touchmove',e=>{
    if(e.touches.length!==1){clear();return}
    if(active?.touch)follow(e.touches[0])
  },passive)
  window.addEventListener('touchend',e=>{
    if(!active?.touch)return
    if(e.changedTouches?.length===1)follow(e.changedTouches[0])
    active=null
  },passive)
  for(const name of ['touchcancel','pagehide','blur'])window.addEventListener(name,clear)
  document.addEventListener('visibilitychange',clear)
  for(const pref of [motion,contrast,connection])pref?.addEventListener?.('change',clear)
  // Tell the background when a drag or momentum scroll needs the frame.
  // End this before the tail finishes fading. A tap never changes quality.
  return now=>now<busyUntil
}
