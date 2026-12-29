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
  const light=React.useRef(1)
  const cold=view==='moon'||view==='vista'&&(site.ice||world.id===2)
  const rig=art?'embers':cold?'frost':world.landing==='lava'||world.id===19?'embers':site.ocean||site.flora?'twilight':null
  const air=cold?'#94c9ff':rig==='embers'?'#ff6129':rig==='twilight'?'#9984db':world.sky
  const [unavailable,setUnavailable]=useState(null)
  const [clear,setClear]=useState(false)
  const [walking,setWalking]=useState(null)
  const openPanel=React.useRef(open)
  useEffect(()=>{openPanel.current=open},[open])
  useEffect(()=>{
    if(walking===null)return
    if(clear||busy){setWalking(null);return}
    cue('step')
    const t=setTimeout(()=>{openPanel.current(walking);setWalking(null)},matchMedia('(prefers-reduced-motion: reduce)').matches?5:480)
    return ()=>clearTimeout(t)
  },[walking,clear,busy])
  return <main inert={busy} data-covering={site.flora?'moss':rig==='embers'?'cinder':null} data-light={rig} className={'scene surface'+(clear?' scenic':'')} style={{'--air':world.sky}}>
    {!clear&&<>
    {view==='vista'&&site.plate&&unavailable!==world.id?<img className={'landscape scenic-plate '+site.plate} alt="" src={landingImage(world,view)} onError={()=>setUnavailable(world.id)}/>:<Landscape view={view} world={world} light={light}/>}
    {view==='vista'&&<Veil site={site} world={world}/>}
    {view==='vista'&&<Atmosphere world={world} art={art} site={site}/>}
    </>}
    <SkyWatch world={world} site={site} active={clear} close={()=>setClear(false)} busy={busy}/>
    <button className="scenic-switch" aria-pressed={clear} onClick={()=>setClear(!clear)}>{clear?<EyeOff size={17}/>:<Eye size={17}/>}{clear?'Show menu':'Watch sky'}</button>
    {!clear&&<div className="ground-guide"><Moth light={light} wind={view==='moon'?0:site.wind} source={rig==='embers'||cold||site.plate==='halo'?1:-1} air={air} rig={rig} action={walking?'walk':'seated'}/></div>}
    {!clear&&view==='vista'&&fieldNote(world.id)&&<Wildlife world={world}/>}
    <div className="land-title" hidden={clear}>
      <span className="overline"><MapPin size={16}/>{world.zone} · {visitCount} {visitCount===1?'world':'worlds'} visited</span>
      <h1>{world.name}<span>.</span></h1>
      <p className="conditions">{art?'Black ice · Solar eclipse':view==='moon'?'Lunar highlands · Earthrise':site.region+' · '+site.weather}</p>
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
