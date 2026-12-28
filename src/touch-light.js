import {palette,slipstream,trail} from './orbital-light.js'
import {contactWater} from './contact-water.js'

const ignore='.signet,.logo,.stick,.boost,.engine-panel,.plate canvas,input,textarea,select,[contenteditable],[inert],:disabled'
const action='button,a,summary,[role="button"]'

export function installTouch(){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const contrast=matchMedia('(forced-colors: active)')
  const connection=navigator.connection
  const disabled=()=>document.hidden||motion.matches||contrast.matches||connection?.saveData
  const passive={passive:true,capture:true}
  const path=[]
  let layer,ctx,host,colors,active,water,frame=0
  let top=0,armedUntil=0,shift=0,speed=0,lastScroll=0

  function clear(){
    cancelAnimationFrame(frame)
    frame=0
    armedUntil=lastScroll=speed=0
    active=null
    path.length=0
    if(layer)layer.hidden=true
    water?.reset()
  }
  function wake(){
    if(frame)return
    if(!layer){
      layer=document.createElement('canvas')
      layer.className='touch-light'
      layer.setAttribute('aria-hidden','true')
      try{ctx=layer.getContext('2d')}catch{}
    }
    if(!ctx)return
    if(layer.parentNode!==host)host.appendChild(layer)
    layer.hidden=false
    frame=requestAnimationFrame(draw)
  }
  function draw(now){
    frame=0
    const w=window.innerWidth,h=window.innerHeight
    if(disabled()||!host.isConnected||host.open===false||!w||!h){clear();return}
    const density=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1250000/(w*h)))
    const width=Math.floor(w*density),height=Math.floor(h*density)
    if(layer.width!==width||layer.height!==height){
      layer.width=width
      layer.height=height
    }
    ctx.setTransform(width/w,0,0,height/h,0,0)
    ctx.clearRect(0,0,w,h)
    const velocity=speed*Math.exp(-Math.max(0,now-lastScroll)/124)
    const scrolling=Math.abs(velocity)>.018
    if(scrolling)slipstream(ctx,w,h,shift,velocity)
    if(path.length>1)trail(ctx,path,now,colors)
    if(scrolling||path.length>1)frame=requestAnimationFrame(draw)
    else layer.hidden=true
  }
  // Only user-driven document motion supplies streaks. Measuring the actual
  // scroll includes momentum and keeps both edges in sync through reversals.
  function arm(){
    top=window.scrollY
    armedUntil=performance.now()+420
  }
  function scroll(e){
    if(e.target!==document||disabled())return
    const now=performance.now(),delta=window.scrollY-top
    top=window.scrollY
    if(!delta||host!==document.body||!armedUntil||now>armedUntil)return
    const dt=lastScroll?Math.max(8,Math.min(64,now-lastScroll)):16
    const next=Math.max(-2.8,Math.min(2.8,delta/dt))
    speed=now-lastScroll>100||next*speed<=0?next:.46*speed+.54*next
    lastScroll=now
    shift+=delta
    armedUntil=now+250
    wake()
  }
  function press(e){
    const target=e.target
    if(disabled()||e.button!==0||!target.closest)return
    if(!e.isPrimary){clear();return}
    armedUntil=0
    if(target.closest(ignore)||target.closest('.scene')&&!target.closest(action))return
    const parent=target.closest('dialog[open]')||document.body
    if(host!==parent){clear();host=parent}
    top=window.scrollY
    const contact=target.closest('.contact-water')
    if(contact){
      water??=contactWater(contact)
      water.press(e)
    }
    colors=palette(target)
    active={id:e.pointerId,touch:e.pointerType==='touch',contact}
    path.length=0
    path.push({x:e.clientX,y:e.clientY,at:performance.now(),distance:0})
  }
  function follow(point){
    if(disabled()){clear();return}
    const x=point.clientX,y=point.clientY,now=performance.now()
    const last=path.at(-1)
    const step=last?Math.hypot(x-last.x,y-last.y):0
    if(last&&step<2)return
    if(active.contact)water.drag(point)
    if(active.touch&&host===document.body)armedUntil=now+420
    if(last&&now-last.at>130)path.length=0
    path.push({x,y,at:now,distance:(last?.distance||0)+step})
    if(path.length>34)path.shift()
    if(path.length>1)wake()
  }
  function release(e){
    if(active?.id!==e.pointerId)return
    // Native panning cancels the pointer stream but continues sending touches.
    if(e.type==='pointercancel'&&active.touch)return
    active=null
  }
  window.addEventListener('pointerdown',press,passive)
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
    if(active?.id===e.pointerId)follow(e)
  },passive)
  window.addEventListener('pointerup',release,passive)
  window.addEventListener('pointercancel',release,passive)
  window.addEventListener('touchmove',e=>{
    if(e.touches.length!==1){clear();return}
    if(active?.touch)follow(e.touches[0])
  },passive)
  window.addEventListener('touchend',()=>{if(active?.touch)active=null},passive)
  for(const name of ['touchcancel','pagehide','blur'])window.addEventListener(name,clear)
  document.addEventListener('visibilitychange',clear)
  for(const pref of [motion,contrast,connection])pref?.addEventListener?.('change',clear)
}
