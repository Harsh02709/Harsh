import React,{useState,useEffect,useRef,lazy,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
import {Layers,Orbit,Menu,MapPin,Download,ChevronDown,Check,SunMedium,Eclipse,X,Globe2} from 'lucide-react'
import {person,companion,sections} from './data'
import {Panel,Surface} from './Portfolio'
import {Aperture,prepareLens,transitTime} from './Transit'
import {Moth} from './Moth'
import {read,save,worlds,selectWorld,initEngine,randomWorld} from './worlds'
import {cue,surface,toggle} from './audio'
import "./style.css"
import "./panels.css"
const part=name=>lazy(()=>import('./Explore').then(m=>({default:m[name]})))
const Globe=part('Globe'), Flight=part('Flight'), Catalog=part('Catalog')

function Clock(){
  const [now,setNow]=useState(new Date())
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(timer)},[])
  return <span className="location"><MapPin size={16}/>{person.location}<b>{now.toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})} IST</b></span>
}
function Hero({departing,launch,open,last,visited,go}){
  const [jump,setJump]=useState(false)
  useEffect(()=>{if(!departing){setJump(false);return}const tm=setTimeout(()=>setJump(true),525);return()=>clearTimeout(tm)},[departing])
  return <main className={'scene hero '+(departing?'depart':'')}>
    <div className="hero-art"/>
    <section className="hero-copy">
      <div className="role">{person.focus}</div>
      <h1>{person.name.split(' ')[0]} <br/>{person.name.split(' ').slice(1).join(' ')}<span>.</span></h1>
      <p>{person.intro}</p>
      <div className="group">
        <button className="primary" onClick={launch}><Orbit/>Explore space</button>
        <button className="ghost" onClick={()=>open('projects')}><Layers/>View projects</button>
      </div>
    </section>
    <div className="portal">{departing&&<Aperture/>}</div>
    <div className="hero-model"><Moth onClick={launch} label={'Enter space with '+companion.name} action={!departing?'idle':jump?'jump':'walk'}/></div>
    {visited.length>0&&<button className="resume-orbit" onClick={()=>go('space',last)}><Globe2 size={16}/>Resume at {selectWorld(last).name}</button>}
    <Clock/>
  </main>
}
function Header({go,open,art,changeArt,scene}){
 const [mode,setMode]=useState(false), [menu,setMenu]=useState(false)
 const ref=useRef()
 useEffect(()=>{
   const away=e=>{if(!ref.current?.contains(e.target)||e.key==='Escape'){setMode(false);setMenu(false)}}
   window.addEventListener('pointerdown',away);window.addEventListener('keydown',away)
   return()=>{window.removeEventListener('pointerdown',away);window.removeEventListener('keydown',away)}
 },[])
 const show=k=>{setMenu(false);setMode(false);open(k)}
 return <header ref={ref}>
  <button className="logo" aria-label="Home" onClick={()=>{setMode(false);setMenu(false);go('home',2)}}><img src="./emblem.svg" alt=""/></button>
  <nav className={menu?'visible':''}>
    <button onClick={()=>show('projects')}>Projects</button>
    <button onClick={()=>show('about')}>About</button>
    <button onClick={()=>show('contact')}>Contact</button>
    {scene!=='home'&&<button className="mobile-only" onClick={()=>{setMenu(false);go('home',2)}}>Home</button>}
  </nav>
  <div className="header-actions">
    <div className="style-menu">
      <button className="pick" aria-label="Visual style" aria-expanded={mode} onClick={()=>{setMode(!mode);setMenu(false)}}>{art?<Eclipse size={18}/>:<SunMedium size={18}/>}{art?'Eclipse':'Realistic'}<ChevronDown size={16}/></button>
      {mode&&<div className="choices">{[false,true].map(a=><button key={String(a)} onClick={()=>{changeArt(a);setMode(false)}} aria-pressed={art===a}>
        {a?<Eclipse/>:<SunMedium/>}<span>{a?'Eclipse':'Realistic'}<small>{a?'Anime & dark fantasy':'Natural colours'}</small></span>{a===art&&<Check size={16}/>}
      </button>)}</div>}
    </div>
    <a className="cv" href={person.resume} download>{person.resumeLabel}<Download size={17}/></a>
    <button className="menu mobile-only" aria-label="Menu" aria-expanded={menu} onClick={()=>{setMode(false);setMenu(!menu)}}>{menu?<X/>:<Menu/>}</button>
  </div>
 </header>
}
function soundtrack(state){
 save('audio',state);toggle(state)
}
function initialRoute(){
 const path=window.location.hash.slice(1)
 const orbital=path.match(/^world\/(\d+)$/)
 if(orbital&&worlds[+orbital[1]])return {scene:'space',id:+orbital[1],page:null}
 return {scene:'home',id:2,page:Object.hasOwn(sections,path)?path:null}
}
const entry=initialRoute()
function App(){
 const [scene,setScene]=useState(entry.scene),[id,setId]=useState(entry.id),[page,setPage]=useState(entry.page)
 const [art,setArt]=useState(read('art',false)),[audio,setAudio]=useState(false)
 const [visited,setVisited]=useState(()=>{let ids=read('visited',[]);return Array.isArray(ids)?[...new Set(ids.filter(i=>Number.isInteger(i)&&worlds[i]))]:[]})
 const [last,setLast]=useState(selectWorld(read('last',2)).id)
 const [transition,setTransition]=useState(false),clock=useRef([]),modal=useRef()
 const [warp,setWarp]=useState(null)
 const world=selectWorld(id)
 function stop(){clock.current.forEach(clearTimeout);clock.current=[];setTransition(false);setWarp(null)}
 function go(next,i=id){
   stop();setPage(null);setId(i);setScene(next)
   if(next!=='home'){save('last',i);setLast(i)}
   if(next==='land'&&!visited.includes(i)){
     const all=visited.concat(i);save('visited',all);setVisited(all)
   }
 }
 function open(key){stop();setPage(key)}
 function wormhole(){
   if(transition||warp)return
   const destination=randomWorld(id)
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return go('space',destination)
   stop();setPage(null);setWarp(selectWorld(destination));cue('portal')
   // Begin rendering the destination while it is still covered by the lens.
   clock.current=[setTimeout(()=>{
     setScene('space');setId(destination);setLast(destination);save('last',destination)
   },transitTime-265),setTimeout(stop,transitTime)]
 }
 function animate(next){
   if(transition||warp)return
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return go(next)
   setTransition(true);cue('step')
   clock.current=[setTimeout(()=>cue('portal'),430),setTimeout(()=>go(next),next==='space'?1240:1360)]
 }
 useEffect(()=>{
   const timer=setTimeout(prepareLens,900)
   return ()=>clearTimeout(timer)
 },[])
 useEffect(()=>{initEngine()
   if(read('audio',false)){
     const restore=e=>{if(!e.target.closest('.sound')){setAudio(true);toggle(true)}}
     window.addEventListener('click',restore,{capture:true,once:true})
     return()=>window.removeEventListener('click',restore,true)
   }
 },[])
 useEffect(()=>{surface(scene==='land')},[scene])
 useEffect(()=>{
   const hash=page&&page!=='map'?page:scene==='home'?'':'world/'+id
   if(hash!==location.hash.slice(1)){
     try{history.replaceState(null,'',location.pathname+location.search+(hash?'#'+hash:''))}catch{}
   }
 },[scene,page,id])
 useEffect(()=>{
   const navigate=()=>{
     const route=initialRoute()
     go(route.scene,route.id);setPage(route.page)
   }
   window.addEventListener('hashchange',navigate)
   return ()=>{window.removeEventListener('hashchange',navigate);clock.current.forEach(clearTimeout)}
 },[])
 useEffect(()=>{
   if(page&&!modal.current.open)modal.current.showModal()
   else if(!page)modal.current.close()
 },[page])
 useEffect(()=>{
   function key(e){
     if(e.key==='Escape'&&!page&&!document.querySelector('header [aria-expanded=true]')){
       if(transition||warp)stop()
       else if(scene!=='home')go(scene==='fly'?'space':'home')
     }
     if(scene==='space'&&!page&&!transition&&!warp&&!e.target.closest('header')){
       if(e.key==='ArrowRight'||e.key==='ArrowLeft')go('space',(id+worlds.length+(e.key==='ArrowRight'?1:-1))%worlds.length)
     }
   }
   window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })
 const close=()=>setPage(null)
 return <div className={'shell '+(art?'illustrated':'real')+' '+scene+'-mode'}>
   <Header go={go} open={open} art={art} changeArt={b=>{save('art',b);setArt(b)}} scene={scene}/>
   {scene==='home'&&<Hero departing={transition} launch={()=>animate('space')} open={open} last={last} visited={visited} go={go}/>}
   <Suspense fallback={<div className="loading">Loading orbit…</div>}>
    {scene==='space'&&<Globe jump={wormhole} busy={!!warp} key={world.id} world={world} art={art} go={go} landing={transition} land={()=>animate('land')} showMap={()=>open('map')}/>}
    {scene==='fly'&&<Flight jump={wormhole} busy={!!warp} world={world} go={go} art={art} showMap={()=>open('map')}/>}
   </Suspense>
   {warp&&<Aperture destination={warp}/>}
   {scene==='land'&&<Surface world={world} art={art} go={go} visitCount={visited.length} open={open}/>}
   <button aria-pressed={audio} aria-label={audio?'Mute audio':'Enable audio'} className={'sound '+(audio?'on':'')} onClick={()=>{soundtrack(!audio);setAudio(!audio)}}>
     <span className="wave">{[7,13,21,11,16,7].map((x,i)=><i key={i} style={{height:x,animationDelay:(i*.17)+'s'}}/>)}</span><span>Sound {audio?'on':'off'}</span>
   </button>
   <dialog ref={modal} aria-label={page==='map'?'Star map':sections[page]||'Portfolio'} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===modal.current)close()}}>
     {page==='map'?<Suspense fallback={<p>Opening map…</p>}><Catalog jump={wormhole} close={close} world={world} visited={visited} select={i=>go('space',i)}/></Suspense>:page?<Panel page={page} open={open} close={close} go={go}/>:null}
   </dialog>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>)
