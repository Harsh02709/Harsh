import {cameraMove,reliefPass} from './dive'
import React,{useEffect,useRef} from 'react'
import {FastForward} from 'lucide-react'
import {clamp,smooth,engine,initEngine} from './worlds.js'
import {streams,projectTrail,makeLens,filaments,vein} from './optics.js'
import {Moth} from './Moth'
import './journey.css'

export const durations={launch:4920,warp:3850,land:5120,approach:2100}
const progress=(v,a,b)=>smooth(clamp((v-a)/(b-a),0,1))
let panorama,iris,cloud,cachedCylinder
const wisps=[]
export function prepareLens(){
  if(panorama||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  panorama=new Image()
  panorama.onload=()=>{
    const bake=async()=>{
      iris=makeLens(panorama,innerWidth<680?420:640)
      await initEngine()
      if(engine?.tunnelMap){
        const tex=document.createElement('canvas')
        tex.width=1024;tex.height=512
        const ctx=tex.getContext('2d')
        ctx.drawImage(panorama,0,0,1024,512)
        const map=ctx.getImageData(0,0,1024,512).data
        new Uint8Array(engine.memory.buffer,engine.tunnelMap(),map.length).set(map)
        cachedCylinder=cylinder()
      }
    }
    if(window.requestIdleCallback)requestIdleCallback(bake,{timeout:900})
    else setTimeout(bake,0)
  }
  panorama.onerror=()=>{panorama=null}
  panorama.src='./cinema/cosmos.webp'
}

export function prepareClouds(){
  if(cloud)return
  cloud=new Image()
  cloud.onload=()=>{
    for(let i=0;i<4;i++){
      const sheet=document.createElement('canvas')
      sheet.width=768;sheet.height=512
      const c=sheet.getContext('2d')
      c.drawImage(cloud,(i%2)*cloud.width*.45,Math.floor(i/2)*cloud.height*.32,cloud.width*.53,cloud.height*.68,0,0,768,512)
      c.globalCompositeOperation='destination-in'
      c.scale(384,256)
      const g=c.createRadialGradient(1,1,.16,1,1,1)
      g.addColorStop(0,'black');g.addColorStop(.55,'#000b');g.addColorStop(1,'#0000')
      c.fillStyle=g;c.fillRect(0,0,2,2)
      wisps.push(sheet)
    }
  }
  cloud.src='./maps/clouds.webp'
}

function cylinder(){
  if(!iris||!engine?.lens)return
  const side=innerWidth<760?488:704
  const ptr=engine.lens(side,side)
  if(!ptr)return
  const film=document.createElement('canvas')
  film.width=film.height=side
  const ctx=film.getContext('2d')
  const pixels=new ImageData(new Uint8ClampedArray(engine.memory.buffer,ptr,4*side*side),side,side)
  return travel=>{
    engine.traverse(4096*travel*.38,travel*1410)
    ctx.putImageData(pixels,0,0)
    return film
  }
}
function bloom(ctx,x,y,size,stops){
  const grad=ctx.createRadialGradient(x,y,0,x,y,size)
  for(const [p,col] of stops)grad.addColorStop(p,col)
  ctx.fillStyle=grad
  ctx.fillRect(x-size,y-size,size*2,size*2)
}
function tunnel(ctx,w,h,t,dust,projection,glow){
  const ds=Math.min(w,h),radius=Math.hypot(w,h)*.63
  const dive=progress(t,.1,.52),exit=progress(t,.67,.94),accel=progress(t,.04,.91)
  const x=Math.sin(7*t)*w*.063*dive,y=Math.cos(9*t)*h*.058*dive
  ctx.fillStyle='#01030a';ctx.fillRect(-w,-h,w*2,h*2)
  ctx.translate(x,y)
  ctx.rotate(-.14-.26*accel)
  if(panorama?.naturalWidth){
    ctx.globalAlpha=.76
    ctx.drawImage(panorama,-radius*2,-radius,radius*4,radius*2)
  }
  const lensSize=ds*(.145+.18*progress(t,0,.32)+1.75*progress(t,.24,.61)**2)
  ctx.globalAlpha=1
  if(iris)ctx.drawImage(iris,-3.4*lensSize,-3.4*lensSize,lensSize*6.8,lensSize*6.8)
  bloom(ctx,0,0,lensSize*1.03,[[0,'#01030a'],[.79,'#01030a'],[.93,'#050c19'],[.98,'#8eceff99'],[1,'#ffb04c00']])
  const scale=radius*(.73+.45*dive+exit*1.15)
  const mix=progress(t,.225,.435)
  if(mix&&projection){
    ctx.globalAlpha=mix
    ctx.drawImage(projection(accel),-scale,-scale,2*scale,2*scale)
  }
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=.85
  const throat=(1-mix)*lensSize+mix*scale*.081
  // Scatter along the apparent rim, with the shadowed half on the cool side.
  for(let i=0;i<3;i++){
    const a=3.3*i+.4+accel
    bloom(ctx,Math.cos(a)*throat,Math.sin(a)*throat,throat*1.22,
      [[0,i===1?'#ffba69ba':'#89d0ff9a'],[.12,i===1?'#ff752635':'#2c7fff45'],[1,'#00000000']])
  }
  const depth=progress(t,.05,.8)
  const current=progress(t,.23,.47)*(1-progress(t,.76,.95))
  filaments(ctx,glow,scale,accel,current,glow.width===192?17:31)
  ctx.lineCap='round'
  for(let i=0;i<dust.length;i++){
    const p=dust[i]
    if(current>0&&i%3!==0){
      // Each particle has a stable phase along a filament, not a new random
      // position every frame. Fast foreground sparks leave longer trails.
      const phase=(i%23)*2.39996
      const z=.16+((p.z+5-accel*p.speed*2.3)%1)*2.6
      const a=phase+.31*Math.sin((i%23)*72.7)+.092*Math.sin(p.angle)
      const [x,y]=vein(a,z,accel,phase,.24*p.radius)
      if(Math.abs(x*scale)>w*.76||Math.abs(y*scale)>h*.93)continue
      const [u,v]=vein(a,z+p.length*.79,accel,phase,.24*p.radius)
      ctx.strokeStyle=i%4===0?'#ffc47c':i%5===0?'#72acff':'#effcff'
      ctx.globalAlpha=current*clamp((2.76-z)*1.54,0,1)*(.43+.57*p.weight/1.3)
      ctx.lineWidth=clamp(.77*p.weight/z,.35,2.5)
      ctx.beginPath();ctx.moveTo(x*scale,y*scale);ctx.lineTo(u*scale,v*scale);ctx.stroke()
      if(current>.84)continue
    }
    const z=1-((p.z+accel*1.84*p.speed)%1)
    const span=p.length*(.11+1.4*depth)
    const spin=.43*accel+.38*Math.sin(5*t)
    const [x0,y0]=projectTrail(p.angle,z,spin,p.radius)
    const [x1,y1]=projectTrail(p.angle,z+span,spin,p.radius)
    const [xm,ym]=projectTrail(p.angle,z+span*.5,spin,p.radius)
    const k=throat*(1+.29*depth)
    if(Math.abs(x1*k)>w*.8||Math.abs(y1*k)>h*.85)continue
    ctx.strokeStyle=y0>.35?(p.weight>.71?'#fff1d3':'#ff8936'):(p.weight>.71?'#e5f8ff':'#6ca6ff')
    ctx.globalAlpha=clamp((1-z)*4,0,1)*(.29+.54*dive)
    ctx.lineWidth=p.weight*clamp(.24/z,.65,3)
    ctx.beginPath();ctx.moveTo(x0*k,y0*k)
    ctx.quadraticCurveTo(xm*k,ym*k,x1*k,y1*k);ctx.stroke()
  }
  ctx.globalAlpha=progress(t,.39,.59)*(1-progress(t,.61,.82))
  bloom(ctx,0,0,throat*2.8,[[0,'#fff7d9'],[.21,'#e9d9bb'],[.39,'#829cbe8f'],[1,'#18345200']])
  // A circular aperture opens onto the destination. The sky is progressively
  // cut out of this overlay so the real, already mounted flight meshes take over.
  if(t>.46){
    const f=progress(t,.5,.98),hole=throat*(.24+f*f*6.5)
    ctx.globalCompositeOperation='destination-out'
    ctx.globalAlpha=progress(t,.46,.65)
    bloom(ctx,0,0,hole,[[0,'#000'],[.77,'#000'],[1,'#0000']])
    ctx.globalCompositeOperation='source-over'
    ctx.globalCompositeOperation='screen'
    ctx.globalAlpha=(1-f)*.55
    // Split only the edge of the aperture to model off-axis dispersion.
    for(const [offset,colour] of [[-1.7,'#88ceff'],[1.7,'#ffae6c']]){
      ctx.strokeStyle=colour;ctx.lineWidth=1.22
      ctx.beginPath();ctx.arc(offset,0,hole*.91,0,Math.PI*2);ctx.stroke()
    }
  }
  ctx.globalCompositeOperation='source-over'
}
function descent(ctx,w,h,t,dust,world,relief){
  ctx.save()
  const R=Math.max(w,h),fire=progress(t,.15,.43)*(1-progress(t,.58,.82))
  const lower=progress(t,.24,.9)
  ctx.rotate(.32*(1-progress(t,.15,.83)))
  // A curved strip of atmosphere sweeps up across the camera.
  const base=h*(.98-1.89*progress(t,.09,.59))
  const curve=2.6*R
  const sky=ctx.createRadialGradient(0,base+curve,curve+.65*h,0,base+curve,curve-.62*h)
  const air=world.id===2?'#669fce':world.sky
  for(const [p,color] of [[0,'#00000000'],[.30,air+'58'],[.44,air+'bf'],[.484,'#ffdeb7'],[.49,'#fff3ce'],[.508,air],[.87,'#193555'],[1,'#10223d']])sky.addColorStop(p,color)
  ctx.globalAlpha=progress(t,.18,.4)*(1-progress(t,.54,.78))
  ctx.fillStyle=sky
  ctx.fillRect(-R,-R,R*2,R*2)
  ctx.restore()
  relief(ctx,w,h,t)
  ctx.globalCompositeOperation='screen'
  // Project feathered cloud billboards on offset paths past the lens.
  // Each near puff occludes only its portion of the mountain silhouette.
  if(wisps.length){
    for(let i=0;i<9;i++){
      const age=(t-.245-.036*i)*2.95
      if(age<=0||age>=1)continue
      const distance=1.17-age,size=R*.94/distance
      const x=Math.cos(i*2.4)*w*.26/distance,y=Math.sin(i*2.4)*h*.18/distance+h*(.49-age*.75)
      ctx.globalAlpha=Math.sin(Math.PI*age)**2*.66
      ctx.drawImage(wisps[i%4],x-size*.5,y-size/3,size,size*.667)
    }
  }
  ctx.lineCap='round'
  for(let j=0;j<dust.length;j+=4){
    const p=dust[j]
    const z=1-((p.z+lower*1.6*p.speed)%1)
    const len=p.length*(.4+fire*1.8)
    const x=Math.cos(p.angle)*p.radius*w*.13,y=Math.sin(p.angle)*p.radius*h*.11
    const a=.13+z,b=a+len
    ctx.globalAlpha=fire*.39*(1-z)
    ctx.lineWidth=clamp(.8*p.weight/a,.4,3)
    ctx.strokeStyle=p.weight>.7?'#fffcd4':'#ff9b58'
    ctx.beginPath();ctx.moveTo(x/a,y/a);ctx.lineTo(x/b,y/b);ctx.stroke()
  }
  ctx.globalAlpha=fire*.56
  bloom(ctx,0,h*.08,R*.44,[[0,'#ffe5c3d0'],[.33,'#ff7f321f'],[1,'#ff7f3200']])
  ctx.globalCompositeOperation='source-over'
}

// Ascend through a curved atmosphere. Each scan line samples its own
// chord on a spherical shell. The planet recedes as the camera climbs.
function ascent(ctx,w,h,t,map,dust){
  const rise=progress(t,.04,.81),fade=progress(t,.65,1)
  ctx.rotate(-.14*(1-rise))
  const r=Math.max(w,h)*(2.22-1.86*rise)
  const y=h*(.26-.65*rise)+r
  ctx.globalAlpha=progress(t,.12,.42)
  ctx.fillStyle='#02050c';ctx.fillRect(-w,-h,w*2,h*2)
  for(let i=0;i<dust.length;i+=3){
    const p=dust[i]
    ctx.fillStyle='#ebf3ff';ctx.globalAlpha=rise*p.weight*.62
    ctx.fillRect(Math.sin(p.angle)*w*p.z,Math.cos(p.angle)*h*p.z,1.4,1.4)
  }
  ctx.globalAlpha=progress(t,.08,.34)*(1-fade)
  const limb=ctx.createRadialGradient(0,y,r*.94,0,y,r*1.1)
  for(const [u,c] of [[0,'#0b192e'],[.3,'#448bd9'],[.38,'#cde9ff'],[.4,'#7ec4ff'],[.52,'#226fc967'],[1,'#1b559000']])limb.addColorStop(u,c)
  ctx.fillStyle=limb;ctx.fillRect(-w,-h,w*2,h*2)
  if(map.naturalWidth){
    ctx.save();ctx.beginPath();ctx.arc(0,y,r,0,Math.PI*2);ctx.clip()
    for(let j=Math.max(-h,Math.floor(y-r));j<Math.min(h,y+r);j+=3){
      const v=Math.max(-1,Math.min(1,(j-y)/r)),half=r*Math.sqrt(1-v*v)
      const sy=(.5+Math.asin(v)/Math.PI)*(map.height-4)
      ctx.drawImage(map,map.width*(.21+t*.06),sy,map.width*.49,4,-half,j,2*half,3.3)
    }
    const shade=ctx.createRadialGradient(.19*r,y-.94*r,0,0,y,r*1.46)
    shade.addColorStop(0,'#bedfff24');shade.addColorStop(.32,'#0d234ba8');shade.addColorStop(.68,'#020611ee');shade.addColorStop(1,'#030914')
    ctx.fillStyle=shade;ctx.fillRect(-w,-h,w*2,h*2);ctx.restore()
  }
  ctx.globalCompositeOperation='screen'
  bloom(ctx,r*.12,y-.99*r,.23*r,[[0,'#fff4cb'],[.07,'#ffb066a6'],[.33,'#fd82302b'],[1,'#ad681200']])
  ctx.globalCompositeOperation='source-over'
}

export function Journey({trip,skip,skipRef}){
  const ref=useRef()
  const {world,kind,started}=trip,land=kind==='land'
  const duration=durations[kind]
  useEffect(()=>{
    const destination=new Image()
    const gate={}
    const reset=cameraMove(trip,duration,gate)
    const relief=land?reliefPass(world):null
    if(kind==='launch'&&!trip.plane)destination.src='./maps/earth.webp'
    if(kind==='warp'||trip.plane)prepareLens()
    const canvas=ref.current,ctx=canvas.getContext('2d')
    const dust=kind==='approach'?null:streams(world.seed,innerWidth<680?680:1380)
    const glow=document.createElement('canvas')
    glow.width=glow.height=innerWidth<680?192:304
    let raf,w,h,projection,last=0
    const resize=()=>{
      const ratio=Math.min(1.4,devicePixelRatio,1880/Math.max(innerWidth,innerHeight))
      w=canvas.width=Math.round(canvas.clientWidth*ratio)
      h=canvas.height=Math.round(canvas.clientHeight*ratio)
    }
    const draw=now=>{
      const t=clamp((now-started)/duration,0,1)
      if(t<1)raf=requestAnimationFrame(draw)
      if(now-last<16||document.hidden)return
      last=now
      ctx.setTransform(1,0,0,1,w/2,h/2)
      ctx.globalAlpha=1;ctx.clearRect(-w/2,-h/2,w,h)
      if(kind==='approach'){
        canvas.parentElement.style.opacity=String(progress(t,0,.13)*(1-progress(t,.8,1)))
        const fade=1-progress(t,.65,.98)
        const lift=progress(t,.49,.95)
        if(gate.plate){
          const zoom=1+lift*.245
          ctx.save()
          ctx.globalAlpha=fade
          ctx.translate(-lift*w*.047,-lift*h*.047)
          ctx.rotate(-lift*.041)
          ctx.drawImage(gate.plate,-w*zoom/2,-h*zoom/2,w*zoom,h*zoom)
          ctx.restore()
        }else if(t>.51){
          ctx.globalAlpha=progress(t,.51,.605)*fade
          ctx.fillStyle='#030710';ctx.fillRect(-w/2,-h/2,w,h)
        }
        // First light breaks over the measured horizon. Keep the terrain
        // visible through the flare while the orbit renderer takes over.
        const air=world.id===2?'#4ca5ff':world.sky
        const shine=progress(t,.39,.565)*(1-progress(t,.61,.89))
        const reach=Math.hypot(w,h)
        ctx.save()
        ctx.globalCompositeOperation='screen'
        ctx.globalAlpha=shine
        ctx.translate(w*(.13-.02*lift),-h*(.17+.095*lift))
        ctx.rotate(-lift*.041)
        bloom(ctx,0,0,reach*.31,[[0,'#fff'],[.021,'#fff1d2'],[.06,'#ffcd9ad9'],[.19,air+'7a'],[.54,air+'21'],[1,air+'00']])
        ctx.scale(1,.013)
        bloom(ctx,0,0,reach*.46,[[0,'#fff'],[.11,'#ffd9aba1'],[.36,air+'55'],[1,air+'00']])
        ctx.restore()
      }
      else if(kind==='launch'&&!trip.plane)ascent(ctx,w,h,t,destination,dust)
      else if(land)descent(ctx,w,h,t,dust,world,relief)
      else{
        if(!projection&&t>.16)projection=cachedCylinder
        // Enter the ray-mapped throat only after crossing the homepage photon ring.
        const u=trip.plane?.29+Math.max(0,t-.29)*.925:t
        if(!trip.plane||t>.29)tunnel(ctx,w,h,u,dust,projection,glow)
      }
    }
    resize()
    const ro=new ResizeObserver(resize);ro.observe(canvas)
    raf=requestAnimationFrame(draw)
    return ()=>{reset();cancelAnimationFrame(raf);ro.disconnect()}
  },[trip])
  return <div className={'transit '+kind+(trip.plane?' gravity-dive':'')} style={{'--duration':duration+'ms'}}>
    <canvas aria-hidden="true" ref={ref} className="tunnel"/>
    {kind!=='approach'&&<div className="travelling"><Moth action="fly"/></div>}
    <div className="passage" role="status"><span>{land?'Atmospheric entry':trip.plane?'Event horizon':kind==='approach'?'Capturing orbit':kind==='launch'?'Leaving the ridge':'Wormhole transit'}</span>{world.name}</div>
    <button ref={skipRef} className="skip" onClick={skip}><FastForward size={16}/>Skip</button>
  </div>
}
