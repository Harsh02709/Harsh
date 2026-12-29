import React,{useEffect,useRef,useState} from 'react'
import {enhance} from './enhance'
import {companion} from './showcase'

export function Moth({action='idle',onClick,label,hidden=false,air,steering,wind,source,rig,light}){
  const ref=useRef(),live=useRef(action),[ready,setReady]=useState(false)
  const [curious,setCurious]=useState(false),[beat,setBeat]=useState(false)
  // Pause briefly on a smile, even on devices that have no hover.
  useEffect(()=>{
    if(action!=='idle'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    let timer,alive=true
    const grin=()=>{
      if(!alive)return
      setBeat(true)
      timer=setTimeout(()=>{setBeat(false);timer=setTimeout(grin,5600)},2600)
    }
    timer=setTimeout(grin,3400)
    return ()=>{alive=false;clearTimeout(timer)}
  },[action])
  const smile=curious||beat||action!=='idle'
  live.current={mode:action,smile,steering,air,wind,source,light}
  useEffect(()=>{
    let quit=false,kill
    const canvas=ref.current
    const start=()=>{
    if(quit||!canvas.offsetWidth)return
    // Avoid a second software rasterizer competing with the planet on slow GPUs.
    const secondary=!!canvas.closest('.transit,.flight,.belt,.planet-wrap')
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true,failIfMajorPerformanceCaveat:secondary}))return
    import('./puppet.js').then(async({puppet})=>{
      if(quit)return
      kill=await puppet(canvas,live,()=>{if(!quit)setReady(true)})
      if(quit)kill()
    }).catch(()=>setReady(false))
    }
    // The first frame is the offline render. Give text and the hero fetch priority.
    const cancel=action==='idle'?enhance(canvas,2100,start):()=>{}
    if(action!=='idle'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)start()
    const lose=()=>setReady(false)
    canvas.addEventListener('webglcontextlost',lose)
    return ()=>{quit=true;cancel();kill?.();canvas.removeEventListener('webglcontextlost',lose)}
  },[])
  const poster=action==='walk'?companion.walk:action==='jump'?companion.stride:
    action==='seated'?(rig?'./poses/sit-'+rig+'.webp':companion.seated):companion.poster
  const Tag=onClick?'button':'div'
  return <Tag className={'moth '+action} onClick={onClick} onPointerEnter={()=>setCurious(true)} onPointerLeave={()=>setCurious(false)}
    onFocus={()=>setCurious(true)} onBlur={()=>setCurious(false)} aria-label={label} aria-hidden={!onClick} hidden={hidden}>
    {!ready&&action==='idle'&&<img alt="" draggable="false" className="expression" src={companion.wistful} style={{opacity:smile?0:1}}/>}
    {!ready&&action==='fly'&&<span className="glide"/>}
    {!ready&&action!=='fly'&&<>{(action!=='idle'||smile)&&<img style={{opacity:action==='idle'&&!smile?0:1}} alt="" draggable="false" src={poster}/>}
      {action==='walk'&&<img className="alternate" alt="" draggable="false" src={companion.stride}/>}</>}
    <canvas ref={ref} style={{opacity:ready?1:0}}/>
  </Tag>
}
