import React,{useEffect,useMemo,useRef,useState} from 'react'
import {Camera,Maximize,Minimize,Check,ChevronLeft,ChevronRight,List,Minus,Pause,Play,Plus,Scan,X} from 'lucide-react'
import {read,save,clamp} from './worlds'
import {skyCycle,logEvent,paintSky} from './phenomena'
import {bindLens,notes,programme,seconds,tick} from './observation'
import {drawTransit,postersReady,softwareView} from './skyPoster'
import './watch.css'

const motion=()=>matchMedia('(prefers-reduced-motion: reduce)')
const home=()=>({x:0,y:0,zoom:1})
const shots=['Lookout','Waterline','High pass']
const startTime=paused=>({time:paused?10:0,seen:0,last:null})
const number=i=>String(i).padStart(2,'0')

export function SkyWatch({world,site,active,busy,close}){
  // An explicit change of mode starts a fresh clock and releases GPU resources.
  return <Station key={Number(active)} {...{world,site,active,busy,close}}/>
}

function Station({world,site,active,busy,close}){
  const [extended,enable]=useState(false)
  const events=useMemo(()=>active?programme(world,site,extended):skyCycle(world,site),[active,world,site,extended])
  const [mode,shot]=useState(0),[clean,hide]=useState(false)
  const [index,select]=useState(0),event=events[index]??events[0]
  const [playing,play]=useState(()=>!motion().matches)
  const [book,record]=useState(()=>read('sightings',{}))
  const [zoom,setZoom]=useState(1)
  const field=useRef(),paper=useRef(),sky=useRef(),range=useRef(),list=useRef(),stage=useRef()
  const lens=useRef({...home(),travel:0,rise:0}),clock=useRef(startTime(!playing)),readout=useRef(1)
  const position=useRef({...lens.current})
  const seen=name=>!!book?.[world.id+'/'+name]
  function choose(i){
    list.current?.close()
    Object.assign(lens.current,home())
    clock.current=startTime(!playing)
    select((i+events.length)%events.length)
  }
  function adjust(by){
    if(!by)Object.assign(lens.current,home())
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
    if(!active)return
    const node=sky.current
    let ended=false
    const lost=()=>{
      enable(false);select(0)
      stage.current?.dispose();stage.current=null;node.hidden=true;delete node.dataset.preparing
      paper.current?.dispatchEvent(new Event('refresh'))
    }
    node.addEventListener('webglcontextlost',lost)
    const release=bindLens(field.current,lens.current,(x,y)=>{
      const eye=lens.current
      if(stage.current?.touchWater(x,y,clock.current.time))return
      if(y>.61)return
      eye.x=clamp(eye.x+(.5-x)/eye.zoom,-.26,.26)
      eye.y=clamp(eye.y+(.34-y)/eye.zoom,-.129,.129)
    })
    if(node.getContext('webgl2',{alpha:true,antialias:true})){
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
      ended=true;release();node.removeEventListener('webglcontextlost',lost)
      stage.current?.dispose();stage.current=null
    }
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
    if(busy)return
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
      const blocked=document.hidden||!w||!h||!!document.querySelector('dialog[open],header [aria-expanded=true],.transit')
      const current=clock.current
      if(tick(current,now,blocked,playing)){choose(index+1);return}
      if(blocked)return
      const dt=now-last;last=now
      if(!logged&&current.seen>=1.1){
        const update=logEvent(read('sightings',{}),world.id,event,Date.now())
        logged=true;record(update);save('sightings',update)
      }
      let moving=false
      for(const k in eye){
        const delta=lens.current[k]-eye[k]
        if(Math.abs(delta)>.0002)moving=true
        const pace=k==='travel'||k==='rise'?.0036:.014
        if(Math.abs(delta)<=.0002)eye[k]=lens.current[k]
        else eye[k]+=delta*(pref.matches?1:1-Math.exp(-dt*pace))
      }
      const t=current.time,renderer=stage.current
      if(previous===t&&!moving&&!renderer?.dirty)return
      previous=t
      if(range.current){
        range.current.value=String(t)
        range.current.style.setProperty('--played',100*t/seconds+'%')
        const value=Math.round((lens.current.zoom+Number.EPSILON)*10)/10
        if(readout.current!==value){readout.current=value;setZoom(value)}

      }
      if(!active){c.clearRect(0,0,w,h);paintSky(c,w,h,event,t,world.seed,pref.matches);return}
      if(sky.current.dataset.preparing)return
      let rendered=false
      if(renderer){
        try{rendered=renderer.draw(event,t,eye,w,h,dt,mode)}
        catch{renderer.dispose();stage.current=null;sky.current.hidden=true;enable(false);select(0)}
      }
      // A single presentation layer avoids an old poster ghosting over the first GPU frame.
      canvas.style.visibility=rendered?'hidden':'visible'
      if(!rendered){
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
        backup.finish(c,w,h,eye,t)
      }
    }
    frame=requestAnimationFrame(draw)
    return ()=>{cancelAnimationFrame(frame);ro.disconnect();canvas.removeEventListener('refresh',refresh);postersReady.removeEventListener('load',refresh)}
  },[active,busy,event,playing,world,mode,events])
  const count=events.filter(seen).length
  return <>
    <div className={active?'scope observing':'scope'} ref={field} aria-hidden="true">
      <canvas ref={paper}/>
      {active&&<canvas ref={sky}/>}
    </div>
    {active&&<>
      <div className="shots" data-quiet={clean}>
        <button className="camera-shot" onClick={()=>{
          const next=(mode+1)%shots.length
          Object.assign(lens.current,home(),{travel:Number(next!==0),rise:Number(next===2)})
          shot(next)
        }} aria-label={shots[mode]+' · Change viewpoint'} title="Change viewpoint"><Camera/><span>{shots[mode]}</span></button>
        <button className="clean-sky" aria-label={clean?'Show controls':'Hide controls'} title={clean?'Show controls':'Hide controls'}
          onClick={()=>hide(!clean)}>{clean?<Minimize/>:<Maximize/>}</button>
      </div>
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
