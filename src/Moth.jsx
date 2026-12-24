import React,{useEffect,useRef,useState} from 'react'
import {companion} from './data'

export function Moth({action='idle',onClick,label,hidden=false,steering}){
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
  live.current={mode:action,smile,steering}
  useEffect(()=>{
    let quit=false,kill
    const canvas=ref.current
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true}))return
    import('./puppet.js').then(async({puppet})=>{
      if(quit)return
      kill=await puppet(canvas,live,()=>{if(!quit)setReady(true)})
      if(quit)kill()
    }).catch(()=>setReady(false))
    const lose=()=>setReady(false)
    canvas.addEventListener('webglcontextlost',lose)
    return ()=>{quit=true;kill?.();canvas.removeEventListener('webglcontextlost',lose)}
  },[])
  const Tag=onClick?'button':'div'
  return <Tag className={'moth '+action} onClick={onClick} onPointerEnter={()=>setCurious(true)} onPointerLeave={()=>setCurious(false)}
    onFocus={()=>setCurious(true)} onBlur={()=>setCurious(false)} aria-label={label} aria-hidden={!onClick} hidden={hidden}>
    {!ready&&action==='idle'&&<img alt="" draggable="false" className="expression" src={companion.wistful} style={{opacity:smile?0:1}}/>}
    {!ready&&action==='fly'&&<span className="glide"/>}
    {!ready&&action!=='fly'&&<><img style={{opacity:action==='idle'&&!smile?0:1}} alt="" draggable="false" src={action==='walk'?companion.walk:action==='jump'?companion.stride:companion.poster}/>
      {action==='walk'&&<img className="alternate" alt="" draggable="false" src={companion.stride}/>}</>}
    <canvas ref={ref} style={{opacity:ready?1:0}}/>
  </Tag>
}


