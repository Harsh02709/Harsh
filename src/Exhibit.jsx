import React,{useRef,useEffect,useState} from 'react'
import {ArrowUp,Eye,EyeOff,BookOpen,ChevronDown,Check,Github,Linkedin} from 'lucide-react'
import {ProjectImage} from './Projects'
import {person,projects,experiments} from './showcase'
import {mountDepth} from './depth'
import {skyMotion} from './radiance'

export function LiveSky({mode}){
  const canvas=useRef(),depth=useRef(),drag=useRef()
  const control=useRef({x:0,y:0,spiral:false,yaw:0,tilt:0})
  function turn(dx,dy){
    const state=control.current
    state.yaw+=dx*.009
    state.tilt=Math.min(1.52,Math.max(-1.1,state.tilt+dy*.008))
    state.refresh?.()
  }
  function grab(e){
    if(!e.isPrimary||e.button!==0||drag.current)return
    control.current.suppress=false
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,turned:false}
  }
  function rotate(e){
    const point=drag.current
    if(point?.id!==e.pointerId)return
    const dx=e.clientX-point.x,dy=e.clientY-point.y
    if(!point.turned&&Math.hypot(dx,dy)<6)return
    turn(dx,dy)
    Object.assign(point,{x:e.clientX,y:e.clientY,turned:true})
  }
  const [spiral,toggle]=useState(false)
  const atlas=mode==='atlas'
  useEffect(()=>{
    const follow=e=>{
      control.current.x=e.clientX/innerWidth*2-1
      control.current.y=e.clientY/innerHeight*2-1
    }
    const render=skyMotion(canvas.current,mode,control,depth.current)
    window.addEventListener('pointermove',follow,{passive:true})
    return ()=>{render();window.removeEventListener('pointermove',follow)}
  },[mode])
  function release(e){
    const point=drag.current
    if(point?.id!==e.pointerId)return
    drag.current=null
    // A tap immediately after a touch drag can arrive without a click.
    // Handle that tap here and ignore any compatibility click that follows.
    const touch=e.pointerType==='touch'
    control.current.suppress=point.turned||touch
    if(touch&&!point.turned)activate()
  }
  function activate(){
    const state=control.current
    if(atlas){state.spiral=!state.spiral;toggle(state.spiral)}
    else state.fire=true
    state.refresh?.()
  }
  const label=atlas?spiral?'Form a globe':'Form a galaxy':'Pulse the rings'
  return <div className={'sky-stage '+mode}>
    <div className="sky-plane">
      {atlas&&<canvas ref={depth} aria-hidden="true"/>}
      <canvas ref={canvas} aria-hidden="true"/>
    </div>
    <button className="sky-touch" onClick={e=>{if(!e.detail||!control.current.suppress)activate()}} aria-label={label}
      onPointerDown={grab} onPointerMove={rotate} onPointerUp={release}
      onPointerCancel={e=>{if(drag.current?.id===e.pointerId)drag.current=null}}
      onKeyDown={e=>{
        const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
        const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
        if(x||y){e.preventDefault();turn(x*24,y*24)}
      }}
      aria-description="Drag or use the arrow keys to rotate" aria-pressed={atlas?spiral:undefined}>
      <span>{label}{atlas&&<small> · Drag to spin</small>}</span>
    </button>
  </div>
}

export function Scenes({view,styles,changeArt,toggleMoth,visible}){
  const [open,set]=useState(false)
  const ref=useRef()
  const i=styles.findIndex(row=>row[0]===view)
  useEffect(()=>{
    if(!open)return
    const dismiss=e=>{
      if(!ref.current?.contains(e.target)||e.key==='Escape')set(false)
    }
    window.addEventListener('pointerdown',dismiss);window.addEventListener('keydown',dismiss)
    return ()=>{window.removeEventListener('pointerdown',dismiss);window.removeEventListener('keydown',dismiss)}
  },[open])
  return <div className="scenes" ref={ref}>
    <button className="which" onClick={()=>set(!open)} title="Visual style" aria-expanded={open}>
      <span className="scene-count">Scene</span><span aria-live="polite" key={view}>{styles[i][1]}</span><ChevronDown size={14}/>
    </button>
    {open&&<div className="choices">{styles.map(([id,title,detail,Icon])=>
      <button key={id} onClick={()=>{changeArt(id);set(false)}} aria-pressed={id===view}>
        <Icon size={21}/><span>{title}<small>{detail}</small></span>{id===view&&<Check size={15}/>}
      </button>)}<button className="guide-switch" onClick={toggleMoth} aria-pressed={visible}>{visible?<Eye/>:<EyeOff/>}<span>{visible?'Hide traveller':'Show traveller'}</span></button></div>}
  </div>
}

export function Work({open,children,go}){
  const [more,setMore]=useState(false)
  const [near,setNear]=useState(false)
  const gallery=useRef()
  useEffect(()=>mountDepth(gallery.current.parentElement),[more])
  useEffect(()=>{
    if(!window.IntersectionObserver){setNear(true);return}
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setNear(true);observer.disconnect()}
    },{rootMargin:'0px 0px 50px'})
    observer.observe(gallery.current)
    return ()=>observer.disconnect()
  },[])
  const data=more?experiments:projects
  return <section id="work" className="selected" aria-labelledby="selected-title">
    <div className="work-title">
      <h2 id="selected-title">Selected work<span>.</span></h2>
      <div className="work-filter">
        <button aria-pressed={!more} onClick={()=>setMore(false)}>Featured Work</button>
        <button aria-pressed={more} onClick={()=>setMore(true)}>Project Archive</button>
      </div>
    </div>
    <div className="exhibits" ref={gallery}>
      {data.map((p,i)=><button key={p.art} onClick={()=>open(more?'lab':'projects',i)} className="exhibit">
        {near?<ProjectImage art={p.art} thumbnail/>:<span className="project-thumb"/>}
        <span className="exhibit-copy"><strong>{p.name}</strong><BookOpen size={19}/></span>
        <span className="exhibit-sub">{p.summary}</span><span className="tags">{p.tech.map(tag=><span key={tag}>{tag}</span>)}</span>
      </button>)}
    </div>
    <div className="destinations">
      <div className="work-title"><h2>Field trips<span>.</span></h2><button className="inline" onClick={()=>open('map')}>Open star map</button></div>
      <div className="trips">{[['canopy',20,'Serein','Floating forest'],['tides',32,'Cyra I','Lantern shoals'],['caldera',19,'Cinderfall','Lava delta']].map(([file,id,name,terrain])=>
        <button key={id} onClick={()=>go('space',id)}>{near&&<img alt="" loading="lazy" src={'./field/'+file+'.webp'}/>}<strong>{name}</strong><small>{terrain}</small></button>
      )}</div>
    </div>
    <footer>
      <button onClick={()=>open('contact')}>Get in touch</button>
      <a href={person.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={20}/></a>
      <a href={person.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={20}/></a>
      <button onClick={()=>document.querySelector('.logo')?.focus()} aria-label="Back to top"><ArrowUp size={19}/></button>
    </footer>
    <div className="compact-info">{children}</div>
  </section>
}
