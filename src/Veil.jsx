import React,{useEffect,useRef} from 'react'
import {rng} from './worlds.js'

// Near fog and local specular ripples use independent depth and wind speeds.
 // Keep the distant mountains still and align the glints with each horizon.
export function Veil({site,world}){
  const ref=useRef()
  useEffect(()=>{
    const el=ref.current,c=el.getContext('2d'),r=rng(world.seed+9)
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    if(!site.wind)return
    const cold=site.ice,wet=site.ocean||site.plate==='polar'||site.plate==='tides'||site.plate==='crystal'
    const color=cold?'#addafa':site.plate==='halo'?'#ffd8a2':world.sky
    const wisps=Array.from({length:28},()=>[r(),r(),r(),r()])
    const glitter=Array.from({length:132},()=>[r(),r(),r(),r()])
    let frame,w,h,t=0,prev=0,tx=0,x=0
    const parent=el.closest('.surface')
    const shift=e=>{tx=e.clientX/innerWidth-.5}
    const resize=()=>{
      w=el.clientWidth;h=el.clientHeight
      const scale=Math.min(devicePixelRatio,1.35,Math.sqrt(1050000/Math.max(1,w*h)))
      el.width=w*scale;el.height=h*scale;c.setTransform(scale,0,0,scale,0,0)
      prev=0
    }
    function draw(now){
      if(!motion.matches)frame=requestAnimationFrame(draw)
      if(document.hidden||document.querySelector('dialog[open]')||now-prev<48)return
      t+=Math.min(.1,(now-prev)*.001);prev=now
      x+=((motion.matches?0:tx)-x)*.09
      parent.style.setProperty('--near-shift',(-x*19).toFixed(2)+'px')
      c.clearRect(0,0,w,h)
      c.globalCompositeOperation='screen'
      const horizon=site.plate==='halo'?.58:site.plate==='polar'?.56:site.plate==='crystal'?.745:.55
      for(const [a,b,z,l] of wisps){
        const u=((a+t*site.wind*(.0017+.004*z)+1)%1+1)%1
        c.save();c.translate(w*(u*1.7-.35)+x*10*z,h*(horizon+(b-.5)*.21+.009*Math.sin(t*.26+l*6)))
        c.scale(w*(.09+.31*z),h*(.017+.049*l))
        const fog=c.createRadialGradient(0,0,0,0,0,1)
        fog.addColorStop(0,color);fog.addColorStop(1,color+'00')
        c.fillStyle=fog;c.globalAlpha=.029+.051*z;c.fillRect(-1,-1,2,2)
        c.restore()
      }
      if(wet){
        // Glints are brightest where the wave normal bisects the view and sun.
        const polar=site.plate==='polar',width=polar?.24:.45
        c.fillStyle=polar?'#ffebb4':'#ffe3be'
        const light=polar?.81:site.plate==='tides'?.79:.76
        for(const [a,b,f,l] of glitter){
          const u=(a-.5)*width*(.48+b)
          const slope=.57*Math.sin(21*b+9*a+t*(.73+f))+.32*Math.cos(114*b+1.22*t)
          c.globalAlpha=.53*Math.exp(-15*(slope-u*2)**2-44*u*u)*l
          c.fillRect(w*(light+u),h*(horizon+b*(polar?.21:site.plate==='crystal'?.137:.33)+.002*slope),(.4+b)*(1+8*f),.55+b*.72)
        }
      }
    }
    function start(){cancelAnimationFrame(frame);resize();frame=requestAnimationFrame(draw)}
    const watcher=new ResizeObserver(start);watcher.observe(el)
    window.addEventListener('pointermove',shift,{passive:true})
    motion.addEventListener('change',start)
    return ()=>{watcher.disconnect();cancelAnimationFrame(frame);motion.removeEventListener('change',start);window.removeEventListener('pointermove',shift)}
  },[site,world])
  return <canvas className="veil" ref={ref} aria-hidden="true"/>
}
