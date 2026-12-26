import React,{useRef,useLayoutEffect} from 'react'
import {blocking,tidalView} from './composition'
import {companion} from './showcase'
import {skyMotion} from './radiance'

export function Summit({visible,departing,launch,tidal}){
  const stage=useRef(),glass=useRef(),dust=useRef()
  const signals=useRef({x:0,y:0,fire:false,visible,tidal})
  const state=signals.current
  useLayoutEffect(()=>{state.visible=visible},[visible])
  useLayoutEffect(()=>{state.start=departing?performance.now():0},[departing])
  useLayoutEffect(()=>{
    const node=stage.current,canvas=glass.current,motion=matchMedia('(prefers-reduced-motion: reduce)')
    let stopped=false,release,stopDust,loading=false,raster
    function drawPoster(){
      if(!tidal||raster||stopped||navigator.connection?.saveData||!window.OffscreenCanvas||!window.Worker)return
      try{
        raster=new Worker(new URL('./tide.worker.js',import.meta.url),{type:'module'})
        raster.onmessage=({data})=>{
          raster.terminate()
          if(!stopped){
            const target=dust.current
            target.width=data.width;target.height=data.height
            target.getContext('2d').drawImage(data,0,0)
            node.classList.add('resolved')
          }
          data.close()
        }
        raster.onerror=()=>raster.terminate()
        raster.postMessage({base:document.baseURI,size:node.clientWidth<650?270:430})
      }catch{/* retain the vector fallback */}
    }
    const frame=()=>{
      const w=node.clientWidth,h=node.clientHeight
      const f=tidal?tidalView(w,h):blocking(w,h)
      for(const [key,value] of Object.entries({foot:f.foot*h,anchor:f.anchor*w,axis:f.axis*w,focus:f.focus*h,disc:f.disc,size:f.size,span:h*3.75,shift:h*.44}))
        node.style.setProperty('--'+key,value+'px')
      node.dataset.phone=f.portrait?'yes':'no'
    }
    function follow(e){
      const rect=node.getBoundingClientRect()
      state.x=Math.max(-1,Math.min(1,2*e.clientX/rect.width-1))
      state.y=Math.max(-1,Math.min(1,2*(e.clientY-rect.top)/rect.height-1))
      state.look=e.target.closest?.('.summit-actor')!=null
    }
    function poster(){
      node.classList.remove('exposed','performing')
      if(tidal)drawPoster()
      if(!tidal&&!stopDust&&!stopped)stopDust=skyMotion(dust.current,'gravity',signals)
    }
    const reveal=(actor)=>{
      if(stopped)return
      stopDust?.();stopDust=null
      node.classList.add('exposed')
      node.classList.toggle('performing',actor)
    }
    async function mount(){
      if(motion.matches||navigator.connection?.saveData||loading||stopped)return
      loading=true
      try{
        if(!canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'}))return poster()
        const {summit}=await import('./summitStage')
        if(stopped)return
        const free=await summit(canvas,state,reveal,poster,motion)
        if(stopped)free()
        else release=free
      }catch{poster()}
    }
    const change=()=>{
      if(motion.matches){release?.();release=null;loading=false;poster()}
      else mount()
    }
    frame();if(!tidal||motion.matches)poster()
    const ro=new ResizeObserver(frame);ro.observe(node)
    const timer=setTimeout(mount,120)
    window.addEventListener('pointermove',follow,{passive:true})
    window.addEventListener('pointerdown',follow,{passive:true})
    motion.addEventListener('change',change)
    return ()=>{
      stopped=true;raster?.terminate();clearTimeout(timer);release?.();stopDust?.();ro.disconnect()
      motion.removeEventListener('change',change)
      window.removeEventListener('pointermove',follow)
      window.removeEventListener('pointerdown',follow)
    }
  },[])
  return <div className="summit gravity" ref={stage}>
    <div className="summit-back" aria-hidden="true">
      {tidal?<div className="blue-hour"><i/><b/><canvas ref={dust}/></div>:<div className="sky-plane"><canvas ref={dust}/></div>}
      <div className="lunar-shelf"/>
    </div>
    <canvas className="summit-stage" ref={glass} aria-hidden="true"/>
    <button className="sky-touch" onClick={()=>{state.fire=true;state.refresh?.()
      if(tidal&&!matchMedia('(prefers-reduced-motion: reduce)').matches)stage.current.querySelector('.blue-hour b')?.animate([{scale:'1',opacity:0},{scale:'1.12',opacity:.36},{scale:'1.23',opacity:0}],1000)}} aria-label="Pulse the rings"><span>Pulse the rings</span></button>
    {visible&&<button onClick={launch} aria-label={'Enter space with '+companion.name} className="summit-actor">
      <img alt="" src={companion.wistful}/></button>}
  </div>
}
