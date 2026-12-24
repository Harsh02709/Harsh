import React,{useEffect,useState} from 'react'
import {Mail, Github, Linkedin, FileText, Copy, Check, Layers, ChevronRight, FlaskConical, UserRound, MapPin, Orbit, X, ExternalLink, Globe2} from 'lucide-react'
import {person,sections,projects,experiments,companion} from './data'
import {fieldNote} from './ecology'
import {Wildlife} from './Wildlife'
import {Atmosphere} from './Transit'
import {Landscape} from './Landscape'
import {cue} from './audio'

const marks=[Layers,FlaskConical,UserRound,Mail]
export function Surface({world,art,view,go,open,visitCount,busy}){
  const [walking,setWalking]=useState(null)
  useEffect(()=>{
    if(walking===null)return
    cue('step')
    const t=setTimeout(()=>{open(walking);setWalking(null)},matchMedia('(prefers-reduced-motion: reduce)').matches?5:480)
    return ()=>clearTimeout(t)
  },[walking])
  return <main inert={busy} className="scene surface">
    <Landscape view={view} world={world} art={art}/>
    <Atmosphere world={world} art={art}/>
    {fieldNote(world.id)&&<Wildlife world={world}/>}
    <div className="land-title">
      <span className="overline"><MapPin size={16}/>{world.name} · {visitCount} {visitCount===1?'world':'worlds'} visited</span>
      <h1>Portfolio<span>.</span></h1>
      <div className="doors">
        {Object.entries(sections).map(([k,v],i)=>{
          const Icon=marks[i]
          return <button key={k} className={walking===k?'opening':''} onClick={()=>setWalking(k)}>
            <Icon/>{v}<ChevronRight/>
          </button>
        })}
        <div className={'moth-small '+(walking?'enter':'')} style={{'--row':walking?Object.keys(sections).indexOf(walking):0}} aria-hidden="true">
          <img src={walking?companion.stride:companion.seated} alt=""/>
        </div>
      </div>
    </div>
    <button className="ghost return-space" onClick={()=>go('space',world.id)}><Orbit/>Back to orbit</button>
  </main>
}

function Projects({lab,go}){
  const data=lab?experiments:projects
  const [active,set]=useState(0)
  return <div className="projects">
    {data.map((p,i)=><article key={p.name} className={active===i?'expanded':''}>
      <button className="project-heading" onClick={()=>set(active===i?null:i)} aria-expanded={active===i}>
        <span className={'thumb '+p.art}/><span><small>{p.category}</small><strong>{p.name}</strong></span><ChevronRight/>
      </button>
      {active===i&&<div className="project-body">
        <p>{p.summary}</p>
        {p.art==='orbit'&&<div className="project-view">
          <img src="./cinema/vista.webp" alt="Saturn's rings at dusk in the opening scene of Orbit"/>
        </div>}
        <p>{p.detail}</p>
        {p.art==='orbit'&&<details className="engineering">
          <summary>How the renderer works</summary>
          <h3>From orbit to the ground</h3>
          <p>I use one seed per planet to link its terrain, shape and landing site. C++ generates the elevation field in WebAssembly. A worker prepares the textures for free flight while the camera keeps moving.</p>
          <h3>Where the rings cross</h3>
          <p>On Gemini Drift, each planet has its own tilted ring plane. The renderer checks depth to decide which bands pass in front of each planet. Drag the twins to see how their surfaces move under the rings.</p>
          <h3>Inside the wormhole</h3>
          <p>I trace the view from inside two tubes in WebAssembly, then spin their sky maps at different speeds. Trails curve around the flight path and stretch as they pass the camera.</p>
          <button className="inline" onClick={()=>go('space',16)}><Orbit size={17}/>See Gemini Drift</button>
        </details>}
        <div className="tags">{p.tech.map(t=><span key={t}>{t}</span>)}</div>
        <div className="project-actions">
          {p.link&&<a className="inline" href={p.link} target="_blank" rel="noreferrer">{p.action}<ExternalLink size={16}/></a>}
          {p.art==='orbit'&&<button className="inline" onClick={()=>go('space',2)}><Globe2 size={17}/>Explore Earth</button>}
          {p.demo&&<button className="inline" onClick={()=>p.demo==='moth'?go('home',2):go('space',p.demo==='twins'?16:p.demo==='earth'?2:16+Math.floor(Math.random()*256))}><Orbit size={18}/>{p.demo==='moth'?'Meet Moth':p.demo==='earth'?'Orbit Earth':p.demo==='twins'?'Visit the twin giants':'Visit a generated world'}</button>}
        </div>
      </div>}
     </article>)}
  </div>
}
function Contact(){
  const [copied,setCopied]=useState('')
  async function copy(){
    try{await navigator.clipboard.writeText(person.email);setCopied('Copied')}
    catch{setCopied('Select the address to copy it')}
    setTimeout(()=>setCopied(''),3000)
  }
  return <div className="contact">
    <p>I’m interested in software engineering internships and collaborations. Email is the easiest way to reach me.</p>
    <div className="row"><a href={'mailto:'+person.email}><Mail/>{person.email}</a>
    <button onClick={copy} aria-label="Copy email" className="round">{copied==='Copied'?<Check/>:<Copy/>}</button></div>
    <span role="status">{copied}</span>
    <a href={person.linkedin} target="_blank" rel="noreferrer"><Linkedin/>LinkedIn<ExternalLink size={16}/></a>
    <a href={person.github} target="_blank" rel="noreferrer"><Github/>GitHub<ExternalLink size={16}/></a>
  </div>
}
function About(){
  return <div className="about-copy">
   <p>{person.bio}</p>
   <h3>Experience</h3>
   <p>I shipped Intergalacto-1 on Steam and built this portfolio in C++ and JavaScript. I’ve also managed a community of over 10,000 members and worked with international clients.</p>
   <h3>Tools I work with</h3>
   <div className="tags">{person.skills.map(s=><span key={s}>{s}</span>)}</div>
   <h3>Education</h3><p>{person.education}</p>
   <a className="primary" href={person.resume} target="_blank" rel="noreferrer"><FileText/>{person.resumeLabel}</a>
   <a className="credits" href="./NOTICE.txt" target="_blank" rel="noreferrer">Image credits and licences</a>
  </div>
}
export function Panel({page,open,go,close}){
  return <div className="info-panel">
    <div className="row"><h2>{sections[page]}</h2><button className="round" onClick={close} aria-label="Close panel"><X/></button></div>
    <div className="tabs">
    {Object.entries(sections).map(([k,value],i)=>
      <button key={k} aria-pressed={page===k} onClick={()=>open(k)}>{['Major','Minor','About','Contact'][i]}</button>)}
    </div>
    <div className="panel-content" key={page}>
      {page==='about'?<About/>:page==='contact'?<Contact/>:<Projects lab={page==='lab'} go={go}/>}
    </div>
  </div>
}
