import React,{useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ArrowUpRight,ChevronLeft,ChevronRight,Globe2,Orbit} from 'lucide-react'
import {projects,experiments} from './data'
import {randomWorld} from './worlds'

const covers={
  orbit:'cinema/vista',game:'covers/relay',memory:'covers/gemini',
  terrain:'covers/terrain',moth:'covers/traveller',book:'horizon'
}
const demoLabel={moth:'Meet Moth',twins:'Visit Gemini Drift',earth:'Orbit Earth',world:'Try a new seed'}

// Asset identifiers are data, never CSS classes. The thumbnail must not
// inherit the absolute positioning of a character or a landing environment.
export function ProjectImage({art,thumbnail=false}){
  return <span className={thumbnail?'project-thumb':'project-image'} data-cover={art} aria-hidden="true">
    <img src={'./'+covers[art]+'.webp'} alt="" loading={thumbnail?'lazy':'eager'}/>
  </span>
}
function Actions({project:p,go}){
  function demo(){
    if(p.demo==='moth')go('home',2)
    else go('space',p.demo==='twins'?16:p.demo==='earth'?2:randomWorld(-1))
  }
  return <div className="project-actions">
    {p.link&&<a href={p.link} target="_blank" rel="noreferrer">{p.action}<ArrowUpRight size={17}/></a>}
    {p.art==='orbit'&&<button onClick={()=>go('space',2)}><Globe2 size={16}/>Explore Earth</button>}
    {p.demo&&<button onClick={demo}><Orbit size={16}/>{demoLabel[p.demo]}</button>}
  </div>
}
function Engineering({go}){
  return <details className="engineering">
    <summary>How the renderer works</summary>
    <h3>From orbit to the ground</h3>
    <p>I use one seed per planet to link its terrain, shape and landing site. C++ generates the elevation field in WebAssembly. A worker prepares the textures for free flight while the camera keeps moving.</p>
    <h3>Where the rings cross</h3>
    <p>On Gemini Drift, each planet has its own tilted ring plane. The renderer checks depth to decide which bands pass in front of each planet. Drag the twins to see how their surfaces move under the rings.</p>
    <h3>Inside the wormhole</h3>
    <p>I trace the view from inside two tubes in WebAssembly, then spin their sky maps at different speeds. Trails curve around the flight path and stretch as they pass the camera.</p>
    <button className="inline" onClick={()=>go('space',16)}><Orbit size={17}/>See Gemini Drift</button>
  </details>
}
export function Projects({lab,go,initial}){
  const data=lab?experiments:projects
  const [selected,set]=useState(initial??null)
  const active=selected??0,p=data[active]
  const list=useRef(),detail=useRef()
  const choose=i=>{
    set(i)
    requestAnimationFrame(()=>{
      const target=i==null?list.current?.children[active]:detail.current
      if(!target)return
      target.scrollTop=0
      if(matchMedia('(max-width: 760px)').matches)target.focus({preventScroll:true})
    })
  }
  return <div className={'project-browser'+(selected==null?'':' reading')}>
    <div className="project-index" ref={list}>
      {data.map((entry,i)=><button key={entry.art} onClick={()=>choose(i)} aria-controls="project-story"
        aria-current={i===active?'true':undefined} className={i===active?'current':''}>
        <ProjectImage art={entry.art} thumbnail/>
        <span className="project-label"><strong>{entry.name}</strong><small>{entry.category}</small></span>
        <ArrowRight size={17}/>
      </button>)}
    </div>
    <section id="project-story" className="project-story" ref={detail} aria-label={p.name} tabIndex={-1}>
      <div className="project-step">
        <button onClick={()=>choose(null)}><ArrowLeft size={17}/>All projects</button>
        <span>{active+1} / {data.length}</span>
        <button aria-label="Previous project" onClick={()=>choose((active+data.length-1)%data.length)}><ChevronLeft size={19}/></button>
        <button aria-label="Next project" onClick={()=>choose((active+1)%data.length)}><ChevronRight size={19}/></button>
      </div>
      <div key={p.art} className="story-copy">
        <ProjectImage art={p.art}/>
        <h3 aria-live="polite">{p.name}</h3>
        <p>{p.summary}</p>
        <Actions project={p} go={go}/>
        <div className="tags">{p.tech.map(t=><span key={t}>{t}</span>)}</div>
        <p>{p.detail}</p>
        {p.art==='orbit'&&<Engineering go={go}/>}
      </div>
    </section>
  </div>
}
