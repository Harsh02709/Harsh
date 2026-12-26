import React,{useEffect,useRef,useState} from 'react'
import {ScanLine,X,ArrowUpRight} from 'lucide-react'
import {defaults,layers,setLayers,readFrame} from './instruments'
import {fertile,gasGiant} from './ecology'
import {bodies} from './geometry'

const sources={
  'Surface GLSL':()=>import('./lighting').then(m=>m.surface),
  'Cloud GLSL':()=>import('./lighting').then(m=>m.cloudShader),
  'Ring GLSL':()=>import('./lighting').then(m=>m.ringShader),
  'Scene graph':()=>import('./system.js?raw').then(m=>m.default),
  'Projection':()=>import('./flight.js?raw').then(m=>m.default)
}
function Source(){
  const [name,select]=useState('Surface GLSL'),[source,set]=useState('')
  useEffect(()=>{
    let done=false
    set('')
    sources[name]().then(s=>{if(!done)set(s)}).catch(()=>{if(!done)set('Source unavailable offline.')})
    return ()=>{done=true}
  },[name])
  return <>
    <select aria-label="Source file" value={name} onChange={e=>select(e.target.value)}>
      {Object.keys(sources).map(k=><option key={k}>{k}</option>)}
    </select>
    <pre tabIndex={0}>{source||'Loading…'}</pre>
    <a href="https://github.com/Harsh02709/Harsh/tree/feature/orbital-portfolio/src" rel="noopener noreferrer" target="_blank">Source on GitHub <ArrowUpRight size={15}/></a>
  </>
}
function Monitor({flying,world}){
  const [frame,sample]=useState(readFrame),[flags,update]=useState({...layers})
  const [tab,select]=useState('Layers')
  useEffect(()=>{
    const timer=setInterval(()=>sample(readFrame()),430)
    return ()=>{clearInterval(timer);setLayers(defaults)}
  },[])
  const options={wire:'Wireframe',relief:'Terrain normals',air:'Atmosphere',weather:'Clouds',lights:'City lights',rings:'Rings'}
  if(!flying){
    if(world.id!==2)delete options.lights
    if(!bodies(world)[0].ring)delete options.rings
    const gas=gasGiant(world)
    if(gas)options.weather='Jet streams'
    else if(world.id!==2&&!fertile(world))delete options.weather
    if(world.kind==='lunar'||bodies(world)[0].rough)delete options.air
  }
  const data=frame
  return <>
    <div className="telemetry">
      <span><b>{data.fps?.toFixed(1)??'—'}</b> fps</span>
      <span><b>{data.ms?.toFixed(1)??'—'}</b> ms / frame</span>
    </div>
    <small>{data.hardware?'WebGL 2':'Canvas'} · {data.width} × {data.height}{data.hardware?' · '+data.triangles.toLocaleString()+' tris · '+data.calls+' draws':''}</small>
    {data.textureWidth>0&&<small>Largest visible map · {data.textureWidth} × {data.textureWidth/2}</small>}
    <div className="inspect-tabs">{['Layers','Pipeline','Code'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>select(t)}>{t}</button>)}</div>
    {tab==='Layers'&&(data.hardware?<div className="passes">
      {Object.entries(options).map(([key,label])=><label key={key}><input type="checkbox" checked={flags[key]} onChange={e=>{setLayers({[key]:e.target.checked});update({...layers})}}/>{label}</label>)}
    </div>:<p>Canvas fallback uses baked layers. The shader source is available under Code.</p>)}
    {tab==='Code'&&<Source/>}
    {tab==='Pipeline'&&<ol>
      <li>World {world.id} · Seed {world.seed}</li>
      <li>{flying?'Sector lookup → visibility → texture worker':'Map lookup → procedural surface'}</li>
      <li>{data.hardware?'Packed normals, roughness and cloud opacity → GLSL lighting → ACES':'CPU projection → shaded disk'}</li>
      <li>Canvas composite → interface</li>
    </ol>}
    <p>Measured on the {flying?'flight':'planet'} canvas. Frame time includes scheduling. Traveller and UI draws are separate.</p>
  </>
}
export function Inspector({flying,world}){
  const [open,show]=useState(false)
  const button=useRef(),panel=useRef()
  function close(){show(false);button.current?.focus({preventScroll:true})}
  useEffect(()=>{
    function shortcut(e){
      if(document.querySelector('dialog[open],.transit')||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
      if(open&&e.key==='Escape'){e.stopPropagation();close()}
      if(e.code==='KeyI'&&!e.target.closest('select,input'))open?close():show(true)
    }
    window.addEventListener('keydown',shortcut,true)
    return ()=>window.removeEventListener('keydown',shortcut,true)
  },[open])
  useEffect(()=>{if(open)panel.current?.focus({preventScroll:true})},[open])
  return <>
    <button ref={button} className="round inspect-trigger" aria-label="Inspect renderer" title="Inspect renderer (I)" aria-expanded={open} onClick={()=>show(!open)}><ScanLine size={20}/></button>
    {open&&<aside className="engine-panel" aria-label="Engineering inspector">
      <div className="row"><strong>Render inspector</strong><button className="round" aria-label="Close inspector" ref={panel} onClick={close}><X size={18}/></button></div>
      <Monitor flying={flying} world={world}/>
    </aside>}
  </>
}
