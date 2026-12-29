import React,{useState,useEffect,useRef} from 'react'
import {Box,ArrowLeft,ArrowRight,Pause,Play,X} from 'lucide-react'

export function Exhibition({project,children}){
  const [mode,setMode]=useState('off'),[step,setStep]=useState(0),[paused,setPaused]=useState(false)
  const canvas=useRef(),controls=useRef({stage:0,paused:false})
  const active=mode==='loading'||mode==='on'
  const {flow,name,art}=project
  useEffect(()=>{
    if(!active)return
    let cancel=false,dispose
    if(!canvas.current.getContext('webgl2',{antialias:true,powerPreference:'low-power'})){
      setMode('error')
      return
    }
    import('./exhibits').then(({mountExhibit})=>{
      if(cancel)return
      dispose=mountExhibit(canvas.current,art,controls.current)
      setMode('on')
    }).catch(()=>{if(!cancel)setMode('error')})
    return ()=>{cancel=true;dispose?.()}
  },[active,art])
  if(!['game','hollow','orvyn','memory'].includes(art))return children
  function go(i){controls.current.stage=i;setStep(i)}
  return <div className={'exhibition '+(active?'live':'')}>
    {mode!=='on'&&children}
    {active&&<canvas ref={canvas} aria-label={name+' · '+flow[step]}/>}
    <button className="enter-scene" onClick={()=>setMode(active?'off':'loading')}>
      {active?<X size={16}/>:<Box size={16}/>}{active?'Exit scene':'Enter scene'}
    </button>
    {mode==='loading'&&<span className="art-feedback" role="status">Loading scene…</span>}
    {mode==='error'&&<span className="art-feedback" role="status">3D unavailable · Showing cover</span>}
    {mode==='on'&&<div className="art-controls">
      <button aria-label="Previous stage" onClick={()=>go((step+3)%4)}><ArrowLeft size={17}/></button>
      <span aria-live="polite"><small>0{step+1} / 04</small>{flow[step]}</span>
      <button aria-label="Next stage" onClick={()=>go((step+1)%4)}><ArrowRight size={17}/></button>
      <button className="pause-scene" aria-label={paused?'Resume animation':'Pause animation'} onClick={()=>{controls.current.paused=!paused;setPaused(!paused)}}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>
    </div>}
  </div>
}
