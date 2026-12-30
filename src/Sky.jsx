import React,{useRef,useEffect} from 'react'
import {backlight} from './sunward'
import {rng} from './worlds'

export function Sky({horizon=false,view}){
 const ref=useRef()
 useEffect(()=>{
   const canvas=ref.current,ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)')
   const r=rng(991),stars=Array.from({length:innerWidth>840?540:220},()=>[r(),r(),r()**3,r()*7])
   let tx=0,ty=0,x=0,y=0,w,h,frame,last=0,on=true
   const track=e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5}
   const draw=t=>{
     if(document.hidden||!on)return
     if(!motion.matches)frame=requestAnimationFrame(draw)
     if(t-last<40||document.querySelector('dialog[open]'))return
     last=t
     x+=(tx-x)*.1;y+=(ty-y)*.1
     ctx.clearRect(0,0,w,h)
     ctx.globalAlpha=1
     backlight(ctx,view,w*(w<h?.22:.41)+x*25,h*(w<h?.23:.25)+y*20,Math.min(w,h)*.049,motion.matches?0:t*.001)
     for(const [u,v,d,phase] of stars){
       if(horizon&&(v>.67||u>.48&&v>.19))continue
       const px=u*w+x*(6+32*d),py=v*h+y*(6+32*d)
       const size=.48+d*1.08
       ctx.globalAlpha=.21+.47*d+.11*Math.sin(t*.001+phase)
       ctx.fillStyle=phase>5?'#ffdbbb':'#ddecff'
       ctx.fillRect(px,py,size,size)
       if(d>.87){ctx.globalAlpha=.083;ctx.fillRect(px-size,py-size,3*size,3*size)}
     }
   }
   const start=()=>{
     cancelAnimationFrame(frame)
     w=canvas.clientWidth;h=canvas.clientHeight
     const d=Math.min(devicePixelRatio,1.5,1900/Math.max(1,w))
     canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)
     last=-100;draw(performance.now())
   }
   const watch=new IntersectionObserver(([e])=>{on=e.isIntersecting;start()})
   const size=new ResizeObserver(start);size.observe(canvas);watch.observe(canvas)
   motion.addEventListener('change',start);window.addEventListener('pointermove',track)
   document.addEventListener('visibilitychange',start)
   return()=>{cancelAnimationFrame(frame);watch.disconnect();size.disconnect();window.removeEventListener('pointermove',track);motion.removeEventListener('change',start);document.removeEventListener('visibilitychange',start)}
 },[horizon,view])
 return <canvas ref={ref} aria-hidden="true" className="parallax"/>
}
