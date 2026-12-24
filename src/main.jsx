import React,{useState,useEffect,useRef,lazy,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowUpRight,Orbit,Menu,MapPin,Download,ChevronDown,Check,SunMedium,MoonStar,Eclipse,X,Globe2,Aperture,Waypoints} from 'lucide-react'
import {person,companion,sections} from './data'
import {Panel,Surface} from './Portfolio'
import {Journey,prepareLens,durations} from './Journey'
import {Moth} from './Moth'
import {LiveSky,Scenes,Work} from './Exhibit'
import {landscapeURL} from './ecology'
import {atlasURL} from './atlas.js'
import {read,save,worlds,selectWorld,initEngine,randomWorld} from './worlds'
import {cue,surface,toggle,endPassage} from './audio'
import "./style.css"
import "./panels.css"
import "./cinema.css"
import "./studio.css"
const part=name=>lazy(()=>import('./Explore').then(m=>({default:m[name]})))
const Explorer=part('Explorer'), Catalog=part('Catalog')

function Clock(){
  const [now,setNow]=useState(new Date())
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(timer)},[])
  return <span className="location"><MapPin size={16}/>{person.location}<b>{now.toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})} IST</b></span>
}
const embers=Array.from({length:46},(_,i)=><i key={i} style={{left:(43+i*23.156%56)+'%',top:(32+i*9.382%55)+'%',animationDelay:-(i%13)+'s',animationDuration:(7+i%9)+'s'}}/>)
function Hero({departing,launch,open,resume,view,changeArt}){
  const [jump,setJump]=useState(false)
  useEffect(()=>{if(!departing){setJump(false);return}const tm=setTimeout(()=>setJump(true),525);return()=>clearTimeout(tm)},[departing])
  return <main inert={departing} className={'scene hero '+(departing?'depart':'')}>
    {view==='gravity'||view==='atlas'?<LiveSky key={view} mode={view}/>:<div key={view} className="hero-art"/>}
    {view==='vista'&&<div className="embers" aria-hidden="true">{embers}</div>}
    <section className="hero-copy">
      <div className="role">{person.focus}</div>
      <h1><b>{person.name.split(' ')[0]}</b> <br/><b>{person.name.split(' ').slice(1).join(' ')}<span>.</span></b></h1>
      <p>{person.intro}</p>
      <div className="group">
        <button className="primary" onClick={()=>open('projects')}>View projects<ArrowUpRight/></button>
        <button className="ghost" onClick={launch}><Orbit/>Explore space</button>
      </div>
    </section>

    <div className="hero-model"><Moth onClick={launch} label={'Enter space with '+companion.name} action={!departing?'idle':jump?'jump':'walk'}/></div>
    {resume}
    <Scenes view={view} styles={styles} changeArt={changeArt}/>
    <Clock/>
  </main>
}
const surfaceStyles=[
 ['vista','Realistic','Saturn at dusk',SunMedium],
 ['moon','Earthrise','From the lunar surface',MoonStar],
 ['eclipse','Eclipse','Anime & dark fantasy',Eclipse]
]
const styles=[
 ['gravity','Event horizon','Light & gravity',Aperture],
 ['atlas','Star globe',worlds.length+' names in motion',Waypoints],
 ...surfaceStyles
]
function Header({go,open,view,changeArt,scene,busy}){
 const [,styleName,,StyleIcon]=surfaceStyles.find(([id])=>id===view)
 const [mode,setMode]=useState(false), [menu,setMenu]=useState(false)
 const ref=useRef()
 useEffect(()=>{
   const away=e=>{if(!ref.current?.contains(e.target)||e.key==='Escape'){setMode(false);setMenu(false)}}
   window.addEventListener('pointerdown',away);window.addEventListener('keydown',away)
   return()=>{window.removeEventListener('pointerdown',away);window.removeEventListener('keydown',away)}
 },[])
 const show=k=>{setMenu(false);setMode(false);open(k)}
 return <header inert={busy} ref={ref}>
  <button className="logo" aria-label="Home" onClick={()=>{setMode(false);setMenu(false);go('home',2)}}><img src="./emblem.svg" alt=""/><span>Orbit</span></button>
  <nav className={menu?'visible':''} aria-label="Portfolio">
    <button onClick={()=>show('projects')}>Projects</button>
    {scene==='home'&&<button onClick={()=>show('map')}>Star map</button>}
    <button onClick={()=>show('about')}>About</button>
    <button onClick={()=>show('contact')}>Contact</button>
    {scene!=='home'&&<button className="mobile-only" onClick={()=>{setMenu(false);go('home',2)}}>Home</button>}
  </nav>
  <div className="header-actions">
    {scene!=='home'&&<div className="style-menu">
      <button className="pick" aria-label="Visual style" aria-expanded={mode} onClick={()=>{setMode(!mode);setMenu(false)}}><StyleIcon size={18}/>{styleName}<ChevronDown size={16}/></button>
      {mode&&<div className="choices">{surfaceStyles.map(([id,title,detail,Icon])=><button key={id} onClick={()=>{changeArt(id);setMode(false)}} aria-pressed={view===id}>
        <Icon/><span>{title}<small>{detail}</small></span>{id===view&&<Check size={16}/>}
      </button>)}</div>}
    </div>}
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
 const [view,setView]=useState(()=>{
   if(read('art',false))return 'eclipse'
   const saved=read('backdrop','gravity')
   return styles.some(s=>s[0]===saved)?saved:'gravity'
 })
 const [initial,setInitial]=useState(null)
 const surfaceView=view==='atlas'||view==='gravity'?'vista':view
 function changeArt(b){save('art',b==='eclipse');save('backdrop',b);setView(b)}
 const art=view==='eclipse'
 const [audio,setAudio]=useState(false)
 const [visited,setVisited]=useState(()=>{let ids=read('visited',[]);return Array.isArray(ids)?[...new Set(ids.filter(i=>Number.isInteger(i)&&worlds[i]))]:[]})
 const [last,setLast]=useState(selectWorld(read('last',2)).id)
 const clock=useRef([]),modal=useRef()
 const [trip,setTrip]=useState(null)
 const skip=useRef(null)
 const world=selectWorld(id)
 useEffect(()=>{if(trip)skip.current?.focus({preventScroll:true})},[trip])
 function stop(){endPassage();clock.current.forEach(clearTimeout);clock.current=[];setTrip(null)}
 function go(next,i=id){
   stop();arrive(next,i)
 }
 function arrive(next,i){
   window.scrollTo(0,0)
   setInitial(null);setPage(null);setId(i);setScene(next)
   if(next!=='home'){save('last',i);setLast(i)}
   if(next==='land'&&!visited.includes(i)){
     const all=visited.concat(i);save('visited',all);setVisited(all)
   }
 }
 function open(key,project=null){stop();setInitial(project);setPage(key)}
 function travel(kind,destination){
   if(trip)return
   const next=kind==='land'?'land':'fly'
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return go(next,destination)
   if(next==='fly'){
     import('./Explore')
     const atlas=new Image()
     atlas.src=atlasURL
   }
   else if(!art){
     const photo=new Image()
     photo.src=landscapeURL(world,surfaceView)
   }
   prepareLens()
   setPage(null)
   setTrip({kind,next,world:selectWorld(destination),started:performance.now()})
   cue(kind==='land'?'entry':'jump')
   if(kind==='launch')cue('step')
   const ms=durations[kind]
   clock.current=[
     setTimeout(()=>{if(kind!=='land')cue('portal')},410),
     setTimeout(()=>arrive(next,destination),ms*(next==='land'?.55:.68)),
     setTimeout(stop,ms)
   ]
 }
 const wormhole=()=>travel('warp',randomWorld(id))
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
     if(e.key==='Escape'&&!page&&!document.querySelector('header [aria-expanded=true],.scenes [aria-expanded=true]')){
       if(trip)stop()
       else if(scene!=='home')go(scene==='fly'?'space':'home')
     }
     if(scene==='space'&&!page&&!trip&&!e.target.closest('header')){
       if(e.key==='ArrowRight'||e.key==='ArrowLeft')go('space',(id+worlds.length+(e.key==='ArrowRight'?1:-1))%worlds.length)
     }
   }
   window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })
 const close=()=>{setInitial(null);setPage(null)}
 const resume=visited.length>0&&<button className="resume-orbit" onClick={()=>go('space',last)}><Globe2 size={16}/>Resume at {selectWorld(last).name}</button>
 return <div className={'shell '+(art?'illustrated':'real')+' '+scene+'-mode view-'+view+(trip?' enroute':'')}>
   <Header busy={!!trip} go={go} open={open} view={surfaceView} changeArt={changeArt} scene={scene}/>
   {scene==='home'&&<Hero changeArt={changeArt} view={view} departing={!!trip} launch={()=>travel('launch',2)} open={open} resume={resume}/>}
   {scene==='home'&&!trip&&<Work open={open}><Clock/>{resume}</Work>}
   <Suspense fallback={<div className="loading">Loading orbit…</div>}>
    {(scene==='space'||scene==='fly')&&<Explorer flying={scene==='fly'} jump={wormhole} busy={!!trip} key={world.id}
      world={world} art={art} go={go} landing={trip?.kind==='land'} land={()=>travel('land',id)} showMap={()=>open('map')}/>}
   </Suspense>
   {trip&&<Journey skipRef={skip} trip={trip} skip={()=>go(trip.next,trip.world.id)}/>}
   {scene==='land'&&<Surface view={surfaceView} busy={!!trip} world={world} art={art} go={go} visitCount={visited.length} open={open}/>}
   <button inert={!!trip} aria-pressed={audio} aria-label={audio?'Mute audio':'Enable audio'} className={'sound '+(audio?'on':'')} onClick={()=>{soundtrack(!audio);setAudio(!audio)}}>
     <span className="wave">{[7,13,21,11,16,7].map((x,i)=><i key={i} style={{height:x,animationDelay:(i*.17)+'s'}}/>)}</span><span>Sound {audio?'on':'off'}</span>
   </button>
   <dialog className={page==='projects'||page==='lab'?'work-panel':''} ref={modal} aria-label={page==='map'?'Star map':sections[page]||'Portfolio'} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===modal.current)close()}}>
     {page==='map'?<Suspense fallback={<p>Opening map…</p>}><Catalog jump={wormhole} close={close} world={world} visited={visited} select={i=>go('space',i)}/></Suspense>:page?<Panel initial={initial} page={page} open={open} close={close} go={go}/>:null}
   </dialog>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>)
