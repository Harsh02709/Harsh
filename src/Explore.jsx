import {StarChart} from './StarChart'
import './chart.css'
import {Inspector} from './Inspector'
import {RingFlight} from './RingFlight'
import {Sky} from './Sky'
import {survey} from './field'
import React,{useState,useRef,useEffect,useEffectEvent} from 'react'
import {Eclipse,Leaf,ChevronsUp,Shuffle,Orbit,Plus,Minus,ChevronLeft,ChevronRight,Search,Check,Globe2,Navigation,Ellipsis,Footprints,X,RotateCcw} from 'lucide-react'
import {worlds,wrap,clamp,fiction,firstFiction} from './worlds'
import {sphere} from './planet'
import {position,atlasURL} from './atlas.js'
import {habitats,fieldNote} from './ecology.js'
import {flight} from './flight'
import {flightAssets} from './flightAssets'
import {walkerPath,bodies} from './geometry'
import {Moth} from './Moth'

function Dial({select,id}){
 // Compressed orbits keep even Neptune reachable at the same zoom.
 const angles=[4.4,5.99,2.53,3.9,1.2,5.34,2.94,.18]
 return <div role="group" className="dial" aria-label="Solar System diagram">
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
 const [query,set]=useState(''),[tab,toggle]=useState('all')
 const [selected,pick]=useState(world.id),[blocked,unavailable]=useState(!!navigator.connection?.saveData)
 const [spatial,show]=useState(false)
 const real=tab==='real',life=tab==='life'
 const pool=life?habitats.map(i=>worlds[i]):real?worlds.slice(0,firstFiction):fiction
 const data=(query?worlds:pool).filter(w=>(w.name+' '+w.zone+' '+w.label+' '+w.landing+' '+w.form+' '+w.biome+' '+(fieldNote(w.id)?.[0]||'')).toLowerCase().includes(query.trim().toLowerCase()))
 const total=visited.filter(id=>id>=firstFiction).length
 const active=data.find(w=>w.id===selected)||data[0]
 const draw=spatial&&!!active&&!blocked
 return <div className={'catalog'+(draw?' has-chart':'')}>
   <div className="row"><h2>Star map</h2>
     {!blocked&&<button className="chart-switch" aria-pressed={spatial} onClick={()=>show(!spatial)}><Orbit size={17}/>{spatial?'List view':'3D map'}</button>}
     <button aria-label="Close map" className="round" onClick={close}><X/></button></div>
   <label className="search"><Search size={18}/><input value={query} onChange={e=>set(e.target.value)} placeholder={'Search '+worlds.length+' worlds'} aria-label="Search destinations"/></label>
   {!query&&<div className="tabs atlas-tabs">
      <button aria-pressed={tab==='all'} onClick={()=>toggle('all')}>Multiverse</button>
      <button aria-pressed={life} onClick={()=>toggle('life')}><Leaf size={15}/>Living worlds</button>
      <button aria-pressed={real} onClick={()=>toggle('real')}>Real systems</button>
    </div>}
   <div className="atlas-body">
   {draw&&<StarChart data={data} active={active} pick={pick} select={select} systems={data.every(w=>w.id<firstFiction)} unavailable={unavailable}/>}
   <div className="list" key={tab+'-'+query}>
     {!query&&!real&&!life&&<div className="explore-new">
       <span>{total} / 256 visited</span>
       <button className="inline" onClick={jump}><Shuffle size={16}/>Random world</button>
     </div>}
     {life&&!query&&<p>Six fictional habitats. Land on a world to read its field notes.</p>}
     {!draw&&!query&&real&&<><Dial select={select} id={world.id}/><div className="hint">Illustrated orbits · Not to scale</div></>}
     {data.length===0&&<p>No worlds found. Try “Earth” or “ice”.</p>}
     {data.map((item,i)=><React.Fragment key={item.name}>
       {(!!query||real)&&data[i-1]?.zone!==item.zone&&<h3>{item.zone}</h3>}
       <button onFocus={()=>pick(item.id)} onPointerEnter={e=>{if(e.pointerType==='mouse')pick(item.id)}}
         className={'result '+(draw&&item===active?'located ':'')+(world.id===item.id?'active':'')} onClick={()=>select(item.id)}>
         <i className="atlas-icon" style={position(item.id,worlds.length)}/>{item.name}
         {visited.includes(item.id)&&<Check size={16} aria-label="Visited"/>}
         <span>{life&&!query?fieldNote(item.id)[0]:item.label}</span>
       </button>
     </React.Fragment>)}
   </div>
   </div>
 </div>
}
export function Globe({world,jump,busy,mode,view,go,land,landing,showMap}){
 const [software,fallBack]=useState(false)
 const canvas=useRef(),[zoom,setZoom]=useState(1),[ready,setReady]=useState(false)
 useEffect(()=>{
   let done=false,cleanup
   setReady(false)
   const atlas=new Image()
   atlas.fetchPriority='low'
   atlas.src=atlasURL
   const node=canvas.current
   const lost=()=>{if(!done){setReady(false);fallBack(true)}}
   node.addEventListener('webglcontextlost',lost)
   sphere(node,world,false,()=>!done&&setReady(true),setZoom,flightAssets,software,mode)
    .then(f=>{cleanup=f;if(done)f?.()}).catch(lost)
   return()=>{done=true;node.removeEventListener('webglcontextlost',lost);cleanup?.()}
 },[world,mode,software])
 const body=bodies(world)[0]
 const multi=world.id>=firstFiction
 return <main inert={busy} className={'space scene '+(landing?'landing':'')} style={{'--air':world.id===2?'#589ffd':world.sky,'--planet':world.mid}}>
   <div className="stars" aria-hidden="true"><Sky view={view}/></div>
   <div className={'planet-wrap form-'+world.form} style={{'--zoom':zoom,'--body-size':body.size,'--path':walkerPath(world)}}>
    {world.form==='sphere'&&<div className="planet-shadow"/>}
    {!ready&&<div className="planet-preview" style={position(world.id,worlds.length)}/>}
    <canvas key={world.id+String(software)} ref={canvas} aria-label={world.name+' · Drag to rotate'} className="sphere"/>
    <div className={world.form==='sphere'?'walker':'walker shape-walk'}><Moth key={world.id} air={world.id===2?'#71afff':world.sky} action={landing?'jump':'walk'}/></div>
   </div>
   <section className="globe-details">
    <span className="overline">{world.zone}{multi?' · '+world.label:''}</span>
    <div className={world.name.length>12?'world-name long-name':'world-name'}>
     <button aria-label="Previous planet" className="round" onClick={()=>go('space',wrap(world.id-1))}><ChevronLeft/></button>
     <h1>{world.name}</h1>
     <button aria-label="Next planet" className="round" onClick={()=>go('space',wrap(world.id+1))}><ChevronRight/></button>
    </div>
    {multi&&!fieldNote(world.id)&&<p className="orbit-weather">{survey(world).region} · {survey(world).weather}</p>}
    {fieldNote(world.id)&&<span className="biosignal"><Leaf size={16}/>Life detected · {fieldNote(world.id)[0]}</span>}
    <div className="group">
      <button className="primary" onClick={()=>land()}><Footprints/>Land here</button>
      <button className="ghost" onClick={()=>go('fly',world.id)}><Navigation/>Free flight</button>
    </div>
   </section>
   <Inspector world={world}/>
   {body.ring>0&&<button className="ghost enter-rings" onClick={()=>go('rings',world.id)}><Orbit/>Fly rings</button>}
   <div className="zoom-controls">
     <button className="round" aria-label="Zoom in" onClick={()=>setZoom(z=>clamp(z+.14,.68,1.48))}><Plus/></button>
     <button className="round" aria-label="Zoom out" onClick={()=>setZoom(z=>clamp(z-.14,.68,1.48))}><Minus/></button>
   </div>
   <button className="ghost map-button" onClick={showMap}><Orbit/>Star map</button>
   <div className="discover"><button aria-label="Random world" onClick={jump}><Shuffle size={17}/><span>Random world</span></button>
     <span className="drag-note">Drag to rotate</span></div>
 </main>
}
function FlightOptions({showMap,jump,reset}){
 const [open,setOpen]=useState(false)
 const group=useRef(),trigger=useRef()
 useEffect(()=>{
   if(!open)return
   function outside(e){
     if(!group.current?.contains(e.target))setOpen(false)
   }
   function escape(e){
     if(e.key!=='Escape')return
     e.preventDefault()
     e.stopPropagation()
     setOpen(false)
     trigger.current.focus({preventScroll:true})
   }
   document.addEventListener('pointerdown',outside,true)
   document.addEventListener('focusin',outside)
   window.addEventListener('keydown',escape,true)
   return ()=>{
     document.removeEventListener('pointerdown',outside,true)
     document.removeEventListener('focusin',outside)
     window.removeEventListener('keydown',escape,true)
   }
 },[open])
 function choose(action){
   setOpen(false)
   trigger.current.focus({preventScroll:true})
   action()
 }
 return <div ref={group}>
   <button className="round flight-options" aria-label="Flight options" ref={trigger}
     aria-expanded={open} aria-controls="flight-tools" onClick={()=>setOpen(!open)}>
     {open?<X size={19}/>:<Ellipsis size={22}/>}
   </button>
   <div className="flight-tools" id="flight-tools" hidden={!open} role="group" aria-label="Flight tools">
     <button onClick={()=>choose(showMap)}><Orbit/>Star map</button>
     <button onClick={()=>choose(jump)}><Eclipse/>Wormhole</button>
     <button onClick={()=>choose(reset)}><RotateCcw/>Reset flight</button>
   </div>
 </div>
}

export function Flight({world,jump,busy,approach,showMap,mode,land,steering,launch}){
 const canvas=useRef(),stick=useRef(),layer=useRef(),pilot=useRef(),ridge=useRef()
 // The renderer survives the launch. Its original callback still sees
 // the launch trip and would silently reject later taps and collisions.
 const navigate=useEffectEvent(approach)
 const [tracking,track]=useState(false),[stop,setOrbit]=useState(null)
 const orbit=stop?.id
 const [info,setInfo]=useState([null,0]),[reset,resetView]=useState(0)
 useEffect(()=>{
   track(false);setOrbit(null)
   steering.current={track,setOrbit,launch,ridge:ridge.current,pilot:pilot.current,bank:0,pitch:0,boost:false}
   return flight(canvas.current,stick.current,navigate,
     (id,d)=>setInfo(prev=>prev[0]===id&&prev[1]===d?prev:[id,d]),world.id,false,layer.current,steering,mode)
 },[world.id,reset,mode])
 const boost=(on,id='key')=>{
   const control=steering.current
   if(id!=null&&control.boostId!=null&&control.boostId!==id)return
   if(on)control.stopAuto?.()
   control.boostId=on?id:null;control.boost=on
 }
 return <main inert={busy} className={'scene flight'+(launch?' lifting':'')} style={launch?{'--duration':launch.duration+'ms'}:undefined}>
   <canvas className="flight-field" ref={canvas} tabIndex={0} aria-label="Free flight. Swipe in the direction you want to turn. Move the stick up or down to fly, left or right to steer. Use WASD to move and arrow keys to turn. Tap a planet to approach it. Auto circles each planet until you steer or land."/>
   <canvas className="near-field" ref={layer} aria-hidden="true"/>
   {launch&&<div ref={ridge} className="launch-ridge" aria-hidden="true"/>}
   <div ref={pilot} className="pilot"><div className="wake"/><Moth air={info[0]===2?'#71afff':worlds[info[0]??world.id].sky} action="fly" steering={steering}/></div>
   <span className="reticle"/>
   <Inspector world={world} flying/>
   <div className="flight-actions">
     <FlightOptions showMap={showMap} jump={jump} reset={()=>resetView(n=>n+1)}/>
     <button className="ghost flyby" title={tracking?'Resume manual flight':'Tour nearby planets'} aria-pressed={tracking} onClick={()=>{
       const s=steering.current
       s.manualOnly=!!s.path
       if(s.path)s.stopAuto()
       else s.startAuto?.()
     }}><Navigation/>Auto</button>
   </div>
   <div className="flight-guide"><span className="desktop-only">WASD to fly · Shift to boost · </span>Drag to turn · Tap a planet</div>
   <div className="throttle">
     <div className="stick" ref={stick} aria-hidden="true"><span/><i/><i/></div>
     <button className="boost" aria-label="Hold to boost forward" title="Hold to boost forward"
       onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);boost(true,e.pointerId)}}
       onPointerUp={e=>boost(false,e.pointerId)} onLostPointerCapture={e=>boost(false,e.pointerId)} onPointerCancel={e=>boost(false,e.pointerId)}
       onKeyDown={e=>{if(e.key===' '||e.key==='Enter')boost(true)}} onKeyUp={()=>boost(false)} onBlur={()=>boost(false,null)}>
       <ChevronsUp size={19}/><span>{info[1]>150?info[1]+' km/s':'Boost'}</span>
     </button>
   </div>
   {orbit!=null?<div key={orbit} className="target auto-land">
     <span className="overline" role="status">{worlds[orbit].name}</span>
     <div className="orbit-steps" role="group" aria-label="Automatic flight">
       <button className="round" aria-label="Previous planet" title="Previous planet" disabled={!stop.canBack}
         onClick={()=>steering.current.stepAuto(-1)}><ChevronLeft size={19}/></button>
       <button className="primary" aria-label={'Land on '+worlds[orbit].name} onClick={()=>land(orbit)}>Land</button>
       <button className="round" aria-label="Next planet" title="Next planet"
         onClick={()=>steering.current.stepAuto(1)}><ChevronRight size={19}/></button>
     </div>
   </div>:info[0]!=null&&<div className="target">
     <span className="overline">In sight</span>
     <button className="primary" onClick={()=>approach(info[0],steering.current.targets?.find(p=>p.id===info[0]))}><Globe2/>Approach {worlds[info[0]].name}</button>
   </div>}
 </main>
}

// Keep one lazy boundary so flight to orbit doesn't flash a loading screen.
export function Explorer({flying,rings,...props}){
  // Style changes update the existing renderers. Retain the active planet,
  // the camera transform, the loaded atlas and the autopilot's current leg.
  const steering=useRef({}),mode=useRef(props.view)
  mode.current=props.view
  useEffect(()=>{
    if(props.busy||(!flying&&!rings))return
    const shell=document.querySelector('.shell'),held=new Set()
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    let timer
    const wake=e=>{
      if(e?.type==='pointerdown')held.add(e.pointerId)
      if(e?.type==='pointerup'||e?.type==='pointercancel')held.delete(e.pointerId)
      if(e?.type==='blur'||e?.type==='visibilitychange')held.clear()
      shell.classList.remove('quiet')
      clearTimeout(timer)
      if(document.hidden||motion.matches)return
      timer=setTimeout(()=>{
        if(held.size||shell.querySelector(':focus-visible,[aria-expanded=true],dialog[open],.transit,.engine-panel'))return wake()
        const s=steering.current
        if(flying&&!s.manualOnly&&!s.path)s.startAuto?.()
        shell.classList.add('quiet')
      },flying?7000:5400)
    }
    const events=['pointermove','pointerdown','pointerup','pointercancel','keydown','keyup','focusin','blur']
    wake()
    events.forEach(k=>window.addEventListener(k,wake,{passive:true}))
    document.addEventListener('visibilitychange',wake)
    const preference=()=>{if(motion.matches)steering.current.stopAuto?.();wake()}
    motion.addEventListener('change',preference)
    return ()=>{
      clearTimeout(timer);shell.classList.remove('quiet')
      events.forEach(k=>window.removeEventListener(k,wake))
      document.removeEventListener('visibilitychange',wake)
      motion.removeEventListener('change',preference)
    }
  },[flying,rings,props.busy])
  if(rings)return <RingFlight {...props} mode={mode}/>
  return flying?<Flight {...props} mode={mode} steering={steering}/>:<Globe {...props} mode={mode}/>
}
