import {createPortal} from 'react-dom'
import {startingPoint,moveScout} from './scout'
import {attachStick} from './pilot'
import React,{useEffect,useMemo,useRef,useState} from 'react'
import {Navigation,ArrowUp,ArrowDown,Camera,Maximize,Minimize,Check,ChevronLeft,ChevronRight,List,X} from 'lucide-react'
import {read,save,clamp} from './worlds'
import {skyCycle,logEvent,paintSky} from './phenomena'
import {bindLens,notes,programme,tick,darkness,impactShade,skyName} from './observation'
import {drawTransit,postersReady,softwareView,drawImpact} from './skyPoster'
import './watch.css'

const motion=()=>matchMedia('(prefers-reduced-motion: reduce)')
const home=()=>({x:0,y:0,zoom:1})
const shots=['Lookout','Waterline','High pass','Survey']
const startTime=paused=>({time:paused?10:0,seen:0,last:null})
const number=i=>String(i).padStart(2,'0')

export function SkyWatch({world,site,active,busy,close}){
  const [extended,enable]=useState(false)
  const events=useMemo(()=>active?programme(world,site,extended):skyCycle(world,site),[active,world,site,extended])
  const [mode,shot]=useState(0),[clean,hide]=useState(false)
  const [index,select]=useState(0),event=events[index]??events[0]
  const [playing,play]=useState(()=>!motion().matches)
  const [book,record]=useState(()=>read('sightings',{}))
  const shade=useRef(),field=useRef(),paper=useRef(),sky=useRef(),list=useRef(),stage=useRef()
  const survey=useRef(),drive=useRef({side:0,ahead:0,climb:0}),keys=useRef(new Set())
  const lens=useRef({...home(),travel:0,rise:0,scout:0,...startingPoint()}),clock=useRef(startTime(!playing))
  const position=useRef({...lens.current})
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
  const previousMode=useRef(active)
  useEffect(()=>{
    if(previousMode.current!==active){select(0);clock.current=startTime(!playing);previousMode.current=active}
  },[active])
  const seen=name=>!!book?.[world.id+'/'+name]
  function choose(i,reveal=false){
    list.current?.close()
    Object.assign(lens.current,home())
    clock.current={...startTime(!playing),reveal}
    select((i+events.length)%events.length)
  }
  useEffect(()=>{
    const pref=motion()
    const still=()=>{clock.current.time=10;play(!pref.matches)}
    const reset=()=>{clock.current.last=null}
    pref.addEventListener('change',still)
    document.addEventListener('visibilitychange',reset)
    return ()=>{
      pref.removeEventListener('change',still)
      document.removeEventListener('visibilitychange',reset)
    }
  },[])
  useEffect(()=>{
    if(!active){enable(false);return}
    const node=sky.current
    let ended=false
    const lost=()=>{
      if(ended)return
      enable(false);select(0)
      stage.current?.dispose();stage.current=null;node.hidden=true
      paper.current?.dispatchEvent(new Event('refresh'))
    }
    node.addEventListener('webglcontextlost',lost)
    node.hidden=false
    if(node.getContext('webgl2',{alpha:true,antialias:false})){
      import('./skyShow').then(({observatory})=>{
        if(!ended){
          stage.current=observatory(node,world,site)
          enable(true)
        }
      }).catch(lost)
    }
    return ()=>{
      ended=true;node.removeEventListener('webglcontextlost',lost)
      stage.current?.dispose();stage.current=null
    }
  },[active,world,site])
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
      const blocked=document.hidden||!w||!h||!!document.querySelector('dialog[open],header [aria-expanded=true]')||
        !!document.querySelector('.transit')
      const current=clock.current
      if(tick(current,now,blocked,playing,event)){
        choose(index+1,event==='Comet impact')
        return
      }
      if(blocked)return
      const dt=now-last;last=now
      if(!logged&&current.seen>=1.1){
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
      const t=!playing&&current.time===10&&event==='Copper moon'?7:current.time,renderer=stage.current
      if(previous===t&&!moving&&!renderer?.dirty)return
      previous=t
      if(!active){
        canvas.style.visibility='visible'
        c.clearRect(0,0,w,h)
        paintSky(c,w,h,event,t,world.seed,pref.matches)
        return
      }
      const fade=darkness(event,t,playing).toFixed(4)
      if(field.current.style.getPropertyValue('--blackout')!==fade)field.current.style.setProperty('--blackout',fade)
      const blackout=String(impactShade(event,t,current.reveal,playing))
      if(shade.current.style.opacity!==blackout)shade.current.style.opacity=blackout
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
        if(event!=='Comet impact'&&!drawTransit(c,w,h,event,t,eye,world.seed)){
          c.save()
          c.translate(w*(.5+eye.x),h*(.26+eye.y))
          c.scale(eye.zoom,eye.zoom);c.translate(-w*.5,-h*.26)
          paintSky(c,w,h,event,event==='Lightning'&&!playing&&t===10?11.25:clamp(t,.82,21.18),world.seed,false)
          c.restore()
        }
        backup.finish(c,w,h,eye,t,!canvas.closest('.no-traveller'))
        if(event==='Comet impact')drawImpact(c,w,h,eye,t,world.seed)
      }
    }
    frame=requestAnimationFrame(draw)
    return ()=>{cancelAnimationFrame(frame);ro.disconnect();canvas.removeEventListener('refresh',refresh);postersReady.removeEventListener('load',refresh)}
  },[active,busy,event,playing,world,mode,events,site,extended])
  const count=events.filter(seen).length
  return <>
    <div className={active?'scope observing':'scope'} ref={field} aria-hidden="true">
      <canvas ref={paper}/>
      {active&&<canvas ref={sky}/>}
    </div>
    {active&&<>
      {createPortal(<div className="impact-shade" aria-hidden="true" ref={shade}/>,document.body)}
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
      <section className="watch" aria-label="Sky observation">
        <button className="catalogue" aria-haspopup="dialog" onClick={()=>list.current.showModal()}>
          <List/> Sky log <span>{number(count)} / {number(events.length)}</span>
        </button>
        <div className="sighting">
          <button aria-label="Previous sky event" onClick={()=>choose(index-1)}><ChevronLeft/></button>
          <h2 aria-live="polite" aria-atomic="true">{skyName(event)}</h2>
          <button aria-label="Next sky event" onClick={()=>choose(index+1)}><ChevronRight/></button>
        </div>
        <p>{notes[event]}</p>
      </section>
      <dialog ref={list} className="sky-list" aria-label="Sky log" onClick={e=>{if(e.target===list.current)list.current.close()}}
        onCancel={e=>{e.preventDefault();list.current.close()}}>
        <div>
          <div className="log-title"><h2>Sky log</h2><button aria-label="Close sky log" onClick={()=>list.current.close()}><X/></button></div>
          <p>{world.name} · {count} of {events.length} observed</p>
          {events.map((e,i)=><button key={e} aria-current={i===index} onClick={()=>choose(i)}>
            <small>{number(i+1)}</small><span>{skyName(e)}<em>{notes[e]}</em></span>{seen(e)&&<Check aria-label="Observed"/>}
          </button>)}
          <p>Tap the sky to aim or drag to track. Choose a sighting here or use the arrow keys. The camera switches viewpoints.</p>
        </div>
      </dialog>
    </>}
  </>
}
