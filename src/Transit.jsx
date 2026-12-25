import {paintSky} from './phenomena'
import React,{useEffect,useRef} from 'react'
import {rng} from './worlds.js'
import './transit.css'
// Translucent particles cross the static terrain at different depths. A
// phone needs no motion permission. Touch or mouse movement shifts the eye.
export function Atmosphere({world,art,site,event,started}){
  const ref=useRef()
  useEffect(()=>{
    const still=matchMedia('(prefers-reduced-motion: reduce)')
    const canvas=ref.current,ctx=canvas.getContext('2d')
    const hot=art||world.landing==='lava',snow=site.ice,rain=/rain/i.test(site.weather)
    const random=rng(world.seed)
    const dust=Array.from({length:innerWidth<680?68:138},()=>({
      x:random(),y:random(),z:.52+random()*2.9,phase:random()*Math.PI*2,r:.63+random()*1.22
    }))
    let x=0,y=0,tx=0,ty=0,w,h,af,time=0,last=0
    const resize=()=>{
      const scale=Math.min(devicePixelRatio,1.5)
      w=canvas.clientWidth;h=canvas.clientHeight
      canvas.width=w*scale;canvas.height=h*scale;ctx.setTransform(scale,0,0,scale,0,0)
      if(still.matches)paintSky(ctx,w,h,event,9,world.seed,true)
    }
    const point=e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5}
    const drift=now=>{
      af=requestAnimationFrame(drift)
      if(now-last<32||document.hidden||document.querySelector('dialog[open]'))return
      time+=Math.min(.08,(now-last)*.001);last=now
      ctx.clearRect(0,0,w,h)
      if(still.matches)return
      x+=(tx-x)*.108;y+=(ty-y)*.108
      paintSky(ctx,w,h,event,(now-started)/1000,world.seed,false)
      if(site.weather==='Vacuum')return
      ctx.fillStyle=hot?'#ffb270':snow?'#d2eaff':'#ffe3c1'
      for(const p of dust){
        const d=1/p.z,r=p.r*d
        const dx=time*site.wind*(snow?11:hot?4:22)+14*Math.sin(p.phase+.6*time)-x*51
        const dy=time*(rain?270:snow?15:hot?-41:-5)-y*37
        const a=((p.x*w+dx*d)%w+w)%w,b=((p.y*h+dy*d)%h+h)%h
        ctx.globalAlpha=(.25+.16*Math.sin(time*1.45+p.phase))*Math.min(1.42,.65+d)*Math.min(1,a/w*1.5+.17)
        if(rain){ctx.fillStyle="#c6ddf7";ctx.fillRect(a,b,.75,10*d);continue}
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
      else paintSky(ctx,w,h,event,9,world.seed,true)
    }
    window.addEventListener('pointermove',point,{passive:true})
    still.addEventListener('change',play);play()
    return ()=>{cancelAnimationFrame(af);ro.disconnect();window.removeEventListener('pointermove',point);still.removeEventListener('change',play)}
  },[world,art,site,event,started])
  return <canvas className="air" ref={ref} aria-hidden="true"/>
}
