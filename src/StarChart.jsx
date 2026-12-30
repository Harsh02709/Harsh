import React,{useEffect,useRef} from 'react'
import {Minus,Plus,RotateCcw,ChevronLeft,ChevronRight,ArrowUpRight} from 'lucide-react'
import {position} from './atlas.js'
import {worlds} from './worlds.js'

export function StarChart({data,active,pick,select,systems,unavailable}){
  const canvas=useRef(),marker=useRef(),engine=useRef()
  const ids=data.map(w=>w.id).join(',')
  const latest=useRef()
  const index=data.indexOf(active)
  const step=d=>pick(data[(index+d+data.length)%data.length].id)
  useEffect(()=>{
    latest.current=[ids,systems,active.id]
    engine.current?.update(...latest.current)
  },[ids,systems,active])
  useEffect(()=>{
    let dead=false
    const lost=()=>{if(!dead)unavailable(true)}
    import('./chart.js').then(({chart})=>{
      if(dead)return
      if(!canvas.current.getContext('webgl2',{alpha:true,antialias:true}))return lost()
      engine.current=chart(canvas.current,marker.current,pick,lost)
      engine.current.update(...latest.current)
    }).catch(lost)
    return ()=>{dead=true;engine.current?.release();engine.current=null}
  },[pick,unavailable])
  return <section className="chart" aria-label="3D star map">
    <div className="chart-view">
      <canvas ref={canvas} tabIndex={0} aria-label="Drag to turn, scroll or pinch to zoom, use arrow keys to select and Enter to visit"
        onKeyDown={e=>{
          const actions={ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),Enter:()=>select(active.id),
            '+':()=>engine.current?.control(1.3),'-':()=>engine.current?.control(.77),Home:()=>engine.current?.control(0)}
          if(Object.hasOwn(actions,e.key)){actions[e.key]();e.preventDefault()}
        }}/>
      <i ref={marker} className="target-ring" aria-hidden="true"/>
      <small>{systems?'Real systems':'Deep space'} · {data.length} {data.length===1?'world':'worlds'}</small>
      <div className="chart-lens">
        {[[Minus,.78,'Zoom out'],[RotateCcw,0,'Reset chart'],[Plus,1.28,'Zoom in']].map(([Icon,d,name])=>
          <button key={name} aria-label={name} onClick={()=>engine.current?.control(d)}><Icon size={18}/></button>)}
      </div>
      <span>Drag to turn · Select a world · Not to scale</span>
    </div>
    <div className="chart-info">
      <button aria-label="Previous destination" onClick={()=>step(-1)}><ChevronLeft/></button>
      <button className="chart-route" onClick={()=>select(active.id)} aria-label={'Visit '+active.name}>
        <i className="atlas-icon" style={position(active.id,worlds.length)}/>
        <span aria-live="polite">{active.name}<small>{active.label}</small></span>
        <ArrowUpRight/>
      </button>
      <button aria-label="Next destination" onClick={()=>step(1)}><ChevronRight/></button>
    </div>
  </section>
}
