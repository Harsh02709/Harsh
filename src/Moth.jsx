import React,{useEffect,useRef,useState} from 'react'
import {softwareGL} from './quality.js'

// The small offline render remains underneath until the first successful draw.
// There is no need for an extra GL context for the tiny globe marker.
export function Moth({action='idle',air,steering}){
  const ref=useRef(),[ready,setReady]=useState(false)
  const [flutter,setFlutter]=useState(false)
  useEffect(()=>{
    const canvas=ref.current,media=matchMedia('(prefers-reduced-motion: reduce)')
    if(action==='walk'||action==='jump')return
    let model,hidden=true,dead=false,frame=0,elapsed=0,last=0
    function tick(now){
      if(now-last>=32){
        elapsed+=Math.min(.06,(now-last)/1000)
        last=now
        const {bank=0,pitch=0,thrust=0}=steering?.current||{}
        model.frame(elapsed,bank,pitch,thrust)
      }
      frame=requestAnimationFrame(tick)
    }
    function sync(){
      cancelAnimationFrame(frame)
      if(hidden||media.matches||document.hidden||!model)return
      last=performance.now();frame=requestAnimationFrame(tick)
    }
    function lose(){
      setReady(false)
      model?.dispose();model=null
      sync()
    }
    const visible=new IntersectionObserver(([e])=>{hidden=!e.isIntersecting;sync()})
    visible.observe(canvas)
    const start=async()=>{
      if(media.matches){setFlutter(false);return sync()}
      if(!canvas.offsetWidth||model)return sync()
      try{
        const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
        // A second software renderer contends with the planet for the same CPU.
        if(!gl||softwareGL(gl)){setFlutter(!navigator.connection?.saveData);return}
        const {portrait}=await import('./luna.js')
        if(dead||model||media.matches||gl.isContextLost())return
        model=portrait(canvas,air)
        model.frame(0)
        setReady(true);sync()
      }catch{lose()}
    }
    start()
    canvas.addEventListener('webglcontextlost',lose)
    document.addEventListener('visibilitychange',sync)
    media.addEventListener('change',start)
    return ()=>{
      dead=true;cancelAnimationFrame(frame);visible.disconnect()
      document.removeEventListener('visibilitychange',sync)
      media.removeEventListener('change',start)
      canvas.removeEventListener('webglcontextlost',lose)
      model?.dispose()
    }
  },[action,steering])
  return <div className={'moth '+action} aria-hidden="true">
    {!ready&&<img src={flutter?'./folio/flutter.webp':'./folio/luna.webp'} onError={()=>setFlutter(false)} draggable="false" alt=""/>}
    <canvas ref={ref} style={{opacity:ready?1:0}}/>
  </div>
}
