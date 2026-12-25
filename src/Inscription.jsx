import React,{useRef,useEffect} from 'react'
import {enhance} from './enhance'
import {layout} from './letters.js'

function Drawing({compact}){
  const {width,height,items}=layout(compact)
  const id=compact?'pearl-wide':'pearl-stack'
  return <svg className={compact?'name-wide':'name-stack'} viewBox={[-6,-6,width+12,height+12].join(' ')} aria-hidden="true">
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor="#fff"/><stop offset=".55" stopColor="#f3f6ff"/><stop offset="1" stopColor="#bccbdf"/>
    </linearGradient></defs>
    {items.map(({path,hole,x,y,accent},i)=><path key={i} transform={'translate('+x+' '+y+')'} fillRule="evenodd" d={path+(hole||'')} fill={accent?'#ff9355':'url(#'+id+') #f4f6ff'}/>)}
  </svg>
}
export function Inscription(){
  const canvas=useRef()
  useEffect(()=>{
    const node=canvas.current
    let release,cancelled=false
    const init=async()=>{
      try{
        const {cast}=await import('./cast.js')
        if(!cancelled)release=cast(node)
      }catch{node.style.opacity=0}
    }
    const cancel=enhance(node,850,init)
    return()=>{cancelled=true;cancel();release?.()}
  },[])
  return <h1 aria-label="Harsh Khatri." className="inscription">
    <span className="sr-name">Harsh Khatri.</span>
    <Drawing compact={false}/><Drawing compact/>
    <canvas ref={canvas} aria-hidden="true"/>
  </h1>
}
