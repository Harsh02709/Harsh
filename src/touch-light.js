import {palette,trail} from './orbital-light.js'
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

  function clear(){
    cancelAnimationFrame(frame)
    frame=0
    active=null
    path.length=0
    if(layer)layer.hidden=true
    water?.reset()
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
    trail(ctx,path,now,colors)
    if(path.length>1)frame=requestAnimationFrame(draw)
    else layer.hidden=true
  }
  function press(e){
    const target=e.target
    if(disabled()||e.button!==0||!target.closest)return
    if(!e.isPrimary){clear();return}
    if(target.closest(ignore)||target.closest('.scene')&&!target.closest(action))return
    const parent=target.closest('dialog[open]')||document.body
    if(host!==parent){clear();host=parent}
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
    if(last&&now-last.at>130)path.length=0
    path.push({x,y,at:now,distance:(last?.distance||0)+step})
    if(path.length>34)path.shift()
    if(frame||path.length<2)return
    // Allocate only on movement. A plain tap never paints over the page.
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
  function release(e){
    if(active?.id!==e.pointerId)return
    // Native panning cancels the pointer stream but continues sending touches.
    if(e.type==='pointercancel'&&active.touch)return
    active=null
  }
  window.addEventListener('pointerdown',press,passive)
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
