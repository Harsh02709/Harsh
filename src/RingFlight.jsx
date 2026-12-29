import React,{useRef,useEffect,useState} from 'react'
import {ArrowUp,ArrowDown,Orbit,Pause,Play} from 'lucide-react'
import {mapsFor} from './planet'
import {clamp,initEngine} from './worlds'
import {Moth} from './Moth'

export function RingFlight({world,mode,go}){
  const canvas=useRef(),input=useRef({angle:0,lift:.14,radius:.62,boost:false,bank:0,pitch:0,thrust:0})
  const [state,set]=useState('loading'),[paused,pause]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  input.current.paused=paused
  useEffect(()=>{
    let done=false,dispose
    const el=canvas.current,c=input.current
    if(!el.getContext('webgl2',{alpha:true,antialias:true})){set('static');return}
    const lost=()=>{
      done=true;dispose?.();dispose=null
      set('static')
    }
    el.addEventListener('webglcontextlost',lost)
    const preview=initEngine().then(()=>done?null:mapsFor(world,512,false,false,true))
    Promise.all([import('./belt'),preview]).then(([m,maps])=>{
      if(done)return
      dispose=m.mountBelt(el,world,false,maps,c,mode)
      set('live')
    }).catch(()=>{if(!done)set('static')})
    return ()=>{done=true;el.removeEventListener('webglcontextlost',lost);dispose?.()}
  },[world,mode])
  const back=()=>go('space',world.id)
  function shift(d){const c=input.current;c.lift=clamp(c.lift+d,-.4,.4)}
  return <main className="scene belt">
    <canvas ref={canvas} tabIndex={0} aria-label="Ring flight. Drag horizontally to steer and vertically to cross the rings. W and S change radius. A and D steer. Arrow keys also work."/>
    {state==='live'?<>
      <div className="belt-info"><span className="overline">{world.name} · Ring flight</span>
        <span>Drag to steer and cross the rings</span>
      </div>
      <div className="belt-pilot"><Moth action="fly" air={world.sky} steering={input}/></div>
      <div className="belt-deck">
        <button className="round" aria-label="Rise through rings" onClick={()=>shift(.1)}><ArrowUp size={18}/></button>
        <button className="round" aria-label="Dive through rings" onClick={()=>shift(-.1)}><ArrowDown size={18}/></button>
        <button className="round" aria-label={paused?'Resume ring flight':'Pause ring flight'} onClick={()=>pause(!paused)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>
        <label>Radius<input type="range" defaultValue={62} min={4} max={98} aria-label="Ring radius" onChange={e=>{input.current.radius=Number(e.target.value)/100}}/></label>
      </div>
    </>:<p className="belt-info" role="status">{state==='static'?'Ring flight needs WebGL 2. The orbital view is available.':'Entering the rings…'}</p>}
    <button className="ghost return-space" onClick={back}><Orbit/>Back to orbit</button>
  </main>
}
