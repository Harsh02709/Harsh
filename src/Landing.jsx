import {skyCycle,logEvent} from './phenomena'
import {read,save} from './worlds'
import {Moth} from './Moth'
import {Veil} from './Veil'
import {survey,landingImage} from './field'
import React,{useEffect,useMemo,useState} from 'react'
import {Mail, Layers, ChevronRight, FlaskConical, UserRound, MapPin, Orbit, Eye, EyeOff} from 'lucide-react'
import {sections} from './showcase'
import {fieldNote} from './ecology'
import {Wildlife} from './Wildlife'
import {Atmosphere} from './Transit'
import {Landscape} from './Landscape'
import {cue} from './audio'

const marks=[Layers,FlaskConical,UserRound,Mail]
export default function Surface({world,art,view,go,open,visitCount,busy}){
  const site=useMemo(()=>survey(world),[world])
  const cycle=useMemo(()=>skyCycle(world,site),[world,site])
  const [[index,started],setTime]=useState(()=>[0,performance.now()])
  const [book,record]=useState(()=>read('sightings',{}))
  const event=cycle[index]
  const advance=()=>setTime([(index+1)%cycle.length,performance.now()])
  useEffect(()=>{
    if(busy)return
    const still=matchMedia('(prefers-reduced-motion: reduce)')
    const clock=setInterval(()=>{
      if(document.hidden||document.querySelector('dialog[open]'))return
      const age=performance.now()-started
      if(!still.matches&&age>=22000){advance();return}
      if(age>1100&&!book?.[world.id+'/'+event]){
        const updated=logEvent(book,world.id,event,Date.now())
        record(updated);save('sightings',updated)
      }
    },400)
    return ()=>clearInterval(clock)
  },[book,busy,event,started])
  const cold=site.ice||world.id===2
  const rig=cold?'frost':world.landing==='lava'||world.id===19?'embers':site.ocean||site.flora?'twilight':null
  const air=cold?'#94c9ff':rig==='embers'?'#ff6129':rig==='twilight'?'#9984db':world.sky
  const [unavailable,setUnavailable]=useState(null)
  const [clear,setClear]=useState(false)
  const [walking,setWalking]=useState(null)
  useEffect(()=>{
    if(walking===null)return
    cue('step')
    const t=setTimeout(()=>{open(walking);setWalking(null)},matchMedia('(prefers-reduced-motion: reduce)').matches?5:480)
    return ()=>clearTimeout(t)
  },[walking])
  return <main inert={busy} data-covering={site.flora?'moss':rig==='embers'?'cinder':null} data-light={rig} className={'scene surface'+(clear?' scenic':'')} style={{'--air':world.sky}}>
    {view==='vista'&&site.plate&&unavailable!==world.id?<img className={'landscape scenic-plate '+site.plate} alt="" src={landingImage(world,view)} onError={()=>setUnavailable(world.id)}/>:<Landscape view={view} world={world} art={art}/>}
    {view==='vista'&&<Veil site={site} world={world}/>}
    <Atmosphere world={world} art={art} site={site} event={event} started={started}/>
    <button className="scenic-switch" aria-pressed={clear} onClick={()=>setClear(!clear)}>{clear?<EyeOff size={17}/>:<Eye size={17}/>}{clear?'Show menu':'Watch sky'}</button>
    {clear&&<div className="observatory">
      <small>Sky log · {cycle.filter(e=>book?.[world.id+'/'+e]).length} / {cycle.length}</small>
      <strong>{event}</strong>
      <button onClick={advance} aria-label="Next sky event">Next event <ChevronRight size={16}/></button>
    </div>}
    <div className="ground-guide"><Moth wind={site.wind} source={rig==='embers'||cold||site.plate==='halo'?1:-1} air={air} rig={rig} action={walking?'walk':'seated'}/></div>
    {fieldNote(world.id)&&<Wildlife world={world}/>}
    <div className="land-title" hidden={clear}>
      <span className="overline"><MapPin size={16}/>{world.zone} · {visitCount} {visitCount===1?'world':'worlds'} visited</span>
      <h1>{world.name}<span>.</span></h1>
      <p className="conditions">{site.region} · {site.weather}</p>
      <div className="doors">
        {Object.entries(sections).map(([k,v],i)=>{
          const Icon=marks[i]
          return <button key={k} className={walking===k?'opening':''} onClick={()=>setWalking(k)}>
            <Icon/>{v}<ChevronRight/>
          </button>
        })}
      </div>
    </div>
    <button className="ghost return-space" onClick={()=>go('space',world.id)}><Orbit/>Back to orbit</button>
  </main>
}
