import React,{useEffect,useRef,useState} from 'react'
import {Leaf,ChevronDown} from 'lucide-react'
import {fieldNote} from './ecology'
import {rng} from './worlds'

// A separate layer keeps the landing illustrations untouched. Each flock has
// a shared route, a depth per animal and a small independent wing cycle.
export function Wildlife({world,immersive}){
  const scene=useRef()
  const [open,toggle]=useState(false)
  const [name,description]=fieldNote(world.id)
  useEffect(()=>{
    if(immersive)return
    const canvas=scene.current,ctx=canvas.getContext('2d')
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const r=rng(world.seed)
    const ocean=world.landing==='sea',pods=world.id===83
    const members=Array.from({length:ocean?136:pods?35:12},()=>({
      x:r(),y:r(),z:.58+r()*1.7,phase:r()*Math.PI*2
    }))
    let frame,w,h,t=0,last=0
    let pointerX=-1,pointerY=-1
    const scatter=e=>{pointerX=e.clientX;pointerY=e.clientY}
    const leave=()=>{pointerX=-1;pointerY=-1}
    window.addEventListener('pointermove',scatter,{passive:true})
    window.addEventListener('pointerout',leave)
    function response(x,y,m){
      const dx=x-pointerX,dy=y-pointerY,d=Math.hypot(dx,dy)
      const strength=pointerX<0||motion.matches?0:Math.max(0,1-d/155)
      m.flee=(m.flee||0)*.88+.12*strength
      return [dx/(1+d)*m.flee*56,dy/(1+d)*m.flee*42,m.flee]
    }
    function draw(now){
      if(!motion.matches)frame=requestAnimationFrame(draw)
      if(!motion.matches&&(now-last<32||document.hidden||document.querySelector('dialog[open]')))return
      t+=Math.min(.06,(now-last)*.001);last=now
      ctx.clearRect(0,0,w,h)
      for(const m of members){
        const pulse=Math.sin(t*2.6+m.phase),depth=1/m.z
        ctx.save()
        if(ocean||pods){
          const x=(m.x*w+t*7*depth)%w
          const y=pods?(.74*h+m.y*.62*h-t*9*depth+Math.sin(1.1*t+m.phase)*8+h)%(.85*h):h*(.58+m.y**1.8*.38)+4*pulse
          const s=depth*(pods?3.5:2.4)
          const [dx,dy,power]=response(x,y,m)
          ctx.translate(x+dx,y+dy+Math.sin(t*1.3+7*m.x)*6)
          ctx.scale(s*(pods?1:2.5),s)
          ctx.globalAlpha=Math.min(1,.47+.44*Math.sin(m.x*12+m.y*5+t*2.4)+power*.95)
          ctx.fillStyle=pods?'#ffcf83':'#6ffaff'
          ctx.shadowColor=pods?'#ff8d00':'#00d8ff';ctx.shadowBlur=12
          ctx.beginPath();ctx.arc(0,0,1,0,2*Math.PI);ctx.fill()
        }else{
          const x=((m.x*.32+.53+t*.048)%1.48-.12)*w
          const y=h*(.25+m.y*.135+.07*Math.sin(t*.79+3*m.x)+.023*pulse)
          const scale=Math.max(5,Math.min(w,h)*.017)*depth
          const [dx,dy]=response(x,y,m)
          ctx.translate(x+dx,y+dy);ctx.scale(scale,scale);ctx.rotate(.22*Math.cos(t+m.phase))
          ctx.fillStyle='#060d13df'
          for(const sign of [-1,1]){
            const tip=pulse*.48-.26+sign*.14
            ctx.beginPath();ctx.moveTo(.32,0)
            ctx.quadraticCurveTo(.11,-.27,sign*1.1,tip)
            ctx.quadraticCurveTo(sign*.33,-.12,-.27,.13);ctx.fill()
          }
        }
        ctx.restore()
      }
    }
    function update(){
      cancelAnimationFrame(frame)
      const px=Math.min(1.6,devicePixelRatio)
      w=canvas.clientWidth;h=canvas.clientHeight
      canvas.width=w*px;canvas.height=h*px;ctx.setTransform(px,0,0,px,0,0)
      draw(performance.now())
    }
    const ro=new ResizeObserver(update);ro.observe(canvas)
    motion.addEventListener('change',update)
    return ()=>{window.removeEventListener('pointermove',scatter);window.removeEventListener('pointerout',leave);cancelAnimationFrame(frame);ro.disconnect();motion.removeEventListener('change',update)}
  },[world,immersive])
  return <>
    {!immersive&&<canvas aria-hidden="true" className="air" ref={scene}/>}
    <aside className="field-notes">
      <button aria-expanded={open} onClick={()=>toggle(!open)}><Leaf size={18}/>{name}<ChevronDown size={15}/></button>
      {open&&<p>{description}</p>}
    </aside>
  </>
}
