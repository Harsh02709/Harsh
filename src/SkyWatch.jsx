import {startingPoint,moveScout} from './scout'
import {attachStick} from './pilot'
import React,{useEffect,useMemo,useRef,useState} from 'react'
import {Navigation,ArrowUp,ArrowDown,Camera,Maximize,Minimize,Check,ChevronLeft,ChevronRight,List,Minus,Pause,Play,Plus,Scan,X} from 'lucide-react'
import {read,save,clamp} from './worlds'
import {skyCycle,logEvent,paintSky} from './phenomena'
import {bindLens,notes,programme,seconds,tick} from './observation'
import {drawTransit,postersReady,softwareView} from './skyPoster'
import './watch.css'

const motion=()=>matchMedia('(prefers-reduced-motion: reduce)')
const home=()=>({x:0,y:0,zoom:1})
const shots=['Lookout','Waterline','High pass','Survey']
const startTime=paused=>({time:paused?10:0,seen:0,last:null})
const number=i=>String(i).padStart(2,'0')

export function SkyWatch({world,site,active,busy,close,live,onStage,walking}){
  const [extended,enable]=useState(false)
  const shared=live||active
  const saving=navigator.connection?.saveData&&!active
  const events=useMemo(()=>shared?programme(world,site,extended):skyCycle(world,site),[shared,world,site,extended])
  const [mode,shot]=useState(0),[clean,hide]=useState(false)
  const opening={2:0,16:1,18:2,19:0,20:1,21:2,32:0}
  const [index,select]=useState(()=>live?opening[world.id]??0:0),event=events[index]??events[0]
  const [playing,play]=useState(()=>!motion().matches)
  const [book,record]=useState(()=>read('sightings',{}))
  const [zoom,setZoom]=useState(1)
  const field=useRef(),paper=useRef(),sky=useRef(),range=useRef(),list=useRef(),stage=useRef()
  const survey=useRef(),drive=useRef({side:0,ahead:0,climb:0}),keys=useRef(new Set())
  const lens=useRef({...home(),travel:0,rise:0,scout:0,...startingPoint()}),clock=useRef(startTime(!playing)),readout=useRef(1)
  const position=useRef({...lens.current})
  const blend=useRef(active?0:1)
  const approach=useRef(0)
  const step=useRef(0)
  useEffect(()=>{step.current=walking?performance.now():0},[walking])
  useEffect(()=>{
    if(!active)hide(false)
  },[active])
  function viewpoint(next){
    Object.assign(lens.current,home(),startingPoint(),{
      travel:Number(next!==0),rise:next===3?.44:Number(next===2),scout:Number(next===3)
    })
    shot(next)
  }
  useEffect(()=>{
    if(!active||(!extended&&mode===3))viewpoint(0)
  },[active,extended,mode])
  useEffect(()=>{
    if(!active||mode!==3||!extended||clean)return
    const held=keys.current,lever=drive.current
    const pad=attachStick(survey.current,(side,ahead)=>Object.assign(lever,{side,ahead}))
    const stop=()=>{pad.release();held.clear();lever.climb=0}
    const down=e=>{
      if(e.metaKey||e.altKey||e.ctrlKey||document.querySelector('dialog[open],header [aria-expanded=true]'))return
      if(/^Key[WASDQE]$/.test(e.code)){held.add(e.code);e.preventDefault()}
    }
    const up=e=>held.delete(e.code)
    window.addEventListener('keydown',down);window.addEventListener('keyup',up)
    window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop)
    return ()=>{
      stop();pad.dispose();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)
      window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop)
    }
  },[active,mode,extended,clean])
  const previousMode=useRef(shared)
  useEffect(()=>{
    if(previousMode.current!==shared){select(0);clock.current=startTime(!playing);previousMode.current=shared}
  },[shared])
  const seen=name=>!!book?.[world.id+'/'+name]
  function choose(i){
    list.current?.close()
    Object.assign(lens.current,home())
    clock.current=startTime(!playing)
    select((i+events.length)%events.length)
  }
  function adjust(by){
    if(!by)Object.assign(lens.current,home(),startingPoint())
    else lens.current.zoom=clamp(lens.current.zoom+by,.7,1.6)
  }
  useEffect(()=>{
    const pref=motion()
    const still=()=>{if(pref.matches){clock.current.time=10;play(false)}}
    const reset=()=>{clock.current.last=null}
    pref.addEventListener('change',still)
    document.addEventListener('visibilitychange',reset)
    return ()=>{
      pref.removeEventListener('change',still)
      document.removeEventListener('visibilitychange',reset)
    }
  },[])
  useEffect(()=>{
    if(!shared||saving)return
    const node=sky.current
    approach.current=false
    let ended=false
    const lost=()=>{
      enable(false);select(0);onStage(false)
      stage.current?.dispose();stage.current=null;node.hidden=true;delete node.dataset.preparing
      paper.current?.dispatchEvent(new Event('refresh'))
    }
    node.addEventListener('webglcontextlost',lost)
    node.hidden=false
    if(node.getContext('webgl2',{alpha:true,antialias:false})){
      node.dataset.preparing='true'
      import('./skyShow').then(({observatory})=>{
        if(!ended){
          stage.current=observatory(node,world,site)
          enable(true)
          delete node.dataset.preparing
        }
      }).catch(lost)
    }
    return ()=>{
      ended=true;node.removeEventListener('webglcontextlost',lost)
      stage.current?.dispose();stage.current=null
      delete node.dataset.preparing;onStage(false)
    }
  },[shared,world,site,onStage,saving])
  useEffect(()=>{
    if(!active)return
    return bindLens(field.current,lens.current,(x,y)=>{
      const eye=lens.current
      if(stage.current?.touchWater(x,y,clock.current.time))return
      if(y>.61)return
      eye.x=clamp(eye.x+(.5-x)/eye.zoom,-.26,.26)
      eye.y=clamp(eye.y+(.34-y)/eye.zoom,-.129,.129)
    })
  },[active,world,site])
  useEffect(()=>{
    if(!active||busy)return
    function onKey(e){
      if(document.querySelector('dialog[open],header [aria-expanded=true]')||e.altKey||e.ctrlKey||e.metaKey)return
      if(e.key==='Escape'){
        e.stopPropagation()
        if(clean){hide(false);return}
        close();document.querySelector('.scenic-switch')?.focus()
      }else if(e.target.closest('input,button,a,header'))return
      else if(e.key==='ArrowLeft')choose(index-1)
      else if(e.key==='ArrowRight')choose(index+1)
      else if(e.key===' ')play(!playing)
      else if(e.key==='+'||e.key==='-')adjust(e.key==='+'?.15:-.15)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown',onKey,true)
    return ()=>window.removeEventListener('keydown',onKey,true)
  })
  useEffect(()=>{
    if(busy&&!live)return
    const canvas=paper.current,c=canvas.getContext('2d'),pref=motion()
    clock.current.last=null
    let w=0,h=0,last=0,frame,previous,eye=position.current
    let logged=seen(event)
    const resize=()=>{
      w=canvas.clientWidth;h=canvas.clientHeight
      const dpr=Math.min(devicePixelRatio,1.5,2100/Math.max(w,h))
      canvas.width=w*dpr;canvas.height=h*dpr;c.setTransform(dpr,0,0,dpr,0,0)
      previous=null
    }
    let backup
    const refresh=()=>{previous=null}
    canvas.addEventListener('refresh',refresh)
    postersReady.addEventListener('load',refresh)
    const ro=new ResizeObserver(resize)
    ro.observe(canvas);resize()
    function draw(now){
      frame=requestAnimationFrame(draw)
      if(now-last<(active?15:32))return
      // Compile and present a settled landing behind the entry clouds.
      // No playback or discovery credit until the visitor can see the sky.
      if(busy&&(!stage.current||previous!=null&&!stage.current.dirty))return
      const blocked=document.hidden||!w||!h||!!document.querySelector('dialog[open],header [aria-expanded=true]')||
        (!busy&&!!document.querySelector('.transit'))
      const current=clock.current
      if(tick(current,now,blocked||busy,playing)){choose(index+1);return}
      if(blocked)return
      const dt=now-last;last=now
      if(!busy&&!logged&&current.seen>=1.1&&(active||!live||stage.current)){
        const update=logEvent(read('sightings',{}),world.id,event,Date.now())
        logged=true;record(update);save('sightings',update)
      }
      if(mode===3&&extended){
        const axis=(a,b)=>Number(keys.current.has('Key'+a))-Number(keys.current.has('Key'+b))
        const d=drive.current
        moveScout(lens.current,{side:d.side+axis('D','A'),ahead:d.ahead+axis('W','S'),climb:d.climb+axis('E','Q')},dt*.001)
      }
      let moving=false
      for(const k in eye){
        const delta=lens.current[k]-eye[k]
        if(Math.abs(delta)>.0002)moving=true
        const pace=k==='travel'||k==='rise'||k==='scout'?.0036:.014
        if(Math.abs(delta)<=.0002)eye[k]=lens.current[k]
        else eye[k]+=delta*(pref.matches?1:1-Math.exp(-dt*pace))
      }
      const t=current.time,renderer=stage.current
      const target=active?0:1
      blend.current+=(target-blend.current)*(pref.matches?1:1-Math.exp(-Math.min(75,dt)*.0046))
      if(Math.abs(blend.current-target)<.0008)blend.current=target
      const walk=step.current&&!pref.matches?Math.min(1,(now-step.current)/480):0
      if(previous===t&&!moving&&!renderer?.dirty&&blend.current===target&&!walk)return
      previous=t
      if(range.current){
        range.current.value=String(t)
        range.current.style.setProperty('--played',100*t/seconds+'%')
        const value=Math.round((lens.current.zoom+Number.EPSILON)*10)/10
        if(readout.current!==value){readout.current=value;setZoom(value)}

      }
      if(sky.current?.dataset.preparing&&!active)return
      if(!active&&!renderer){
        c.clearRect(0,0,w,h)
        if(!live)paintSky(c,w,h,event,t,world.seed,pref.matches)
        return
      }
      let rendered=false
      if(renderer){
        try{
          rendered=renderer.draw(event,t,eye,w,h,dt,mode,blend.current,walk)
          if(approach.current!==rendered){approach.current=rendered;onStage(rendered)}
        }
        catch{renderer.dispose();stage.current=null;sky.current.hidden=true;enable(false);select(0);onStage(false)}
      }
      // A single presentation layer avoids an old poster ghosting over the first GPU frame.
      canvas.style.visibility=rendered?'hidden':'visible'
      if(!rendered&&active){
        c.clearRect(0,0,w,h)
        backup??=softwareView(world,site)
        backup.begin(c,w,h,eye,t)
        if(!drawTransit(c,w,h,event,t,eye)){
          c.save()
          c.translate(w*(.5+eye.x),h*(.26+eye.y))
          c.scale(eye.zoom,eye.zoom);c.translate(-w*.5,-h*.26)
          paintSky(c,w,h,event,event==='Lightning'&&!playing&&t===10?11.25:clamp(t,.82,21.18),world.seed,false)
          c.restore()
        }
        backup.finish(c,w,h,eye,t,!canvas.closest('.no-traveller'))
      }
    }
    frame=requestAnimationFrame(draw)
    return ()=>{cancelAnimationFrame(frame);ro.disconnect();canvas.removeEventListener('refresh',refresh);postersReady.removeEventListener('load',refresh)}
  },[active,busy,event,playing,world,mode,events,live,site,onStage,extended])
  const count=events.filter(seen).length
  return <>
    <div className={active?'scope observing':'scope'} ref={field} aria-hidden="true">
      <canvas ref={paper}/>
      {shared&&<canvas ref={sky}/>}
    </div>
    {active&&<>
      <div className="shots" data-quiet={clean}>
        <button className="camera-shot" onClick={()=>{
          viewpoint((mode+1)%(extended?shots.length:3))
        }} aria-label={shots[mode]+' · Change viewpoint'} title="Change viewpoint"><Camera/><span>{shots[mode]}</span></button>
        <button className="clean-sky" aria-label={clean?'Show controls':'Hide controls'} title={clean?'Show controls':'Hide controls'}
          onClick={()=>hide(!clean)}>{clean?<Minimize/>:<Maximize/>}</button>
      </div>
      {mode===3&&extended&&!clean&&<div className="survey-pad" role="group" aria-label="Survey flight. Use WASD to move, E to rise and Q to descend.">
        <span><Navigation size={15}/>Survey<span> · WASD · Q / E</span></span>
        <div className="survey-stick" ref={survey} aria-hidden="true"><i/></div>
        <div className="elevation">{[1,-1].map(sign=>{
          const Icon=sign===1?ArrowUp:ArrowDown
          return <button key={sign} aria-label={sign===1?'Rise':'Descend'}
            onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drive.current.climb=sign}}
            onLostPointerCapture={()=>{drive.current.climb=0}}
            onClick={e=>{if(!e.detail)lens.current.lift=clamp(lens.current.lift+sign*2,-2,17)}}><Icon size={19}/></button>
        })}</div>
      </div>}
      <div className="lens" role="group" aria-label="Telescope">
        <button aria-label="Zoom out" onClick={()=>adjust(-.15)}><Minus/></button>
        <button aria-label={zoom.toFixed(1)+'× · Centre sky and reset zoom'} onClick={()=>adjust(0)}><Scan/><span>{zoom.toFixed(1)}×</span></button>
        <button aria-label="Zoom in" onClick={()=>adjust(.15)}><Plus/></button>
      </div>
      <section className="watch" aria-label="Sky playback">
        <button className="catalogue" aria-haspopup="dialog" onClick={()=>list.current.showModal()}>
          <List/> Sky log <span>{number(count)} / {number(events.length)}</span>
        </button>
        <h2 aria-live="polite" aria-atomic="true">{event}</h2>
        <p>{notes[event]}</p>
        <div className="watch-deck">
          <button aria-label="Previous sky event" onClick={()=>choose(index-1)}><ChevronLeft/></button>
          <button className="play-event" aria-label={playing?'Pause sky':'Play sky'} onClick={()=>{
            if(!playing&&clock.current.time>=seconds)clock.current.time=0
            play(!playing)
          }}>{playing?<Pause/>:<Play/>}</button>
          <button aria-label="Next sky event" onClick={()=>choose(index+1)}><ChevronRight/></button>
          <input type="range" ref={range} aria-label="Event time in seconds" min="0" max={seconds} step=".1"
            defaultValue={clock.current.time} onInput={e=>{clock.current.time=Number(e.currentTarget.value);play(false)}}/>
        </div>
      </section>
      <dialog ref={list} className="sky-list" aria-label="Sky log" onClick={e=>{if(e.target===list.current)list.current.close()}}
        onCancel={e=>{e.preventDefault();list.current.close()}}>
        <div>
          <div className="log-title"><h2>Sky log</h2><button aria-label="Close sky log" onClick={()=>list.current.close()}><X/></button></div>
          <p>{world.name} · {count} of {events.length} observed</p>
          {events.map((e,i)=><button key={e} aria-current={i===index} onClick={()=>choose(i)}>
            <small>{number(i+1)}</small><span>{e}<em>{notes[e]}</em></span>{seen(e)&&<Check aria-label="Observed"/>}
          </button>)}
          <p>Tap the sky to aim or drag to track. Pinch to zoom. Scrub to freeze time. The camera switches viewpoints.</p>
        </div>
      </dialog>
    </>}
  </>
}
