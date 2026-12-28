import {inkFrame} from './iris.js'
import {butterfly} from './guide.js'
import {sectionTime,stops} from './orbit-shot.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
const approach=(a,b,speed,dt)=>Math.abs(b-a)<.0003?b:mix(a,b,1-Math.exp(-speed*dt))

// Native document scroll remains the authority for history, selection, focus
// and momentum. Only the virtual camera eases toward the scroll position.
export function journey(root,swiping){
  const q=s=>root.querySelector(s)
  const sky=q('.universe'),canvas=q('.universe canvas'),header=q('header')
  const opening=q('.opening'),title=q('.title'),rail=q('.rail'),rows=title.querySelectorAll('h1 > span')
  const guide=butterfly(root)
  const frames=Array.from(root.querySelectorAll('.work-link'),inkFrame).filter(Boolean)
  const sections=stops.map(id=>q('#'+id))
  const index=q('.index')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const connection=navigator.connection
  let paused=motion.matches||!!connection?.saveData
  let width,height,limit,offsets,centres,frame=0,previous=0,guideTime=0,guideFrame=0
  let nextInk=0,coasting=false,inkTime=0,priorEntry,priorScroll
  let position=-1,time=0,tilt=0,aim=[0,0],x=0,y=0,touch
  let scene,pose,attempted=false,failed=false,dirty=true,sceneTime=0,lastRender=0,settled=false

  function request(){
    if(!frame&&!document.hidden&&!paused)frame=requestAnimationFrame(update)
  }
  function measure(){
    const oldWidth=width
    width=document.documentElement.clientWidth||innerWidth
    height=innerHeight
    limit=Math.max(1,document.documentElement.scrollHeight-height)
    centres=sections.map(el=>{
      const r=el.getBoundingClientRect()
      return r.top+scrollY+r.height/2
    })
    offsets=centres.map((c,i)=>i===0?0:i===sections.length-1?limit:c-height/2)
    if(width!==oldWidth)position=-1
    dirty=true
    request()
  }
  function fallback(){
    failed=true
    root.classList.add('postcard')
    root.classList.remove('live','unfolded')
    scene?.dispose()
    pose=null
    scene=null
    dirty=true
    request()
  }
  async function start(){
    if(attempted||paused)return
    attempted=true
    try{
      // Let the high-priority poster and the links paint before requesting
      // the orbit textures or a second graphics context for the butterfly.
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      if(paused){attempted=false;return}
      const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'})
      if(!gl)return fallback()
      // The butterfly remains independent if a map fails to decode.
      guide.open()
      const {observatory}=await import('./observatory.js')
      scene=await observatory(canvas,gl)
      if(failed)return fallback()
      dirty=true
      request()
    }catch{fallback()}
  }
  function camera(at,now,moving,busy){
    const read=ease((at-1.62)/.86)*(1-ease((at-3.64)/1.33))+ease((at-7.16)/1.14)*(1-ease((at-9)/.78))
    const shade=scene?read*(width<height?.56:.21):ease(at/2.1)*.84
    sky.style.setProperty('--shade',shade.toFixed(3))
    if(scene){
      try{
        sceneTime+=Math.min(.15,Math.max(0,now-lastRender)/1000)
        pose=scene.draw(at,width,height,x,y,now,moving,sceneTime,busy)
        root.classList.toggle('unfolded',pose.orbit[3]>=.74)
        root.classList.add('live')
      }catch{fallback()}
    }else{
      sky.style.setProperty('--crop',(1+.56*ease(at/2.3)-.33*ease((at-3)/7)).toFixed(3))
    }
  }
  function composeOpening(scroll){
    const p=clamp(scroll/height)
    const leave=ease((p-.07)/.55)
    opening.style.setProperty('--veil',String(1-leave))
    const focus=!!q('.opening :focus-visible')
    title.style.transform=focus?'none':'translate3d('+(-7*leave)+'%,'+(-16*leave)+'%,0) scale('+(1+leave*.56)+')'
    title.style.opacity=focus?'1':1-ease((p-.075)/.425)
    rail.style.opacity=focus?'1':1-ease(p/.2)
    title.style.pointerEvents=p>.48?'none':''
    rail.style.pointerEvents=p>.21?'none':''
    rows[0].style.transform='translateX('+(-leave*24)+'%)'
    rows[1].style.transform='translateX('+(leave*11)+'%)'
  }
  function compose(scroll,at){
    // The opening is fully hidden after the first screen. While the gallery
    // scrolls, avoid repeated focus queries, CSS invalidation and transforms.
    const progress=Math.min(height,scroll)
    if(dirty||priorScroll!==progress)composeOpening(progress)
    priorScroll=progress
    const entry=1-ease((at-1.82)/1.05)
    if(!dirty&&priorEntry===entry)return
    priorEntry=entry
    index.style.transform='perspective(1200px) translateZ('+(-260*entry)+'px) rotateY('+(-11*entry)+'deg)'
  }
  function update(now){
    frame=0
    if(paused||document.hidden)return
    const dt=previous?Math.min(.064,(now-previous)/1000):0
    previous=now
    const scroll=clamp(scrollY/limit)*limit
    const next=sectionTime(offsets,scroll)
    if(position<0||Math.abs(position-scroll)>height*1.3)time=next
    const delta=position<0?0:scroll-position
    const old=time,px=x,py=y
    time=approach(time,next,13,dt)
    tilt=approach(tilt,Math.tanh(delta/35),9,dt)
    x=approach(x,aim[0],8,dt)
    y=approach(y,aim[1]+.47*tilt,8,dt)
    const moving=time!==old||x!==px||y!==py||delta!==0
    // Keep document motion and the ink at the fingertip on the display
    // clock. The two background WebGL contexts can yield on a phone.
    const busy=width<=1024&&swiping(now)
    // Keep the lower resolution through the easing tail. Restore only
    // once, rather than resizing twice right after the finger lifts.
    coasting=busy||(coasting&&moving)
    let rendered=false
    const interval=scene?.soft?47:coasting?31:0
    if(dirty||moving||!settled){
      compose(scroll,time)
      if(dirty||now-lastRender>=interval||!moving){
        camera(time,now,moving,coasting)
        rendered=!!scene
        lastRender=now
        settled=!moving
        dirty=false
      }else settled=false
    }else if(scene&&now-lastRender>=(scene.soft?133:busy?80:(time<.2||time>9.94?49:31))){
      camera(time,now,false,busy)
      rendered=true
      lastRender=now
    }
    position=scroll
    guideTime+=dt
    // Spread the card canvases and the butterfly across the gaps between
    // sky draws. Bound deferral if a slower display has no spare frames.
    if(coasting&&frames.length){
      if(!rendered||now-inkTime>=48){
        frames[nextInk](guideTime)
        nextInk=(nextInk+1)%frames.length
        inkTime=now
      }
    }else for(const draw of frames)draw(guideTime)
    const guideInterval=coasting?(rendered?85:46):scene?.soft?48:30
    if(now-guideFrame>=guideInterval||!guideFrame){
      guide.draw(guideTime,width,height,tilt,touch,pose)
      guideFrame=now
    }
    request()
  }
  function sync(){
    root.classList.toggle('rest',paused)
    document.documentElement.classList.toggle('still',paused)
    if(paused){
      release()
      for(const el of [opening,title,rail,...rows,index,sky])el.removeAttribute('style')
      root.classList.remove('live','unfolded')
    }
    position=-1
    previous=0
    measure()
    start()
  }
  function scroll(){
    if(touch)release()
    header.classList.toggle('solid',scrollY>56)
    request()
  }
  function release(){
    touch=null
    aim=[0,0]
  }
  function move(e){
    if(paused||!e.isPrimary)return
    if(touch){touch.x=e.clientX;touch.y=e.clientY}
    if(e.pointerType==='mouse'){
      aim=[e.clientX/width*2-1,e.clientY/height*2-1]
    }else if(touch){
      aim=[Math.tanh((e.clientX-touch.startX)/100)*1.6,Math.tanh((e.clientY-touch.startY)/150)]
    }
  }
  canvas.addEventListener('webglcontextlost',fallback)
  function preferences(){
    paused=motion.matches||!!connection?.saveData
    sync()
  }
  motion.addEventListener('change',preferences)
  connection?.addEventListener?.('change',preferences)
  addEventListener('scroll',scroll,{passive:true})
  addEventListener('pointerdown',e=>{
    if(!paused&&e.isPrimary&&e.button===0&&e.target.closest('.opening,#work,.flythrough,#profile,#write')&&!e.target.closest('button,a')){
      touch={startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY}
    }
  },{passive:true})
  addEventListener('pointermove',move,{passive:true})
  for(const name of ['pointerup','pointercancel','blur'])addEventListener(name,release)
  document.documentElement.addEventListener('pointerleave',release)
  addEventListener('resize',measure)
  addEventListener('pageshow',measure)
  document.addEventListener('visibilitychange',()=>{previous=0;request()})
  root.addEventListener('focusin',()=>{dirty=true;request()})
  root.addEventListener('focusout',()=>{dirty=true;request()})
  document.fonts?.ready.then(measure)
  if(window.ResizeObserver)new ResizeObserver(measure).observe(root)
  sync()
  scroll()
}
