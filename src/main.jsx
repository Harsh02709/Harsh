import {mountKeys} from './depth'
import {Summit} from './Summit'
import {Inscription} from './Inscription'
import {Sky} from './Sky'
import React,{useState,useEffect,useRef,lazy,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
import {Enamel} from "./Enamel"
import {Orbit,Menu,MapPin,Download,ChevronDown,Check,SunMedium,MoonStar,Eclipse,X,Globe2,Aperture,Waypoints,Sunrise,LayoutList} from 'lucide-react'
import {person,companion,sections} from './showcase'
import {Classic} from './Profile'
import {readRoute,routeHash} from './routes'
import {Panel} from './Portfolio'
const Surface=lazy(()=>import('./Landing'))
import {Journey,prepareLens,prepareClouds,durations} from './Journey'
import {Moth} from './Moth'
import {LiveSky,Scenes,Work} from './Exhibit'
import {landingImage} from './field'
import {atlasURL} from './atlas.js'
import {read,save,worlds,selectWorld,initEngine,randomWorld} from './worlds'
import {cue,mixPhase,toggle,endPassage} from './audio'
import "./style.css"
import "./panels.css"
import "./cinema.css"
import "./studio.css"
import "./edition.css"
import "./finish.css"
import "./director.css"
import "./touch.css"
import "./opening.css"
import "./metal.css"
const part=name=>lazy(()=>import('./Explore').then(m=>({default:m[name]})))
const Explorer=part('Explorer'), Catalog=part('Catalog')

// Optional chunks can fail on a spotty mobile connection. Keep navigation,
// the résumé and the rest of the portfolio mounted and immediately usable.
class SceneBoundary extends React.Component {
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){
   if(!this.state.failed)return this.props.children
   return <section className="retry" role="alert">
     <h2>This scene couldn’t load.</h2>
     <p>Check your connection or keep browsing in Classic view.</p>
     <button className="primary" onClick={()=>location.reload()}>Try again</button>
     <button className="ghost" onClick={this.props.back}>Classic view</button>
   </section>
 }
}
function Clock(){
  const [now,setNow]=useState(new Date())
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(timer)},[])
  return <span className="location"><MapPin size={16}/>{person.location}<b>{now.toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})} IST</b></span>
}
const embers=Array.from({length:46},(_,i)=><i key={i} style={{left:(43+i*23.156%56)+'%',top:(32+i*9.382%55)+'%',animationDelay:-(i%13)+'s',animationDuration:(7+i%9)+'s'}}/>)
const light={gravity:'#ff9655',atlas:'#79bdff',dawn:'#ffca96',vista:'#ffae70',moon:'#8caeff',eclipse:'#e87771'}
function Hero({departing,launch,open,resume,view,changeArt,visible,toggleMoth}){
  const [jump,setJump]=useState(false)
  useEffect(()=>{if(!departing){setJump(false);return}const tm=setTimeout(()=>setJump(true),525);return()=>clearTimeout(tm)},[departing])
  return <main inert={departing} className={'scene hero '+(departing?'depart':'')}>
    {view==='dawn'?<div className="sunrise"><img className="dawn" alt="" src="./field/dawn.webp" srcSet="./field/dawn-sm.webp 1040w, ./field/dawn.webp 1672w" sizes="100vw" fetchPriority="high" onError={e=>{e.currentTarget.hidden=true}}/><Sky horizon/></div>:(view==='gravity'||view==='tide')?<Summit key={view} tidal={view==='tide'} visible={visible} launch={launch} departing={departing}/>:view==='atlas'?<LiveSky key={view} mode={view}/>:<div key={view} className="hero-art"/>}
    {view==='vista'&&<div className="embers" aria-hidden="true">{embers}</div>}
    <section className="hero-copy">
      <div className="role">{person.focus}<span>C++ &amp; Backend Engineering</span></div>
      <Inscription/>
      <p>{person.intro}</p>
      <div className="group">
        <button className="primary" onClick={()=>open('projects')}><Enamel/>View projects</button>
        <button className="ghost" onClick={launch}><Enamel planet/>Explore space</button>
      </div>
    </section>

    {visible&&view!=='gravity'&&view!=='tide'&&<div className="hero-model"><Moth key={view} air={light[view]} source={view==='dawn'?1:-1} wind={view==='moon'?0:view==='gravity'?1.6:.8} onClick={launch} label={'Enter space with '+companion.name} action={!departing?'idle':jump?'jump':'walk'}/></div>}
    {resume}
    <Scenes visible={visible} toggleMoth={toggleMoth} view={view} styles={styles} changeArt={changeArt}/>
    <Clock/>
  </main>
}
const surfaceStyles=[
 ['vista','Realistic','Saturn at dusk',SunMedium],
 ['moon','Earthrise','From the lunar surface',MoonStar],
 ['eclipse','Eclipse','Anime & dark fantasy',Eclipse]
]
const styles=[
 ['tide','High Tide','Above the ice rings',Orbit],
 ['dawn','Daybreak','Earth from the ridge',Sunrise],
 ['gravity','Event Horizon','Light & gravity',Aperture],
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
  <button className="logo" aria-label="Harsh Khatri home" onClick={()=>{setMode(false);setMenu(false);go('home',2)}}>{scene==='home'?<span className="orbit-lockup"><svg viewBox="0 0 46 40" aria-hidden="true"><circle cx="23" cy="20" r="13"/><ellipse cx="23" cy="20" rx="23" ry="6" transform="rotate(-33 23 20)"/><circle cx="39.5" cy="6" r="3.5"/></svg>Orbit</span>:<img src="./signet.svg" alt="Harsh Khatri"/>}</button>
  <nav className={menu?'visible':''} aria-label="Portfolio">
    <button onClick={()=>show('projects')}>Projects</button>
    {scene==='home'&&<button onClick={()=>show('map')}>Star map</button>}
    <button onClick={()=>show('about')}>About</button>
    <button onClick={()=>show('contact')}>Contact</button>
    {scene!=='home'&&scene!=='classic'&&<button className="mobile-only" onClick={()=>{setMenu(false);go('classic',2)}}>Classic view</button>}
    {scene!=='home'&&<button className="mobile-only"  onClick={()=>{setMenu(false);go('home',2)}}>Home</button>}
  </nav>
  <div className="header-actions">
    {scene!=='home'&&scene!=='classic'&&<div className="style-menu">
      <button className="pick" aria-label={styleName+' visual style'} aria-expanded={mode} onClick={()=>{setMode(!mode);setMenu(false)}}><StyleIcon size={18}/>{styleName}<ChevronDown size={16}/></button>
      {mode&&<div className="choices">{surfaceStyles.map(([id,title,detail,Icon])=><button key={id} onClick={()=>{changeArt(id);setMode(false)}} aria-pressed={view===id}>
        <Icon/><span>{title}<small>{detail}</small></span>{id===view&&<Check size={16}/>}
      </button>)}</div>}
    </div>}
    <button className="classic-switch" onClick={()=>{setMenu(false);go(scene==='classic'?'home':'classic',2)}} aria-label={scene==='classic'?'Cinematic view':'Classic view'} title={scene==='classic'?'Cinematic view':'Classic view'}>{scene==='classic'?<Orbit size={17}/>:<LayoutList size={17}/>}<span>{scene==='classic'?'Cinematic':'Classic'}<i> view</i></span></button>
    <a className="cv"  href={person.resume} download>{person.resumeLabel}<Download size={17}/></a>
    <button className="menu mobile-only" aria-label="Menu" aria-expanded={menu} onClick={()=>{setMode(false);setMenu(!menu)}}>{menu?<X/>:<Menu/>}</button>
  </div>
 </header>
}
function soundtrack(state){
 toggle(state)
}
const entry=readRoute(location.hash,history.state)
function App(){
 useEffect(mountKeys,[])
 const [scene,setScene]=useState(entry.scene),[id,setId]=useState(entry.id),[page,setPage]=useState(entry.page)
 const [view,setView]=useState(()=>{
   if(read('art',false))return 'eclipse'
   const saved=read('backdrop','tide')
   return styles.some(s=>s[0]===saved)?saved:'tide'
 })
 const [initial,setInitial]=useState(entry.initial)
 const [visible,setVisible]=useState(()=>read('traveller',true))
 const surfaceView=surfaceStyles.some(([id])=>id===view)?view:'vista'
 function writeRoute(state,replace=false){
   const hash=routeHash(state)
   const url=location.pathname+location.search+(hash?'#'+hash:'')
   if(location.hash.slice(1)===hash&&!replace)return
   history[replace?'replaceState':'pushState']({...state,orbit:true},'',url)
 }
 function close(){
   if(history.state?.orbit&&history.state?.page&&history.state?.parent){history.back();return}
   if(scene==='home'){
     const source=page==='projects'?['town','orbit','orvyn'][initial]:{map:'orbit',about:'profile',contact:'write',lab:'profile'}[page]
     location.replace(location.pathname+'#'+(source||'work'))
     return
   }
   setInitial(null);setPage(null);writeRoute({scene,id},true)
 }
 function onSelect(index){
   writeRoute({scene,id,page,initial:index,parent:history.state?.parent},true)
 }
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
   if(next==='home'){location.assign(location.pathname);return}
   writeRoute({scene:next,id:i},!!page||!!history.state?.page)
   window.scrollTo(0,0)
   setInitial(null);setPage(null);setId(i);setScene(next)
 }
 function open(key,project=null){
   stop()
   writeRoute({scene,id,page:key,initial:project,parent:page?history.state?.parent:true},!!page)
   setInitial(project);setPage(key)
 }
 function travel(kind,destination,target){
   if(trip)return
   const next=kind==='land'?'land':kind==='approach'?'space':'fly'
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return go(next,destination)
   if(next==='fly'){
     import('./Explore').catch(()=>{})
     const atlas=new Image()
     atlas.src=atlasURL
   }
   else if(next==='land'&&!art){
     import('./Landing').catch(()=>{})
     const photo=new Image()
     photo.src=landingImage(world,surfaceView)
   }
   const plane=kind==='launch'&&scene==='home'&&view==='gravity'?document.querySelector('.gravity .sky-plane'):null
   if(kind==='warp'||plane)prepareLens()
   if(kind==='land')prepareClouds()
   setPage(null)
   setTrip({kind,next,target,plane,world:selectWorld(destination),started:performance.now()})
   if(kind!=='approach')cue(kind==='land'?'entry':'jump')
   if(kind==='launch')cue('step')
   const ms=durations[kind]
   clock.current=[
     setTimeout(()=>{if(kind==='warp'||plane)cue('portal')},410),
     setTimeout(()=>arrive(next,destination),ms*(kind==='land'?.51:kind==='approach'?.61:plane?.56:.59)),
     setTimeout(stop,ms)
   ]
 }
 const wormhole=()=>travel('warp',randomWorld(id))
 useEffect(()=>{
   if(scene==='home'||scene==='classic')return
   initEngine()
 },[scene])
 useEffect(()=>{mixPhase(scene)},[scene])
 useEffect(()=>{
   // Direct links and browser history bypass arrive().
   if(scene==='land'&&!visited.includes(id)){
     const ids=[...visited,id]
     setVisited(ids);save('visited',ids)
   }
   if(['space','fly','rings','land'].includes(scene)&&id!==last){setLast(id);save('last',id)}
 },[scene,id,visited,last])
 useEffect(()=>{
   const navigate=()=>{
     const route=readRoute(location.hash,history.state)
     stop();setInitial(route.initial);setScene(route.scene);setId(route.id);setPage(route.page)
   }
   window.addEventListener('popstate',navigate)
   window.addEventListener('hashchange',navigate)
   return ()=>{window.removeEventListener('popstate',navigate);window.removeEventListener('hashchange',navigate);clock.current.forEach(clearTimeout)}
 },[])
 useEffect(()=>{
   if(page&&!modal.current.open)modal.current.showModal()
   else if(!page)modal.current.close()
 },[page])
 useEffect(()=>{
   function key(e){
     if(e.key==='Escape'&&!page&&!document.querySelector('dialog[open],header [aria-expanded=true],.scenes [aria-expanded=true]')){
       if(trip)stop()
       else if(scene!=='home')go(scene==='fly'||scene==='rings'?'space':'home')
     }
     if(scene==='space'&&!page&&!trip&&!e.target.closest('header,.engine-panel')){
       if(e.key==='ArrowRight'||e.key==='ArrowLeft')go('space',(id+worlds.length+(e.key==='ArrowRight'?1:-1))%worlds.length)
     }
   }
   window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })

 const resume=visited.length>0&&<button className="resume-orbit" onClick={()=>go('space',last)}><Globe2 size={16}/>Resume at {selectWorld(last).name}</button>
 return <div className={'shell '+(art?'illustrated':'real')+' '+scene+'-mode view-'+view+(view==='tide'?' view-gravity':'')+(trip?' enroute':'')+(visible?'':' no-traveller')}>
   <Header busy={!!trip} go={go} open={open} view={surfaceView} changeArt={changeArt} scene={scene}/>
   {scene==='classic'&&<Classic open={open} explore={()=>travel('launch',2)}/>}
   {scene==='home'&&<Hero visible={visible} toggleMoth={()=>{save('traveller',!visible);setVisible(!visible)}} changeArt={changeArt} view={view} departing={!!trip} launch={()=>travel('launch',2)} open={open} resume={resume}/>}
   {scene==='home'&&!trip&&<Work open={open} go={go}><Clock/>{resume}</Work>}
   <SceneBoundary key={scene+'/'+id} back={()=>go('classic',2)}>
   <Suspense fallback={<div className="loading">Loading orbit…</div>}>
    {(scene==='space'||scene==='fly'||scene==='rings')&&<Explorer rings={scene==='rings'} flying={scene==='fly'} jump={wormhole} busy={!!trip} key={world.id}
      world={world} art={art} go={go} approach={(i,p)=>travel('approach',i,p)} landing={trip?.kind==='land'} land={()=>travel('land',id)} showMap={()=>open('map')}/>}
   </Suspense>
   {scene==='land'&&<Suspense fallback={<div className="loading">Preparing the surface…</div>}><Surface key={world.id} view={surfaceView} busy={!!trip} world={world} art={art} go={go} visitCount={visited.length} open={open}/></Suspense>}
   </SceneBoundary>
   {trip&&<Journey skipRef={skip} trip={trip} skip={()=>go(trip.next,trip.world.id)}/>}
   <button inert={!!trip} aria-pressed={audio} aria-label={audio?'Sound on':'Sound off'} className={'sound '+(audio?'on':'')} onClick={()=>{soundtrack(!audio);setAudio(!audio)}}>
     <span className="wave">{[7,13,21,11,16,7].map((x,i)=><i key={i} style={{height:x,animationDelay:(i*.17)+'s'}}/>)}</span><span>Sound {audio?'on':'off'}</span>
   </button>
   <dialog className={page==='projects'||page==='lab'?'work-panel':''} ref={modal} aria-label={page==='map'?'Star map':sections[page]||'Portfolio'} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===modal.current)close()}}>
     {page==='map'?<SceneBoundary back={()=>go('classic',2)}><Suspense fallback={<p>Opening map…</p>}><Catalog jump={wormhole} close={close} world={world} visited={visited} select={i=>go('space',i)}/></Suspense></SceneBoundary>:page?<Panel key={page} onSelect={onSelect} initial={initial} page={page} open={open} close={close} go={go}/>:null}
   </dialog>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>)
