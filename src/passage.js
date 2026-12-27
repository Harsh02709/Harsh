import {butterfly} from './guide.js'
import {sectionTime,stops} from './orbit-shot.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
const approach=(a,b,speed,dt)=>Math.abs(b-a)<.0003?b:mix(a,b,1-Math.exp(-speed*dt))

// Native document scroll remains the authority for history, selection, focus
// and momentum. Only the virtual camera and the photographic plates ease.
export function journey(root,films){
  const q=s=>root.querySelector(s)
  const sky=q('.universe'),canvas=q('.universe canvas'),header=q('header')
  const pace=q('.pace'),title=q('.title'),rail=q('.rail'),rows=title.querySelectorAll('g')
  const guide=butterfly(root)
  const sections=stops.map(id=>q('#'+id))
  const screens=[...root.querySelectorAll('.screen')].map(el=>({
    el,media:el.querySelector('video,img'),figure:el.querySelector('figure')
  }))
  const result=q('.result'),index=q('.index')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const connection=navigator.connection
  let paused=motion.matches||!!connection?.saveData
  let width,height,limit,offsets,centres,frame=0,previous=0,guideTime=0,guideFrame=0
  let position=-1,time=0,tilt=0,aim=[0,0],x=0,y=0,touch
  let scene,attempted=false,failed=false,dirty=true,lastRender=0,settled=false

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
    for(const screen of screens){
      const box=screen.el.getBoundingClientRect()
      screen.middle=box.top+scrollY+box.height/2
      screen.radius=(height+box.height)/2
    }
    if(width!==oldWidth)position=-1
    dirty=true
    request()
  }
  function fallback(){
    failed=true
    root.classList.add('postcard')
    root.classList.remove('live')
    scene?.dispose()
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
  function camera(at,now,moving){
    const shade=ease((at-1.99)/1.22)*(.48+.31*ease((at-3.18)/1.18))*(1.-ease((at-9)/.91))
    sky.style.setProperty('--shade',shade.toFixed(3))
    if(scene){
      try{
        scene.draw(at,width,height,x,y,now,moving)
        root.classList.add('live')
      }catch{fallback()}
    }else{
      sky.style.setProperty('--crop',(1+.56*ease(at/2.3)-.33*ease((at-3)/7)).toFixed(3))
    }
  }
  function compose(scroll,at){
    const p=clamp(scroll/height)
    const leave=ease((p-.07)/.55)
    const focus=!!q('.opening :focus-visible')
    title.style.transform=focus?'none':'translate3d('+(-7*leave)+'%,'+(-16*leave)+'%,0) scale('+(1+leave*.56)+')'
    title.style.opacity=focus?'1':1-ease((p-.075)/.425)
    rail.style.opacity=focus?'1':1-ease(p/.2)
    title.style.pointerEvents=p>.48?'none':''
    rail.style.pointerEvents=p>.21?'none':''
    rows[0].style.transform='translateX('+(-leave*24)+'%)'
    rows[1].style.transform='translateX('+(leave*11)+'%)'
    for(const screen of screens){
      const distance=Math.max(-1,Math.min(1,(screen.middle-scroll-height/2)/screen.radius))
      const falloff=ease((Math.abs(distance)-.02)/.95)
      screen.figure.style.transform='perspective(1300px) translateZ('+(-175*falloff)+'px) rotateX('+(distance*falloff*6)+'deg)'
      screen.media.style.transform='scale('+(1.045+.135*falloff)+') translateY('+(distance*5)+'%)'
    }
    const flow=1-ease((scroll+height-centres[4])/(height*.44))
    result.style.setProperty('--flow',flow.toFixed(3))
    const entry=1-ease((at-1.82)/1.05)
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
    if(dirty||moving||!settled){
      if(!scene?.soft||now-lastRender>46||!moving||dirty){
        compose(scroll,time)
        camera(time,now,moving)
        lastRender=now
        settled=!moving
        dirty=false
      }
    }
    position=scroll
    guideTime+=dt
    if(now-guideFrame>=(scene?.soft?48:30)||!guideFrame){
      guide.draw(guideTime,width,height,tilt,touch)
      guideFrame=now
    }
    request()
  }
  function sync(){
    root.classList.toggle('rest',paused)
    document.documentElement.classList.toggle('still',paused)
    pace.setAttribute('aria-pressed',String(paused))
    pace.setAttribute('aria-label',paused?'Resume motion':'Pause motion')
    pace.querySelector('span').textContent=paused?'Motion off':'Motion on'
    if(paused){
      release()
      for(const el of [title,rail,...rows,index,sky,result,...screens.flatMap(s=>[s.figure,s.media])])el.removeAttribute('style')
      root.classList.remove('live')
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
  pace.onclick=()=>{
    paused=!paused
    films.pause(paused)
    sync()
  }
  function preferences(){
    paused=motion.matches||!!connection?.saveData
    films.pause(paused)
    sync()
  }
  motion.addEventListener('change',preferences)
  connection?.addEventListener?.('change',preferences)
  addEventListener('scroll',scroll,{passive:true})
  addEventListener('pointerdown',e=>{
    if(!paused&&e.isPrimary&&e.button===0&&e.target.closest('.opening,#work,#write')&&!e.target.closest('button,a')){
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
