import {orbit,palette,slipstream,trail,waterAt} from './orbital-light.js'

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const key='orbit.tap-phase'

// Preview the next beat on contact, commit on release. Scrolling, idle
// time and cancelled touches never advance the ten-tap cycle.
export function tapCycle(storage,replay=false){
  let count=0
  try{
    if(replay)storage?.removeItem(key)
    const saved=Number(storage?.getItem(key))
    if(Number.isInteger(saved)&&saved>=0&&saved<10)count=saved
  }catch{}
  function strength(tap){
    const t=tap<=5?(tap-1)/4:(10-tap)/5
    return 1-.38*t*t*(3-2*t)
  }
  return {
    next:()=>strength(count+1),
    current:()=>strength(count||10),
    complete(){
      count=(count+1)%10
      try{storage?.setItem(key,String(count))}catch{}
    }
  }
}

const ignore='.signet,.logo,.stick,.boost,.engine-panel,.plate canvas,input,textarea,select,[contenteditable],[inert],:disabled'
const action='button,a,summary,[role="button"]'
// Share up to three ripples with the two sky passes. Positions are UVs,
// radii are in viewport heights. The same timing drives the canvas fallback.
const hits=[]
const contacts=new Float32Array(3*4)
export function wavesAt(now,w,h){
  if(!hits.length)return
  let n=0
  for(const hit of hits){
    if(!hit.sky)continue
    const pulse=waterAt(hit,now)
    if(!pulse)continue
    contacts[n++]=hit.x/w
    contacts[n++]=1-hit.y/h
    contacts[n++]=pulse.radius/h
    contacts[n++]=pulse.amplitude
  }
  if(n)return contacts.fill(0,n)
}

export function installTouch(){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const contrast=matchMedia('(forced-colors: active)')
  const connection=navigator.connection
  const disabled=()=>document.hidden||motion.matches||contrast.matches||connection?.saveData
  let storage
  try{storage=window.sessionStorage}catch{}
  const cycle=tapCycle(storage,performance.getEntriesByType?.('navigation')[0]?.type==='reload')
  const passive={passive:true,capture:true}
  const path=[]
  const tops=new WeakMap()
  let layer,ctx,active,frame=0,previous=0,shift=0,velocity=0,lastScroll=0,colors
  let armedUntil=0,host,failed=false

  function clear(){
    cancelAnimationFrame(frame)
    frame=previous=velocity=armedUntil=lastScroll=0
    path.length=hits.length=0
    active=null
    if(layer)layer.hidden=true
  }
  function arm(target,now){
    const dialog=target.closest('dialog[open]')
    const parent=dialog||document.body
    if(host!==parent){
      clear()
      host=parent
    }
    colors=palette(target)
    armedUntil=now+1300
    tops.set(document,window.scrollY)
  }
  function wake(){
    if(frame||failed)return
    if(!layer){
      layer=document.createElement('canvas')
      layer.className='touch-light'
      layer.setAttribute('aria-hidden','true')
      try{ctx=layer.getContext('2d')}catch{}
      if(!ctx){failed=true;return}
    }
    if(layer.parentNode!==host)host.appendChild(layer)
    layer.hidden=false
    frame=requestAnimationFrame(draw)
  }
  function draw(now){
    frame=0
    if(disabled()||!host.isConnected||host.open===false){clear();return}
    const w=window.innerWidth,h=window.innerHeight
    if(!(w&&h)){clear();return}
    const density=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1250000/(w*h)))
    const width=Math.floor(w*density),height=Math.floor(h*density)
    if(layer.width!==width||layer.height!==height){
      layer.width=width
      layer.height=height
    }
    ctx.setTransform(width/w,0,0,height/h,0,0)
    ctx.clearRect(0,0,w,h)
    const power=cycle.current()
    const dt=previous?Math.min(64,now-previous):0
    previous=now
    velocity*=Math.exp(-dt/124)
    if(Math.abs(velocity)>.018)slipstream(ctx,w,h,shift,velocity,power,colors)
    trail(ctx,path,now,power,colors)
    for(let i=hits.length-1;i>=0;i--){
      if(!orbit(ctx,hits[i],now))hits.splice(i,1)
    }
    if(hits.length||path.length>1||Math.abs(velocity)>.018)wake()
    else{
      layer.hidden=true
      previous=velocity=0
    }
  }
  function track(point,now){
    const x=point.clientX,y=point.clientY
    const last=path.at(-1)
    const step=last?Math.hypot(x-last.x,y-last.y):0
    if(last&&step<2)return
    if(last&&now-last.at>130)path.length=0
    path.push({x,y,at:now,distance:(last?.distance||0)+step})
    if(path.length>34)path.shift()
    if(path.length>1)wake()
  }
  function press(e){
    const target=e.target
    if(disabled()||e.button!==0||!target.closest)return
    if(!e.isPrimary){clear();return}
    if(target.closest(ignore)||target.closest('.scene')&&!target.closest(action)){
      armedUntil=0
      return
    }
    const now=performance.now()
    arm(target,now)
    const strength=cycle.next()
    const control=target.closest(action)
    const hit={x:e.clientX,y:e.clientY,at:now,strength,colors,compact:!!control,
      sky:!control&&!target.closest('.piece,.shell')}
    // Leave the heading, HUD and artwork readable during consecutive taps.
    if(hits.length>=3)hits.shift()
    hits.push(hit)
    active={id:e.pointerId,touch:e.pointerType==='touch',hit,tap:true}
    path.length=0
    track(e,now)
    wake()
  }
  function follow(point){
    const {x,y}=active.hit
    if(Math.hypot(point.clientX-x,point.clientY-y)>10)active.tap=false
    track(point,performance.now())
  }
  function release(e){
    if(!active||active.id!==e.pointerId)return
    // Pointer cancellation hands panning to the browser. Continue following
    // its passive touch samples without committing a tap.
    if(e.type==='pointercancel'){
      active.tap=false
      if(active.touch)return
    }else if(active.tap&&Math.hypot(e.clientX-active.hit.x,e.clientY-active.hit.y)<=10){
      cycle.complete()
    }
    active=null
  }
  function scroll(e){
    const target=e.target
    const top=target===document?window.scrollY:target.scrollTop
    const delta=top-(tops.get(target)??top)
    tops.set(target,top)
    const now=performance.now()
    if(!Number.isFinite(delta)||!delta||disabled()||now>armedUntil||!host)return
    if(active)active.tap=false
    lastScroll=lastScroll||now-16
    const speed=clamp(delta/clamp(now-lastScroll,8,40),-2.8,2.8)
    velocity=velocity*.46+speed*.54
    shift+=delta
    lastScroll=now
    armedUntil=now+350
    wake()
  }
  window.addEventListener('pointerdown',press,passive)
  window.addEventListener('pointermove',e=>{
    if(active&&active.id===e.pointerId)follow(e)
  },passive)
  window.addEventListener('pointerup',release,passive)
  window.addEventListener('pointercancel',release,passive)
  window.addEventListener('touchmove',e=>{
    if(e.touches.length!==1){clear();return}
    if(active?.touch){
      armedUntil=performance.now()+1300
      follow(e.touches[0])
    }
  },passive)
  for(const name of ['touchend','touchcancel']){
    window.addEventListener(name,()=>{if(active?.touch)active=null},passive)
  }
  window.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!disabled()&&e.target.closest&&!e.target.closest(ignore+',.scene')){
      arm(e.target,performance.now())
    }else armedUntil=0
  },passive)
  document.addEventListener('scroll',scroll,passive)
  for(const name of ['pagehide','blur'])window.addEventListener(name,clear)
  document.addEventListener('visibilitychange',clear)
  for(const pref of [motion,contrast,connection])pref?.addEventListener?.('change',clear)
}
