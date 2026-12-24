import React,{useState,useRef,useEffect} from 'react'
import {Eclipse,Shuffle,Orbit,Plus,Minus,ChevronLeft,ChevronRight,Search,Check,Globe2,Navigation,Footprints,X,RotateCcw} from 'lucide-react'
import {worlds,wrap,clamp,fiction,firstFiction} from './worlds'
import {sphere} from './planet'
import {position,atlasURL} from './atlas.js'
import {flight} from './flight'
import {walkerPath,bodies} from './geometry'
import {Moth} from './Moth'

function Dial({select,id}){
 // Compressed orbits keep even Neptune reachable at the same zoom.
 const angles=[4.4,5.99,2.53,3.9,1.2,5.34,2.94,.18]
 return <div className="dial" aria-label="Solar System diagram">
    <div className="sun"/>
    {worlds.slice(0,8).map((w,i)=>{
      const d=11+5*i
      return <React.Fragment key={w.id}><span style={{width:d*2+'%'}}/>
      <button aria-label={w.name} title={w.name} onClick={()=>select(w.id)} style={{left:50+d*Math.cos(angles[i])+'%',top:50+d*Math.sin(angles[i])+'%'}} className={id===w.id?'chosen':''}>
        <i style={{'--p':w.mid,width:i===4?24:i===5?21:16,backgroundImage:'radial-gradient(circle at 28% 28%,transparent 25%,#060917 95%),url(./maps/'+w.name.toLowerCase()+'.webp)'}}/>
      </button></React.Fragment>
    })}
 </div>
}
export function Catalog({world,jump,select,close,visited}){
 const [query,set]=useState(''),[real,toggle]=useState(false)
 const pool=real?worlds.slice(0,firstFiction):fiction
 const data=(query?worlds:pool).filter(w=>(w.name+' '+w.zone+' '+w.label+' '+w.landing+' '+w.form+' '+w.biome).toLowerCase().includes(query.trim().toLowerCase()))
 const total=visited.filter(id=>id>=firstFiction).length
 return <div className="catalog">
   <div className="row"><h2>Star map</h2><button aria-label="Close map" className="round" onClick={close}><X/></button></div>
   <label className="search"><Search size={18}/><input value={query} onChange={e=>set(e.target.value)} placeholder={'Search '+worlds.length+' worlds'} aria-label="Search destinations"/></label>
   {!query&&<div className="tabs atlas-tabs">
      <button aria-pressed={!real} onClick={()=>toggle(false)}>Multiverse · 256</button>
      <button aria-pressed={real} onClick={()=>toggle(true)}>Real systems</button>
    </div>}
   <div className="list" key={real+'-'+query}>
     {!query&&!real&&<div className="explore-new">
       <span>{total} / 256 visited</span>
       <button className="inline" onClick={jump}><Shuffle size={16}/>Random world</button>
     </div>}
     {!query&&real&&<><Dial select={select} id={world.id}/><div className="hint">Illustrated orbits · Not to scale</div></>}
     {data.length===0&&<p>No worlds found. Try “Earth” or “ice”.</p>}
     {data.map((item,i)=><React.Fragment key={item.name}>
       {(!!query||real)&&data[i-1]?.zone!==item.zone&&<h3>{item.zone}</h3>}
       <button className={'result '+(world.id===item.id?'active':'')} onClick={()=>select(item.id)}>
         <i className="atlas-icon" style={position(item.id,worlds.length)}/>{item.name}
         {visited.includes(item.id)&&<Check size={16} aria-label="Visited"/>}
         <span>{item.label}</span>
       </button>
     </React.Fragment>)}
   </div>
 </div>
}
export function Globe({world,jump,busy,art,go,land,landing,showMap}){
 const canvas=useRef(),[zoom,setZoom]=useState(1),[ready,setReady]=useState(false)
 useEffect(()=>{
   let done=false,cleanup
   setReady(false)
   const atlas=new Image()
   atlas.fetchPriority='low'
   atlas.src=atlasURL
   sphere(canvas.current,world,art,()=>!done&&setReady(true),setZoom)
    .then(f=>{cleanup=f;if(done)f?.()}).catch(()=>{if(!done)setReady(false)})
   return()=>{done=true;cleanup?.()}
 },[world,art])
 const body=bodies(world)[0]
 const multi=world.id>=firstFiction
 return <main inert={busy} className={'space scene '+(landing?'landing':'')} style={{'--air':world.id===2?'#589ffd':world.sky,'--planet':world.mid}}>
   <div className="stars" aria-hidden="true"/>
   <div className={'planet-wrap form-'+world.form} style={{'--zoom':zoom,'--body-size':body.size,'--path':walkerPath(world)}}>
    {world.form==='sphere'&&<div className="planet-shadow"/>}
    {!ready&&<div className="planet-preview" style={position(world.id,worlds.length)}/>} 
    <canvas key={world.id+String(art)} ref={canvas} aria-label={world.name+' · Drag to rotate'} className="sphere"/>
    <div className={world.form==='sphere'?'walker':'walker shape-walk'}><Moth action={landing?'jump':'walk'}/></div>
   </div>
   <section className="globe-details">
    <span className="overline">{world.zone}{multi?' · '+world.label:''}</span>
    <div className={world.name.length>12?'world-name long-name':'world-name'}>
     <button aria-label="Previous planet" className="round" onClick={()=>go('space',wrap(world.id-1))}><ChevronLeft/></button>
     <h1>{world.name}</h1>
     <button aria-label="Next planet" className="round" onClick={()=>go('space',wrap(world.id+1))}><ChevronRight/></button>
    </div>
    <div className="group">
      <button className="primary" onClick={land}><Footprints/>Land here</button>
      <button className="ghost" onClick={()=>go('fly',world.id)}><Navigation/>Free flight</button>
    </div>
   </section>
   <div className="zoom-controls">
     <button className="round" aria-label="Zoom in" onClick={()=>setZoom(z=>clamp(z+.14,.68,1.48))}><Plus/></button>
     <button className="round" aria-label="Zoom out" onClick={()=>setZoom(z=>clamp(z-.14,.68,1.48))}><Minus/></button>
   </div>
   <button className="ghost map-button" onClick={showMap}><Orbit/>Star map</button>
   <div className="discover"><button onClick={jump}><Shuffle size={17}/>Random world</button>
     <span className="drag-note">Drag to rotate</span></div>
 </main>
}
export function Flight({world,jump,busy,go,showMap,art}){
 const canvas=useRef(),stick=useRef()
 const [info,setInfo]=useState([world.id,0]),[reset,resetView]=useState(0)
 useEffect(()=>flight(canvas.current,stick.current,id=>go('space',id),(id,d)=>setInfo(prev=>prev[0]===id&&prev[1]===d?prev:[id,d]),world.id,art),[world.id,reset,art])
 return <main inert={busy} className="scene flight">
   <canvas className="flight-field" ref={canvas} aria-label="Free flight. Drag the sky to turn. Use WASD or the joystick to move. Tap any planet to approach it."/>
   <div className="pilot"><Moth action="fly"/></div>
   <span className="reticle"/>
   <div className="flight-actions">
     <button className="ghost" onClick={showMap}><Orbit/>Star map</button>
     <button className="ghost jump-flight" onClick={jump}><Eclipse/>Wormhole</button>
     <button className="round" aria-label="Reset flight" onClick={()=>resetView(reset+1)}><RotateCcw/></button>
   </div>
   <div className="flight-guide"><span className="desktop-only">WASD to move · </span>Drag to turn · Tap a planet</div>
   <div className="stick" ref={stick} aria-hidden="true"><span/></div>
   <div className="target">
     <span className="overline">In sight</span>
     <button className="primary" onClick={()=>go('space',info[0])}><Globe2/>{worlds[info[0]].name}</button>
   </div>
 </main>
}
