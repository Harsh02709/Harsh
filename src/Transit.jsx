import React,{useEffect,useRef} from 'react'
import {clamp,rng,smooth} from './worlds.js'
import {makeLens,projectTrail,streams} from './optics.js'
import './transit.css'

export const transitTime=1540
let lens,scheduled=false
// Use the local stellar panorama once, after the first scene has painted.
export function prepareLens(){
  if(scheduled||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  scheduled=true
  const sky=new Image()
  const create=()=>{lens=makeLens(sky,innerWidth<680?448:704)}
  sky.onload=()=>window.requestIdleCallback?requestIdleCallback(create,{timeout:1800}):setTimeout(create,90)
  sky.onerror=()=>{scheduled=false}
  sky.src='./maps/milky-way.webp'
}

function paintTunnel(canvas,seed,small){
  const ctx=canvas.getContext('2d')
  const compact=small||innerWidth<680
  const dust=streams(seed,compact?385:950)
  const begin=performance.now()
  let animation,last=0,w,h,radius
  const resize=()=>{
    const pixel=Math.min(devicePixelRatio,small?1.75:1.3)
    // The opening portal is scaled by CSS. Measure its untransformed box.
    w=canvas.width=Math.max(1,Math.round(canvas.clientWidth*pixel))
    h=canvas.height=Math.max(1,Math.round(canvas.clientHeight*pixel))
    radius=Math.min(w,h)*(small?.35:.27)
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas);resize()
  const render=now=>{
    animation=requestAnimationFrame(render)
    if(now-last<15||document.hidden)return
    last=now
    const t=clamp((now-begin)/(small?1240:transitTime),0,1)
    const velocity=smooth(t)
    const zoom=small?1:.66+.45*smooth(clamp(t*3,0,1))+3.8*clamp((t-.73)/.27,0,1)**3
    const size=radius*zoom
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h)
    ctx.translate(w*.5,h*.5)
    ctx.rotate(.26*velocity-.14)
    // A dark lens, warm on one limb and cool on the other.
    const halo=ctx.createRadialGradient(0,0,.68*size,0,0,2.6*size)
    halo.addColorStop(0,'#010206')
    halo.addColorStop(.16,'#26384c')
    halo.addColorStop(.18,'#587594')
    halo.addColorStop(.21,'#162132')
    halo.addColorStop(1,'#03040a00')
    ctx.fillStyle=halo;ctx.fillRect(-w,-h,w*2,h*2)
    ctx.globalCompositeOperation='lighter'
    if(lens)ctx.drawImage(lens,-size*3.4,-size*3.4,size*6.8,size*6.8)
    ctx.lineCap='round'
    for(const p of dust){
      const z=1-((p.z+velocity*p.speed)%1)
      const spin=.46*velocity+.04*t
      const len=p.length*(.45+Math.sin(Math.PI*t))
      const [x,y]=projectTrail(p.angle,z,spin,p.radius)
      const [u,v]=projectTrail(p.angle,z+len,spin,p.radius)
      if(Math.abs(u)*size>w*.77||Math.abs(v)*size>h*.77)continue
      const [mx,my]=projectTrail(p.angle,z+len*.5,spin,p.radius)
      ctx.strokeStyle=y>0?(p.weight>.8?'#ffe4bf':'#ffaa66'):(p.weight>.8?'#e5f6ff':'#73a5f6')
      ctx.globalAlpha=clamp((1-z)*.75+.09,0,1)*clamp(9*(1-z),0,1)
      ctx.lineWidth=p.weight*clamp(.48/z,.55,2)
      ctx.beginPath();ctx.moveTo(x*size,y*size)
      ctx.quadraticCurveTo(mx*size,my*size,u*size,v*size);ctx.stroke()
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
  }
  animation=requestAnimationFrame(render)
  return ()=>{cancelAnimationFrame(animation);ro.disconnect()}
}
export function Aperture({destination}){
  const ref=useRef()
  useEffect(()=>{
    prepareLens()
    return paintTunnel(ref.current,destination?.seed??3209,!destination)
  },[destination])
  const tunnel=<canvas aria-hidden="true" ref={ref} className="tunnel"/>
  return destination?<div className="transit" role="status" style={{'--duration':transitTime+'ms'}}>
    {tunnel}<span>{destination.name}</span>
  </div>:tunnel
}

// Translucent particles cross the static terrain at different depths. A
// phone needs no motion permission. Touch or mouse movement shifts the eye.
export function Atmosphere({world,art}){
  const ref=useRef()
  useEffect(()=>{
    const still=matchMedia('(prefers-reduced-motion: reduce)')
    const canvas=ref.current,ctx=canvas.getContext('2d')
    const hot=art||world.landing==='lava',snow=world.landing==='ice'||world.id===2
    const random=rng(world.seed)
    const dust=Array.from({length:innerWidth<680?68:138},()=>({
      x:random(),y:random(),z:.52+random()*2.9,phase:random()*Math.PI*2,r:.63+random()*1.22
    }))
    let x=0,y=0,tx=0,ty=0,w,h,af,time=0,last=0
    const resize=()=>{
      const scale=Math.min(devicePixelRatio,1.5)
      w=canvas.clientWidth;h=canvas.clientHeight
      canvas.width=w*scale;canvas.height=h*scale;ctx.setTransform(scale,0,0,scale,0,0)
    }
    const point=e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5}
    const drift=now=>{
      af=requestAnimationFrame(drift)
      if(now-last<32||document.hidden||document.querySelector('dialog[open]'))return
      time+=Math.min(.08,(now-last)*.001);last=now
      ctx.clearRect(0,0,w,h)
      if(still.matches)return
      x+=(tx-x)*.108;y+=(ty-y)*.108
      ctx.fillStyle=hot?'#ffb270':snow?'#d2eaff':'#ffe3c1'
      for(const p of dust){
        const d=1/p.z,r=p.r*d
        const dx=time*(snow?11:hot?4:22)+14*Math.sin(p.phase+.6*time)-x*51
        const dy=time*(snow?15:hot?-41:-5)-y*37
        const a=((p.x*w+dx*d)%w+w)%w,b=((p.y*h+dy*d)%h+h)%h
        ctx.globalAlpha=(.25+.16*Math.sin(time*1.45+p.phase))*Math.min(1.42,.65+d)*Math.min(1,a/w*1.5+.17)
        ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill()
        if(d>1.12){
          ctx.globalAlpha*=.16;ctx.beginPath();ctx.arc(a,b,r*2.7,0,Math.PI*2);ctx.fill()
        }
      }
    }
    const ro=new ResizeObserver(resize);ro.observe(canvas);resize()
    const play=()=>{
      cancelAnimationFrame(af)
      ctx.clearRect(0,0,w,h)
      if(!still.matches)af=requestAnimationFrame(drift)
    }
    window.addEventListener('pointermove',point,{passive:true})
    still.addEventListener('change',play);play()
    return ()=>{cancelAnimationFrame(af);ro.disconnect();window.removeEventListener('pointermove',point);still.removeEventListener('change',play)}
  },[world,art])
  return <canvas className="air" ref={ref} aria-hidden="true"/>
}
