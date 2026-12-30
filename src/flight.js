import {backlight} from './sunward.js'
import {exposure,horizon,insertion} from './capture.js'
import {intercept,tourRoute} from './flyby.js'
import {attachStick,propulsion,swipePitch,swipeYaw} from './pilot.js'
import {motionAudio} from './audio.js'
import {recordFrame} from './instruments.js'
import {governor,softwareGL} from './quality.js'
import {cell,tileSize,atlasURL} from './atlas.js'
import {worlds,rng,engine,clamp,smooth,fiction,firstFiction} from './worlds.js'
import {flightAssets} from './flightAssets.js'
const tau=2*Math.PI
const sectorSize=680
// Match sky.cpp while the engine is loading, including unsigned sector IDs.
// Otherwise the first rebuild can replace the entire procedural star system.
function mix(x){
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return x^(x>>>16)
}
export const sectorKey=(i,j,k)=>(engine?.sector(i,j,k)??mix(mix(i)^mix(j+167)^mix(k+19509)))>>>0

// An initial conjunction gives the pilot an immediately recognisable landmark.
// Beyond it, jittered sectors are stable in all directions, including behind you.
export function neighbourhood(X,Y,Z,start,compact=false){
  const seed=worlds[start].seed
  const random=rng(seed^0xc32f)
  const show=[16,20,42,21,32,49,5,18].filter(id=>id!==start)
  const companion=start===2?16:show[Math.floor(random()*show.length)]
  const paired=['ringed','twins','polar'].includes(worlds[start].form)
  const cluster=[
    [compact?16:78,compact?84:41,408,paired?112:106,start],
    [compact?-325:-519,compact?-270:158,1020,compact?76:98,companion],
    [1097,-384,344,72,start===20?32:20],
    [-1130,742,392,63,start===5?42:5]
  ]
  for(let i=X-3;i<=X+3;i++)for(let j=Y-3;j<=Y+3;j++)for(let k=Z-3;k<=Z+3;k++){
    if(!i&&!j&&(k===0||k===1))continue
    const key=sectorKey(i,j,k)
    const r=rng(key)
    if(r()<.60)continue
    const id=firstFiction+((key>>>0)%fiction.length)
    if(id===start||id===companion)continue
    const axis=n=>(n+r()*.49-.245)*sectorSize
    const x=axis(i),y=axis(j),z=axis(k)
    // Protect the opening sightline, regardless of which sector the pilot returns from.
    if(z>0&&z<2360&&Math.abs(x)<z*1.04&&Math.abs(y)<z*1.32)continue
    const size=68+69*r()
    if(cluster.slice(0,4).some(([a,b,c,s])=>Math.hypot(x-a,y-b,z-c)<1.25*(s+size)))continue
    cluster.push([x,y,z,size,id])
  }
  return cluster
}

export function projectedRadius(radius,range,focus){
  if(range<=0)return 0
  // Angular silhouette of a sphere viewed from outside. Limit only the
  // final metres of the approach, when the limb fills the viewport.
  return focus*radius/Math.sqrt(Math.max(radius*radius*.21,range*range-radius*radius))
}
// Flight draws circular impostors and orthographic spheres. Only their
// centres use perspective division. Using camera Z for their size as well
// makes Earth swell back over the pilot just before leaving the viewport.
export function projectBody(point,radius,range,w,h,focus){
  if(!point||range>3400)return null
  const [x,y]=point,r=projectedRadius(radius,range,focus)
  if(r<focus*.015||x< -1.2*r||x>w+1.2*r||y< -1.2*r||y>h+1.2*r)return null
  return {x,y,r,d:range}
}
// Screen-space reservations include the rings, atmosphere and the
// additional safety margin of nearby spheres. Use the same selection
// for rendering, picking, route selection and labels.
export function sightlines(input,focus,tracked=null){
  const visible=[]
  // During a cleared orbit, an off-axis neighbour can have less projected
  // depth without being closer. Reserve the orbit subject's silhouette first.
  for(const p of input.sort((a,b)=>Number(b===tracked)-Number(a===tracked)||a.d-b.d||a.id-b.id)){
    const bound=p.r*(1.23+.26*Math.min(1,(p.r/focus)**2))
    let margin=Infinity
    for(const q of visible){
      if(q.id===p.id){margin=-1;break}
      margin=Math.min(margin,Math.hypot(q.x-p.x,q.y-p.y)-q.bound-bound-focus*.02)
    }
    if(margin<=0)continue
    const t=clamp(margin/(focus*.077),0,1)
    visible.push({...p,bound,fade:t*t*(3-2*t)})
  }
  return visible
}
function sunlight(){
  const sun=document.createElement('canvas')
  sun.width=sun.height=768
  const g=sun.getContext('2d')
  g.translate(384,384)
  function glow(height,stops){
    g.save();g.scale(1,height)
    const grad=g.createRadialGradient(0,0,0,0,0,384)
    for(const [offset,color] of stops)grad.addColorStop(offset,color)
    g.fillStyle=grad;g.fillRect(-384,-384,768,768);g.restore()
  }
  glow(1,[[0,'#fff'],[.027,'#fff9d9'],[.071,'#ffcf8de6'],[.18,'#ff974365'],[.57,'#ff6b2521'],[1,'#ff591100']])
  glow(.012,[[0,'#fff'],[.14,'#fff4dca1'],[1,'#ffaf4100']])
  return sun
}
export function flight(canvas,stick,navigate,flyHUD,start,art,layer,steering,mode){
  const ctx=canvas.getContext('2d',{alpha:false}),keys=new Set()
  const rand=rng(worlds[start].seed),sun=sunlight()
  const dots=Array.from({length:368},()=>[rand()*900-450,rand()*900-450,rand()*900-450,rand()])
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const gl=layer.getContext('webgl2',{alpha:true,antialias:false})
  const adapt=softwareGL(gl)?governor(.58,.79):governor(.68)
  let quality=adapt(0)
  let w,h,pixel,focus,old=0,raf,yaw=0,pitch=0,forward=0,side=0,frame=0,time=0
  let lift=0,rudder=0,lastTarget=null
  let capture,impactId,drag,found=[],target=start,joystick=[0,0],ux=0,uy=0,uz=0,bank=0,turn=0,manual=false
  let lastSector='',cluster=[],ended=false,view,assets
  let resizePending=true,entering=false,compact
  const guide=steering.current
  let launch=guide.launch,revealAt
  let tour,destination,canBack,orbit=null
  function setOrbit(id){
    if(id===orbit)return
    orbit=id;guide.setOrbit(id==null?null:{id,canBack})
  }
  function beginLeg(pose,preferred,direction=1,fast=false){
    const leg=tour(pose,cluster,direction,preferred,fast)
    if(!leg)return false
    setOrbit(null)
    destination=leg.target
    canBack=leg.canBack
    guide.path=leg.path
    guide.elapsed=0
    assets?.load(destination.id,192)
    return true
  }
  guide.startAuto=()=>{
    if(guide.path||entering||capture||!guide.pose||drag||guide.boost||keys.size||stick.classList.contains('held'))return
    tour=tourRoute()
    if(beginLeg(guide.pose,found.find(p=>p.id===target))){
      manual=true
      forward=side=lift=rudder=turn=0
      guide.track(true)
    }
  }
  guide.stepAuto=direction=>{
    if(orbit!=null&&guide.path&&!entering&&!capture)beginLeg(guide.pose,null,direction,true)
  }
  guide.stopAuto=takeOver
  function enter(body){
    if(entering||capture)return
    entering=true
    takeOver();blur()
    navigate(body.id,body)
  }
  const captureOrbit=e=>{capture=e.detail;entering=!!capture}
  canvas.addEventListener('capture-orbit',captureOrbit)
  const sky=new Image(),atlas=new Image()
  sky.src='./cinema/cosmos.webp'
  atlas.src=atlasURL
  const ready=v=>{
    if(ended){v?.dispose();return}
    view=v;assets=flightAssets(art,view,w<700)
    resizePending=true
    if(focus)assets.load(start,focus*.38*Math.max(1,pixel))
  }
  function resize(){
    resizePending=false
    const box=canvas.getBoundingClientRect()
    if(w&&(w!==box.width||h!==box.height))blur()
    w=box.width;h=box.height;pixel=Math.min(devicePixelRatio,1.6,2080/Math.max(w,h))*quality
    if(!w||!h)return
    // Rotating the device changes the projection, never the orbit centre.
    compact??=w<h
    const width=Math.floor(w*pixel),height=Math.floor(h*pixel)
    if(canvas.width!==width)canvas.width=width
    if(canvas.height!==height)canvas.height=height
    ctx.setTransform(pixel,0,0,pixel,0,0)
    focus=Math.min(w*1.08,h*.99)
    lastSector=''
    view?.resize(w,h,pixel,focus)
  }
  resize()
  if(gl){
    import('./system.js').then(m=>{if(!ended)ready(m.flightView(layer,art,mode))}).catch(()=>ready(null))
  }else ready(null)
  const offset=x=>((x+450)%900+900)%900-450
  // A full key press or pointer tap can fall between two rendered frames.
  function takeOver(){
    if(guide.path){guide.path=null;guide.track(false);setOrbit(null)}
  }
  const keydown=e=>{
    if(document.querySelector('dialog[open],.transit,.flight-options[aria-expanded=true],header [aria-expanded=true]')||e.target.closest('input,textarea,select,.engine-panel'))return
    if(!/^(Key[WASDC]|Arrow(Up|Right|Down|Left)|Space|Shift(Left|Right))$/.test(e.code))return
    if(e.code==='Space'&&e.target.closest('button,a'))return
    e.preventDefault()
    takeOver();manual=true;keys.add(e.code)
  }
  const keyup=e=>keys.delete(e.code)
  const pad=attachStick(stick,(x,y)=>{takeOver();manual=true;joystick=[x,y]})
  function blur(){
    steering.current.boost=false;steering.current.boostId=null
    keys.clear();pad.release();drag=null
    lift=forward=side=turn=bank=rudder=0
  }
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0){if(drag)drag.d=Infinity;return}
    const wakeOnly=!!canvas.closest('.quiet')||!!document.querySelector('.flight-options[aria-expanded=true]')
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0,wakeOnly};canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.d&&Math.hypot(dx,dy)<5)return
    takeOver();manual=true
    yaw=swipeYaw(yaw,dx);pitch=swipePitch(pitch,dy)
    turn=clamp(turn+dx*.026,-1,1)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:drag.d+Math.hypot(dx,dy)}
  }
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    if(!drag.wakeOnly&&!drag.d&&!stick.classList.contains("held")&&!steering.current.boost){
      const bounds=canvas.getBoundingClientRect()
      const hit=found.find(p=>p.fade>.1&&Math.hypot(p.x-e.clientX+bounds.left,p.y-e.clientY+bounds.top)<Math.max(23,p.r+6))
      if(hit)enter(hit)
    }
    drag=null
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null}
  const input=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const approach=(v,input,dt)=>engine?.approach(v,input,dt)??(v+input*dt*9)/(1+dt*9)
  function draw(ms){
    raf=requestAnimationFrame(draw)
    if(ms-old<15)return
    if(document.hidden||document.querySelector('dialog[open],.flight-options[aria-expanded=true],header [aria-expanded=true]')){blur();old=0;return}
    const nextQuality=adapt(old?ms-old:0)
    if(resizePending||quality!==nextQuality){quality=nextQuality;resize()}
    if(w<1||h<1){old=0;return}
    const dt=old?Math.min(.09,(ms-old)*.001):.016;old=ms

    // Keep drawing under the fading wormhole. Resizing clears both canvases,
    // and the worker can return the first detailed body during that fade.
    const paused=entering||!!document.querySelector('.transit')
    if(paused)blur()
    else time+=dt
    // Pull the live camera back from Earth's limb. The last launch frame
    // and the first interactive frame use this same camera and materials.
    if(launch){
      const t=paused?clamp((ms-launch.started)/launch.duration,0,1):1
      const near=1-smooth(clamp((t-.26)/.74,0,1))
      ux=near*(compact?16:78)*.64
      uy=near*(compact?84:41)*.64
      uz=near*408*.64
      yaw=-near*.25;pitch=near*.40
      if(!paused){launch=null;guide.ridge=null}
    }
    const boost=keys.has('ShiftLeft')||keys.has('ShiftRight')||steering.current.boost
    if(boost)manual=true
    const [throttle,strafe,climb]=propulsion(
      clamp(input('KeyW','KeyS')+joystick[1],-1,1),input('KeyD','KeyA'),input('Space','KeyC'),boost,!!steering.current.boost)
    forward=approach(forward,throttle,dt)
    side=approach(side,strafe,dt)
    lift=approach(lift,climb,dt)
    rudder=approach(rudder,joystick[0],dt*1.7)
    const rotate=clamp(input('ArrowRight','ArrowLeft')+rudder,-1,1)
    yaw+=dt*1.36*rotate
    pitch=clamp(pitch+dt*1.36*input('ArrowUp','ArrowDown'),-1.48,1.48)
    const previous=guide.pose
    let pathSpeed=0,pathBank=0
    if(guide.path){
      if(keys.size||stick.classList.contains('held')||boost||paused){
        takeOver()
      }else{
        manual=true
        const pose=guide.path(guide.elapsed)
        guide.elapsed+=Math.min(.1,dt)
        pathSpeed=Math.hypot(ux-pose.x,uy-pose.y,uz-pose.z)/Math.max(.001,dt)
        ux=pose.x;uy=pose.y;uz=pose.z
        yaw=pose.yaw;pitch=pose.pitch;pathBank=pose.bank
        forward=side=lift=rudder=0
        setOrbit(pose.orbiting?destination.id:null)
        if(pose.done&&!beginLeg(pose))takeOver()
      }
    }
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
    const drift=paused||manual||reduced.matches?0:50*Math.exp(-time*.92)
    const vz=forward+drift,vx=side,vy=lift
    if(!paused){
      // Move on the camera's orthogonal axes even when looking up or down.
      ux+=dt*((vz*cp-vy*sp)*sy+vx*cy)
      uy+=dt*(vz*sp+vy*cp)
      uz+=dt*((vz*cp-vy*sp)*cy-vx*sy)
    }
    // Stop at the first contact even if one boost frame would carry the
    // camera through the limb. Render that exact pose once for the handoff.
    const impact=previous&&!paused&&!guide.path&&intercept(previous,{x:ux,y:uy,z:uz},cluster)
    if(impact){ux=impact.x;uy=impact.y;uz=impact.z}
    const velocity=pathSpeed+Math.hypot(vz,vx,vy)
    turn*=Math.exp(-6*dt)
    bank=approach(bank,clamp(pathBank+.005*side+.88*rotate+turn,-1,1),dt)
    guide.pose={x:ux,y:uy,z:uz,yaw,pitch}
    guide.bank=bank;guide.pitch=clamp(pitch*.65+vy/220-vz/680,-1.1,1.1);guide.thrust=Math.min(1,velocity/220)
    motionAudio(bank,guide.thrust)
    if(reduced.matches){
      guide.pilot.style.removeProperty('--bank')
      guide.pilot.style.removeProperty('--thrust')
    }else{
      guide.pilot.style.setProperty('--bank',bank.toFixed(3))
      guide.pilot.style.setProperty('--thrust',Math.min(1,velocity/220).toFixed(3))
    }
    const project=(x,y,z)=>{
      const d=sy*x+cy*z,D=d*cp+y*sp
      if(D<1)return null
      return [w*.5+focus*(cy*x-sy*z)/D,h*.5-focus*(cp*y-sp*d)/D,D]
    }
    const style=mode?.current??(art?'eclipse':'vista')
    ctx.fillStyle=style==='eclipse'?'#1a080f':style==='moon'?'#051533':'#02040d';ctx.fillRect(0,0,w,h)
    if(sky.naturalWidth){
      const tile=Math.max(w*2.48,h*3.5)
      const bearing=start===2?0:(worlds[start].seed%37)/37
      const left=-(.5+((yaw/tau+bearing)%1+1)%1)*tile+w*.5
      const top=h*.5-tile*.25+pitch*tile*.068
      ctx.globalAlpha=style==='eclipse'?.34:style==='moon'?.49:.69
      for(let j=0;j<=1;j++)ctx.drawImage(sky,left+j*tile,top,tile,tile*.5)
      ctx.globalAlpha=1
    }
    // A distant reference star follows the sky. The system key remains
    // outside the initial field of view, behind and to the left of the pilot.
    const light=project(-248,w<h?393:277,1000)
    if(light&&style!=='vista'){
      backlight(ctx,style,light[0],light[1],focus*.051,reduced.matches?0:time)
    }else if(light){
      const s=focus*.135
      ctx.globalCompositeOperation='screen';ctx.drawImage(sun,light[0]-s,light[1]-s,2*s,2*s);ctx.globalCompositeOperation='source-over'
    }
    const X=Math.round(ux/sectorSize),Y=Math.round(uy/sectorSize),Z=Math.round(uz/sectorSize)
    const key=[X,Y,Z].join()
    if(lastSector!==key){
      lastSector=key;cluster=neighbourhood(X,Y,Z,start,compact)
    }
    found=[];let best=Infinity
    for(const [a,b,c,r,id] of cluster){
      const dx=a-ux,dy=b-uy,dz=c-uz
      const pt=project(dx,dy,dz)
      if(!pt)continue
      const disc=projectBody(pt,r,Math.hypot(dx,dy,dz),w,h,focus)
      if(!disc)continue
      found.push({...disc,id,radius:r,centre:[a,b,c],
        phase:(Math.atan2(a-ux,c-uz)-Math.atan2(a,c))/tau,
        elevation:Math.atan2(b-uy,Math.hypot(a-ux,c-uz))-Math.atan2(b,Math.hypot(a,c))})
    }
    const subject=orbit==null?null:found.find(p=>p.id===orbit&&p.centre.every((v,i)=>v===destination.centre[i]))
    found=sightlines(found,focus,subject)
    if(capture){
      const {target:chosen,start,duration}=capture
      capture.limb??=horizon(chosen.id)
      const time=clamp((ms-start)/duration,0,1)
      // Never enlarge a 128px atlas tile to fill the display while a
      // worker or the fallback projector is still baking its first map.
      const detailed=view?.has(chosen.id)||assets?.tile(chosen.id)
      if(!detailed)assets?.load(chosen.id,420)
      const pose=insertion(chosen,capture.limb,w,h,detailed?time:Math.min(.17,time))
      for(const p of found){
        p.x=pose.x+(p.x-chosen.x)*pose.zoom
        p.y=pose.y+(p.y-chosen.y)*pose.zoom
        p.r*=pose.zoom
        if(p.id===chosen.id){
          p.x=pose.x;p.y=pose.y;p.r=chosen.r*pose.zoom
          p.phase+=.067*time*time
          p.fade=1;p.d=Math.min(p.d,1200)
        }
      }
      capture.ready=!!detailed&&time>=.8
    }
    target=null
    for(const {x,y,d,id,fade} of found){
      if(fade<.1||x<0||x>w||y<0||y>h)continue
      const rank=Math.hypot(x-w/2,y-h/2)/focus+.00036*d
      if(rank<best){best=rank;target=id}
    }
    if(subject)target=orbit
    let high=0
    for(const p of found){
      if(p.x<-p.r*1.2||p.y<-p.r*1.2||p.x>w+p.r*1.2||p.y>h+p.r*1.2)continue
      // Start warming before the atlas cell reaches native size. Keep
      // a loaded mesh on screen through small changes in frame budget.
      const footprint=p.r*Math.max(1,pixel)
      if(footprint<28||high>=4||p.d>2120||p.fade<.1)continue
      high++;assets?.load(p.id,footprint)
      p.gpu=view?.has(p.id)&&p.fade>.98
    }
    for(let j=found.length-1;j>=0;j--){
      const {x,y,r,d,id,gpu,fade}=found[j]
      const t=r*1.2
      ctx.globalAlpha=fade*clamp((3400-d)/1100,0,1)
      if(!gpu&&r>45&&worlds[id].kind!=='lunar'){
        const glow=ctx.createRadialGradient(x,y,r*.986,x,y,r*1.11)
        glow.addColorStop(0,(style==='eclipse'?'#ff6826':style==='moon'?'#85cfff':id===2?'#469aff':worlds[id].sky)+'40')
        glow.addColorStop(1,'#060a1700')
        if(worlds[id].form==='sphere'){
          ctx.fillStyle=glow;ctx.fillRect(x-r*1.14,y-r*1.14,r*2.28,r*2.28)
        }
      }
      if(gpu)continue
      const tile=assets?.tile(id)
      if(tile)ctx.drawImage(tile,x-t,y-t,2*t,2*t)
      else if(atlas.naturalWidth){
        const [col,row]=cell(id)
        ctx.drawImage(atlas,col*tileSize,row*tileSize,tileSize,tileSize,x-t,y-t,2*t,2*t)
      }
    }
    ctx.globalAlpha=1
    // Rotate the world-space key into the camera frame once for all materials.
    const forwardSun=-.87*sy-.29*cy
    view?.draw(found,w,h,focus,reduced.matches?0:time,[-.87*cy+.29*sy,.47*cp-forwardSun*sp,-forwardSun*cp-.47*sp])
    if(launch&&guide.ridge){
      // Do not expose empty WebGL buffers or a low-res enlargement while
      // shaders compile. The atlas can take over if maps are running late.
      const t=clamp((ms-launch.started)/launch.duration,0,1)
      const earth=found.find(p=>p.id===start)
      if(earth&&(earth.gpu||assets?.tile(start)||(t>.57&&atlas.naturalWidth)))revealAt??=Math.max(t,.34)
      if(revealAt!=null){
        const fade=smooth(clamp((t-revealAt)/clamp(.97-revealAt,.01,.32),0,1))
        guide.ridge.style.opacity=String(1-fade)
      }
    }
    if(capture?.ready&&capture.gate&&!capture.gate.plate){
      capture.gate.plate=exposure(canvas,view?layer:null)
    }
    // Foreground ice crystals have finite exposure. No rock sprites.
    if(!reduced.matches){
      const dx=vx*focus*.024,dy=vy*focus*.024
      ctx.lineWidth=1.05
      for(const [x,y,z,l] of dots){
        const p=project(offset(x-ux),offset(y-uy),offset(z-uz-time*2.8))
        if(!p||p[0]<0||p[0]>w||p[1]<0||p[1]>h||p[2]>400)continue
        const k=1/p[2]
        ctx.globalAlpha=clamp((400-p[2])*.00155*l,0,.48)
        ctx.strokeStyle=style==='eclipse'?'#ffb679':style==='moon'?'#b0f1ff':l>.56?'#ffe7ce':'#aad4ff'
        ctx.beginPath();ctx.moveTo(p[0],p[1])
        ctx.lineTo(p[0]+dx*k-(p[0]-w*.5)*(.7+.037*vz)*k,p[1]-dy*k-(p[1]-h*.5)*(.7+.037*vz)*k)
        ctx.stroke()
      }
    }
    ctx.globalAlpha=1
    if(impact){
      entering=true
      impactId=impact.body[4]
      blur()
      const plate=reduced.matches?null:exposure(canvas,view?layer:null)
      navigate(impactId,{impact:true,plate})
      return
    }
    const labels=canvas.closest('.quiet')||paused?[]:flightLabels(found,target,w,h)
    ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=6;ctx.textAlign='center'
    for(const label of labels){
      ctx.fillStyle=label.id===target?'#fff':'#d1d9e5';ctx.globalAlpha=label.opacity
      ctx.font=(label.id===target?'650 15px':'500 14px')+' Buenard, Georgia, serif'
      ctx.fillText(worlds[label.id].name,label.x,label.y)
      if(label.id!==target){
        ctx.fillStyle='#ffc296'
        ctx.fillRect(label.x-1.5,label.y+6,3,3)
      }
    }
    ctx.restore()
    guide.targets=found
    if(!view)recordFrame(canvas,null)
    if(target!==lastTarget||!(frame++%5)){
      lastTarget=target;flyHUD(target,Math.round(velocity))
    }
  }
  function lose(){
    if(ended)return
    assets?.dispose()
    layer.hidden=true
    ready(null)
  }
  layer.hidden=false
  layer.addEventListener('webglcontextlost',lose)
  const ro=new ResizeObserver(()=>{resizePending=true});ro.observe(canvas);raf=requestAnimationFrame(draw)
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur)
  return ()=>{
    ended=true
    layer.removeEventListener('webglcontextlost',lose)
    if(impactId!=null)view?.transfer(impactId)
    else if(capture)view?.transfer(capture.target.id)
    assets?.dispose();cancelAnimationFrame(raf);ro.disconnect();window.removeEventListener('keydown',keydown)
    window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)
    canvas.removeEventListener('capture-orbit',captureOrbit)
    canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null
    canvas.onlostpointercapture=null;pad.dispose()
    document.removeEventListener('visibilitychange',blur)
  }
}
// Draw the focus label first. Keep other names apart and out of the HUD.
export function flightLabels(nearFirst,target,width,height){
  const result=[]
  const max=width<550?2:width<920?3:5
  const featured=nearFirst.find(item=>item.id===target)
  const ordered=featured?[featured,...nearFirst]:nearFirst
  for(const p of ordered){
    if(result.length>=max)break
    if(p.fade<.1)continue
    const primary=p.id===target
    if(!primary&&(p.d>1180||p.r<(p.d<310?9:25)))continue
    const x=p.x
    let y=p.y-p.r-12
    const half=worlds[p.id].name.length*4.8+12
    const overlaps=()=>nearFirst.some(q=>p!==q&&Math.hypot(Math.max(0,Math.abs(x-q.x)-half),Math.max(0,Math.abs(y-q.y-6)-9))<q.r+2)
    if(primary&&overlaps())y-=22
    if(x<half||x>width-half||y<height*.229||y>height*.72)continue
    if(!primary&&Math.abs(x-width/2)<half+52&&y>height*.42)continue
    if(result.some(q=>p.id===q.id||Math.abs(y-q.y)<35&&Math.abs(x-q.x)<q.half+half))continue
    if(overlaps())continue
    result.push({x,y,id:p.id,half,opacity:primary?1:clamp((1180-p.d)/220,.04,.84)})
  }
  return result
}
