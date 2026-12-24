import React,{useRef,useEffect,useState} from 'react'
import {ArrowUp,ArrowUpRight,ArrowLeft,ArrowRight,ChevronDown,Check,Github,Linkedin} from 'lucide-react'
import {ProjectImage} from './Projects'
import {person,projects,experiments} from './data'
import {skyMotion} from './radiance'

export function LiveSky({mode}){
  const canvas=useRef()
  const control=useRef({x:0,y:0,spiral:false})
  const [spiral,toggle]=useState(false)
  const atlas=mode==='atlas'
  useEffect(()=>{
    const follow=e=>{
      control.current.x=e.clientX/innerWidth*2-1
      control.current.y=e.clientY/innerHeight*2-1
    }
    const render=skyMotion(canvas.current,mode,control)
    window.addEventListener('pointermove',follow,{passive:true})
    return ()=>{render();window.removeEventListener('pointermove',follow)}
  },[mode])
  function activate(){
    const state=control.current
    if(atlas){state.spiral=!state.spiral;toggle(state.spiral)}
    else state.fire=true
    state.refresh?.()
  }
  const label=atlas?spiral?'Form a globe':'Form a galaxy':'Pulse the rings'
  return <div className={'sky-stage '+mode}>
    <div className="sky-plane">
      <canvas ref={canvas} aria-hidden="true"/>
    </div>
    <button className="sky-touch" onClick={activate} aria-label={label}
      aria-pressed={atlas?spiral:undefined}>
      <span>{label}</span>
    </button>
  </div>
}

export function Scenes({view,styles,changeArt}){
  const [open,set]=useState(false)
  const ref=useRef()
  const i=styles.findIndex(row=>row[0]===view)
  const next=k=>{changeArt(styles[(i+k+styles.length)%styles.length][0]);set(false)}
  useEffect(()=>{
    if(!open)return
    const dismiss=e=>{
      if(!ref.current?.contains(e.target)||e.key==='Escape')set(false)
    }
    window.addEventListener('pointerdown',dismiss);window.addEventListener('keydown',dismiss)
    return ()=>{window.removeEventListener('pointerdown',dismiss);window.removeEventListener('keydown',dismiss)}
  },[open])
  return <div className="scenes" ref={ref}>
    <button aria-label="Previous scene" onClick={()=>next(-1)}><ArrowLeft size={17}/></button>
    <button className="which" onClick={()=>set(!open)} aria-label="Visual style" aria-expanded={open}>
      <span className="scene-count">0{i+1}</span><span aria-live="polite" key={view}>{styles[i][1]}</span><ChevronDown size={14}/>
    </button>
    <button aria-label="Next scene" onClick={()=>next(1)}><ArrowRight size={17}/></button>
    {open&&<div className="choices">{styles.map(([id,title,detail,Icon])=>
      <button key={id} onClick={()=>{changeArt(id);set(false)}} aria-pressed={id===view}>
        <Icon size={21}/><span>{title}<small>{detail}</small></span>{id===view&&<Check size={15}/>}
      </button>)}</div>}
  </div>
}

export function Work({open,children}){
  const [minor,setMinor]=useState(false)
  const data=minor?experiments:projects
  return <section id="work" className="selected" aria-labelledby="selected-title">
    <div className="work-title">
      <h2 id="selected-title">Selected work<span>.</span></h2>
      <div className="work-filter">
        <button aria-pressed={!minor} onClick={()=>setMinor(false)}>Major projects</button>
        <button aria-pressed={minor} onClick={()=>setMinor(true)}>Minor projects</button>
      </div>
    </div>
    <div className="exhibits">
      {data.map((p,i)=><button key={p.art} onClick={()=>open(minor?'lab':'projects',i)} className="exhibit">
        <ProjectImage art={p.art} thumbnail/>
        <span className="exhibit-copy"><strong>{p.name}</strong><ArrowUpRight size={21}/></span>
        <span className="exhibit-sub">{p.category} <b> / </b> {p.tech[0]}</span>
      </button>)}
    </div>
    <footer>
      <button onClick={()=>open('contact')}>Get in touch <ArrowUpRight size={19}/></button>
      <a href={person.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={20}/></a>
      <a href={person.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={20}/></a>
      <button onClick={()=>document.querySelector('.logo')?.focus()} aria-label="Back to top"><ArrowUp size={19}/></button>
    </footer>
    <div className="compact-info">{children}</div>
  </section>
}
