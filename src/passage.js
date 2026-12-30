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
  const loader=document.getElementById('first-light')
  let onSky,guideReady,guideDirty=true
  const firstSky=new Promise(resolve=>{onSky=resolve})
  // Keep one fully painted frame behind the loader. Resume on the same clock.
  let covered=!!loader,frozen=false
  loader?.addEventListener('closed',()=>{
    covered=false
    previous=0
    request()
  },{once:true})
  const frames=Array.from(root.querySelectorAll('.work-link'),inkFrame).filter(Boolean)
  const sections=stops.map(id=>q('#'+id))
  const index=q('.index')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const connection=navigator.connection
  let paused=motion.matches||!!connection?.saveData
  let width,height,limit,offsets,centres,frame=0,previous=0,guideTime=0,guideFrame=0
  let nextInk=0,coasting=false,priorEntry,priorScroll,wingFrame=0,yieldUntil=0
  let position=-1,time=0,tilt=0,aim=[0,0],x=0,y=0,touch
  let scene,pose,attempted=false,failed=false,dirty=true,sceneTime=0,lastRender=0,settled=false

  function request(){
    if(!frame&&!document.hidden&&!paused&&!frozen)frame=requestAnimationFrame(update)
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
    guideDirty=true
    dirty=true
    request()
  }
  function fallback(){
    onSky()
    failed=true
    root.classList.add('postcard')
    root.classList.remove('live','unfolded')
    scene?.dispose()
    pose=null
    scene=null
    dirty=true
    request()
  }
  function canDrawSky(now){
    try{return scene?.ready(now)!==false}
    catch{fallback();return false}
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
      // Start the star map and its shaders before the larger Three.js
      // module. The butterfly remains independent if the map fails.
      const skyReady=import('./observatory.js').then(({observatory})=>observatory(canvas,gl))
      guideReady=guide.open().then(()=>{guideDirty=true;request()})
      scene=await skyReady
      if(failed)return fallback()
      dirty=true
      request()
    }catch{fallback()}
  }
  function camera(at,now,busy){
    const read=ease((at-1.62)/.86)*(1-ease((at-3.64)/1.33))+ease((at-7.16)/1.14)*(1-ease((at-9)/.78))
    const shade=scene?read*(width<height?.56:.21):ease(at/2.1)*.84
    sky.style.setProperty('--shade',shade.toFixed(3))
    if(scene){
      try{
        sceneTime+=Math.min(.15,Math.max(0,now-lastRender)/1000)
        pose=scene.draw(at,width,height,x,y,sceneTime,busy)
        root.classList.toggle('unfolded',pose.orbit[3]>=.74)
        if(!root.classList.contains('live')){
          root.classList.add('live')
          // A submitted frame can still be waiting on a mobile GPU.
          if(!covered)onSky()
        }
      }catch{fallback()}
    }else{
      sky.style.setProperty('--crop',width<=1024?'1':(1+.56*ease(at/2.3)-.33*ease((at-3)/7)).toFixed(3))
    }
  }
  function composeOpening(scroll){
    const p=clamp(scroll/height)
    const leave=ease((p-.07)/.55)
    const focus=opening.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')
    opening.style.setProperty('--veil',String(1-leave))
    title.style.transform=focus?'none':'translate3d('+(-7*leave)+'%,'+(-16*leave)+'%,0) scale('+(width<=1024?1:1+leave*.56)+')'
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
    index.style.transform=width<=1024
      ?'translateY('+Math.round(28*entry)+'px)'
      :'perspective(1200px) translateZ('+(-260*entry)+'px) rotateY('+(-11*entry)+'deg)'
  }
  function update(now){
    frame=0
    if(paused||document.hidden||frozen)return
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
    const mobile=width<=1024
    const busy=mobile&&(delta!==0||swiping(now))
    // Pace background frames through the easing tail. Never rescale on touch.
    coasting=busy||(coasting&&moving)
    let rendered=false
    // A slow presentation during touch gets a short recovery window. Keep
    // input at display cadence and avoid stacking both GL draws on one frame.
    if(busy&&dt>.028)yieldUntil=now+240
    const recovering=coasting&&now<yieldUntil
    const interval=!scene?0:scene.soft||recovering?48:coasting?32:0
    const available=canDrawSky(now)
    if(dirty||moving||!settled){
      compose(scroll,time)
      if(available&&(now-lastRender>=interval||!moving||!lastRender)){
        camera(time,now,coasting)
        rendered=!!scene
        lastRender=now
        settled=!moving
        dirty=false
      }else settled=false
    }else if(!covered&&available&&scene&&now-lastRender>=(scene.soft?133:busy?66:(time<.2||time>9.94?49:31))){
      camera(time,now,coasting)
      rendered=true
      lastRender=now
    }
    position=scroll
    guideTime+=dt
    // Reuse the previous wing pose between 3D draws. Moving the butterfly
    // still follows the display clock, even when a sky frame is pending.
    const wings=!coasting||available&&!rendered&&now-wingFrame>=(recovering?110:60)
    // During the intro a fence may need many polls. A single butterfly
    // frame is enough until the watch lifts or the model becomes ready.
    if(guideDirty||!covered&&now-guideFrame>=(coasting?0:scene?.soft?48:30)){
      guideDirty=false
      guide.draw(guideTime,width,height,tilt,touch,pose,wings)
      guideFrame=now
      if(wings)wingFrame=now
    }
    if(covered&&settled&&!dirty){
      if(!available||rendered&&!canDrawSky(now))request()
      else if(scene)onSky()
      return
    }
    // Rotate through visible borders as the page slides. Offscreen or
    // already-current rows do not spend this frame's mobile paint budget.
    if(mobile){
      let budget=coasting?1:2
      for(let i=0;i<frames.length&&budget;i++){
        const draw=frames[nextInk]
        nextInk=(nextInk+1)%frames.length
        if(draw(guideTime,coasting))budget--
      }
    }else for(const draw of frames)draw(guideTime)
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
    if(covered||paused||!e.isPrimary)return
    if(touch){touch.x=e.clientX;touch.y=e.clientY}
    if(e.pointerType==='mouse'){
      aim=[e.clientX/width*2-1,e.clientY/height*2-1]
    }else if(touch){
      aim=[Math.tanh((e.clientX-touch.startX)/100)*1.6,Math.tanh((e.clientY-touch.startY)/150)]
    }
  }
  sky.addEventListener('break-freeze',e=>{
    frozen=true
    cancelAnimationFrame(frame)
    frame=0
    release()
    if(!paused)composeOpening(0)
    const snapshot=e.detail?.snapshot
    if(!snapshot||!scene||paused)return
    try{
      scene.draw(0,innerWidth,innerHeight,0,0,sceneTime,false)
      snapshot.getContext('2d').drawImage(canvas,0,0,snapshot.width,snapshot.height)
      snapshot.dataset.painted='1'
    }catch{/* The responsive still is already loaded. */}
  })
  sky.addEventListener('break-release',()=>{
    if(!frozen)return
    frozen=false
    previous=0
    position=-1
    dirty=true
    request()
  })
  canvas.addEventListener('webglcontextlost',fallback)
  function preferences(){
    const next=motion.matches||!!connection?.saveData
    if(next===paused)return
    paused=next
    if(paused)onSky()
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
  if(paused)onSky()
  return firstSky.then(()=>guideReady)
}
