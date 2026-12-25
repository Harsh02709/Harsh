import {SkyWatch} from './SkyWatch'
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
  const cold=site.ice||world.id===2
  const rig=cold?'frost':world.landing==='lava'||world.id===19?'embers':site.ocean||site.flora?'twilight':null
  const air=cold?'#94c9ff':rig==='embers'?'#ff6129':rig==='twilight'?'#9984db':world.sky
  const [unavailable,setUnavailable]=useState(null)
  const [clear,setClear]=useState(false)
  const live=view==='vista'
  const [rendering,setRendering]=useState(false)
  const present=live&&rendering&&!busy
  const [walking,setWalking]=useState(null)
  useEffect(()=>{
    if(walking===null)return
    cue('step')
    const t=setTimeout(()=>{open(walking);setWalking(null)},matchMedia('(prefers-reduced-motion: reduce)').matches?5:480)
    return ()=>clearTimeout(t)
  },[walking])
  return <main inert={busy} data-covering={site.flora?'moss':rig==='embers'?'cinder':null} data-light={rig} className={'scene surface'+(clear?' scenic':'')+(present?' immersive':'')} style={{'--air':world.sky}}>
    {!clear&&!present&&<>
    {view==='vista'&&site.plate&&unavailable!==world.id?<img className={'landscape scenic-plate '+site.plate} alt="" src={landingImage(world,view)} onError={()=>setUnavailable(world.id)}/>:<Landscape view={view} world={world} art={art}/>}
    {view==='vista'&&<Veil site={site} world={world}/>}
    <Atmosphere world={world} art={art} site={site}/>
    </>}
    <SkyWatch live={live} onStage={setRendering} walking={walking} world={world} site={site} active={clear} close={()=>setClear(false)} busy={busy}/>
    <button className="scenic-switch" aria-pressed={clear} onClick={()=>setClear(!clear)}>{clear?<EyeOff size={17}/>:<Eye size={17}/>}{clear?'Show menu':'Watch sky'}</button>
    {!clear&&!present&&<div className="ground-guide">{live?<img className="arrival-stand" alt="" src="./poses/idle.webp"/>:<Moth wind={site.wind} source={rig==='embers'||cold||site.plate==='halo'?1:-1} air={air} rig={rig} action={walking?'walk':'seated'}/>}</div>}
    {!clear&&fieldNote(world.id)&&<Wildlife world={world} immersive={present}/>}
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
