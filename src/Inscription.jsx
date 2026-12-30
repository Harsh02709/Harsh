import React,{useRef,useEffect} from 'react'
import {enhance} from './enhance'
import {layout} from './letters.js'

function Drawing({compact}){
  const {width,height,items}=layout(compact)
  const id=compact?'pearl-wide':'pearl-stack'
  return <svg className={compact?'name-wide':'name-stack'} viewBox={[-6,-6,width+12,height+12].join(' ')} aria-hidden="true">
    <defs>{['ice','sun'].map((metal,i)=><linearGradient key={metal} id={id+metal} x2=".08" y2="1">
      <stop stopColor="#fffdf1"/><stop offset=".36" stopColor={i?'#ffdaa1':'#e1f4ff'}/>
      <stop offset=".5" stopColor={i?'#eba263':'#a2bbd7'}/><stop offset=".53" stopColor={i?'#cd6534':'#7188a4'}/>
      <stop offset=".66" stopColor={i?'#ffac67':'#daeafb'}/><stop offset=".95" stopColor={i?'#ffdb92':'#fff'}/>
      <stop offset="1" stopColor={i?'#c37343':'#82a6c2'}/>
    </linearGradient>)}</defs>
    {[4,2,0].map(depth=><g key={depth} transform={'translate('+(-depth*.37)+' '+depth+')'}>
      {items.map(({path,hole,x,y,accent},i)=>{
        const warm=i>=5||accent
        const side=warm?['#8b421c','#da8957']:['#34445a','#8899aa']
        return <path key={i} transform={'translate('+x+' '+y+')'} fillRule="evenodd" d={path+(hole||'')}
          stroke={depth?'none':warm?'#fff1cc':'#fff'} strokeWidth=".8"
          fill={depth?side[depth===4?0:1]:'url(#'+id+(warm?'sun':'ice')+')'}/>
      })}
    </g>)}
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
  function press(e){
    const node=e.currentTarget,b=node.getBoundingClientRect()
    node.dataset.x=2*(e.clientX-b.left)/b.width-1
    node.dataset.y=1-2*(e.clientY-b.top)/b.height
    node.dataset.pulse=performance.now()
  }
  return <h1 onPointerDown={press} aria-label="Harsh Khatri." className="inscription">
    <span className="sr-name">Harsh Khatri.</span>
    <Drawing compact={false}/><Drawing compact/>
    <canvas ref={canvas} aria-hidden="true"/>
  </h1>
}
