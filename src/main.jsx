import React,{useState,useEffect,useRef,lazy,Suspense} from 'react'
import {createRoot} from 'react-dom/client'
import {Menu,Download,X,SunMedium,MoonStar,Eclipse,ChevronDown,Check,Orbit,LayoutList} from 'lucide-react'
import {person,sections,projects,experiments} from './showcase'
import {Classic} from './Profile'
import {readRoute,routeHash} from './routes'
import {Panel} from './Portfolio'
const Surface=lazy(()=>import('./Landing'))
import {Journey,prepareLens,prepareClouds,durations} from './Journey'
import {landingImage} from './field'
import {atlasURL} from './atlas.js'
import {read,save,worlds,selectWorld,initEngine,randomWorld} from './worlds'
import {cue,mixPhase,toggle,endPassage,listenForSound} from './audio'
import "./style.css"
import "./panels.css"
import "./cinema.css"
import "./studio.css"
import "./edition.css"
import "./finish.css"
import "./director.css"
import "./touch.css"
import "./helm.css"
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
const surfaceStyles=[
 ['vista','Realistic','Saturn at dusk',SunMedium],
 ['moon','Earthrise','Lunar ridges and Earthlight',MoonStar],
 ['eclipse','Eclipse','Black ice and a moving sun',Eclipse]
]
function Header({go,open,view,changeArt,scene,busy,visible,toggleMoth,last}){
 const [,styleName,,StyleIcon]=surfaceStyles.find(([id])=>id===view)
 const [mode,setMode]=useState(false), [menu,setMenu]=useState(false)
 const ref=useRef()
 useEffect(()=>{
   const away=e=>{if(!ref.current?.contains(e.target)||e.key==='Escape'){setMode(false);setMenu(false)}}
   window.addEventListener('focusin',away);window.addEventListener('pointerdown',away);window.addEventListener('keydown',away)
   return()=>{window.removeEventListener('focusin',away);window.removeEventListener('pointerdown',away);window.removeEventListener('keydown',away)}
 },[])
 const show=k=>{setMenu(false);setMode(false);open(k)}
 return <header inert={busy} ref={ref}>
  <button className="logo" aria-label="Harsh Khatri home" onClick={()=>{setMode(false);setMenu(false);go('home',2)}}><img src="./signet.svg" alt=""/></button>
  <nav id="orbit-navigation" className={menu?'visible':''} aria-label="Portfolio">
    <button onClick={()=>show('projects')}>Projects</button>
    {scene!=='fly'&&scene!=='space'&&<button onClick={()=>show('map')}>Star map</button>}
    <button onClick={()=>show('about')}>About</button>
    <button onClick={()=>show('contact')}>Contact</button>
    {scene!=='classic'&&<button className="mobile-only" onClick={()=>{setMenu(false);go('classic',2)}}>Classic view</button>}
    <button className="mobile-only" onClick={()=>go('home',2)}>Home</button>
  </nav>
  <div className="header-actions">
    {scene!=='classic'&&<div className="style-menu">
      <button className="pick" aria-label={styleName+' visual style'} aria-expanded={mode} onClick={()=>{setMode(!mode);setMenu(false)}}><StyleIcon size={18}/>{styleName}<ChevronDown size={16}/></button>
      {mode&&<div className="choices">{surfaceStyles.map(([id,title,detail,Icon])=><button key={id} onClick={()=>{changeArt(id);setMode(false)}} aria-pressed={view===id}>
        <Icon/><span>{title}<small>{detail}</small></span>{id===view&&<Check size={16}/>}
      </button>)}
        <button onClick={toggleMoth}>{visible?'Hide':'Show'} traveller</button>
        {last!=null&&<button onClick={()=>go('space',last)}>Resume at {selectWorld(last).name}</button>}
      </div>}
    </div>}
    <button className="classic-switch" onClick={()=>{setMenu(false);go(scene==='classic'?'home':'classic',2)}} aria-label={scene==='classic'?'Cinematic view':'Classic view'} title={scene==='classic'?'Cinematic view':'Classic view'}>{scene==='classic'?<Orbit size={17}/>:<LayoutList size={17}/>}<span>{scene==='classic'?'Cinematic':'Classic'}<i> view</i></span></button>
    <a className="cv"  href={person.resume} download>{person.resumeLabel}<Download size={17}/></a>
    <button className="menu mobile-only" aria-label="Menu" aria-controls="orbit-navigation" aria-expanded={menu} onClick={()=>{setMode(false);setMenu(!menu)}}>{menu?<X/>:<Menu/>}</button>
  </div>
 </header>
}
// Play the ascent only on entry from the film homepage. Bookmarks
// and the back button should open free flight without replaying it.
const launching=location.hash==='#launch/2'
if(launching)history.replaceState(null,'','#fly/2')
const entry=readRoute(location.hash,history.state)
function App(){
 const [scene,setScene]=useState(entry.scene),[id,setId]=useState(entry.id),[page,setPage]=useState(entry.page)
 const [view,setView]=useState(()=>{
   if(read('art',false))return 'eclipse'
   const saved=read('backdrop','vista')
   return surfaceStyles.some(s=>s[0]===saved)?saved:'vista'
 })
 const [initial,setInitial]=useState(entry.initial)
 const [visible,setVisible]=useState(()=>read('traveller',true))
 function writeRoute(state,replace=false){
   const hash=routeHash(state)
   const url=location.pathname+location.search+(hash?'#'+hash:'')
   if(location.hash.slice(1)===hash&&!replace)return
   history[replace?'replaceState':'pushState']({...state,orbit:true},'',url)
 }
 function close(){
   if(history.state?.orbit&&history.state?.page&&history.state?.parent){history.back();return}
   if(scene==='home'){
     // Close a detail panel back to the project page that opened it.
     const origin=document.referrer&&new URL(document.referrer)
     const item=(entry.page==='lab'?experiments:projects)[entry.initial]
     if(origin&&origin.origin===location.origin&&origin.pathname===location.pathname&&
       item&&origin.searchParams.get('work')===item.id&&history.length>1){
       history.back()
       return
     }
     const source={map:'work',about:'profile',contact:'write',lab:'work'}[page]
     location.replace(location.pathname+'#'+(source||'work'))
     return
   }
   setInitial(null);setPage(null);writeRoute({scene,id},true)
 }
 function onSelect(index){
   setInitial(index)
   writeRoute({scene,id,page,initial:index,parent:history.state?.parent},true)
 }
 function changeArt(b){save('art',b==='eclipse');save('backdrop',b);setView(b)}
 const art=view==='eclipse'
 const [audio,setAudio]=useState(()=>read('sound',true)!==false)
 const audible=scene!=='home'&&scene!=='classic'
 useEffect(()=>{
   if(!audible||!audio){toggle(false);return}
   return listenForSound()
 },[audio,audible])
 function soundtrack(on){
   save('sound',on)
   setAudio(on)
   toggle(on)
 }
 const [visited,setVisited]=useState(()=>{let ids=read('visited',[]);return Array.isArray(ids)?[...new Set(ids.filter(i=>Number.isInteger(i)&&worlds[i]))]:[]})
 const [last,setLast]=useState(selectWorld(read('last',2)).id)
 const clock=useRef([]),modal=useRef()
 const [trip,setTrip]=useState(()=>launching&&!matchMedia('(prefers-reduced-motion: reduce)').matches
   ?{kind:'launch',next:'fly',world:selectWorld(2),started:performance.now()}:null)
 useEffect(()=>{
   if(launching&&trip)clock.current.push(setTimeout(stop,durations.launch))
 },[])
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
   const next=kind==='land'?'land':kind==='approach'||kind==='impact'?'space':'fly'
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return go(next,destination)
   if(kind==='impact'){
     // Mount orbit right away under the last flight frame. A collision
     // already reached the planet, so don't replay the distant tap zoom.
     arrive(next,destination)
     setTrip({kind,next,world:selectWorld(destination),plate:target.plate})
     clock.current=[setTimeout(stop,durations.impact)]
     return
   }
   if(next==='fly'){
     import('./Explore').catch(()=>{})
     const atlas=new Image()
     atlas.src=atlasURL
   }
   else if(next==='land'){
     if(view!=='vista')import('./overlook.js').catch(()=>{})
     import('./Landing').catch(()=>{})
     const photo=new Image()
     photo.src=landingImage(selectWorld(destination),view)
   }
   if(kind==='warp')prepareLens()
   if(kind==='land')prepareClouds()
   setPage(null)
   setTrip({kind,next,target,world:selectWorld(destination),started:performance.now()})
   if(kind!=='approach')cue(kind==='land'?'entry':'jump')
   if(kind==='launch'){cue('step');arrive(next,destination)}
   const ms=durations[kind]
   clock.current=[
     setTimeout(()=>{if(kind==='warp')cue('portal')},410),
     ...(kind==='launch'?[]:[setTimeout(()=>arrive(next,destination),ms*(kind==='land'?.51:kind==='approach'?.61:.59))]),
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
     if(e.key==='Escape'&&!page&&!document.querySelector('dialog[open],.flight-options[aria-expanded=true],header [aria-expanded=true],.scenes [aria-expanded=true]')){
       if(trip)stop()
       else if(scene!=='home')go(scene==='fly'||scene==='rings'?'space':'home')
     }
     if(scene==='space'&&!page&&!trip&&!e.target.closest('header,.engine-panel')){
       if(e.key==='ArrowRight'||e.key==='ArrowLeft')go('space',(id+worlds.length+(e.key==='ArrowRight'?1:-1))%worlds.length)
     }
   }
   window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })

 return <div className={'shell '+(art?'illustrated':'real')+' '+scene+'-mode view-'+view+(trip?' enroute':'')+(visible?'':' no-traveller')}>
   {scene!=='home'&&<Header key={'nav/'+scene+'/'+id} busy={!!trip} go={go} open={open} view={view} changeArt={changeArt} scene={scene}
     visible={visible} last={visited.length&&last!==id?last:null} toggleMoth={()=>{save('traveller',!visible);setVisible(!visible)}}/>}
   {scene==='classic'&&<Classic open={open} explore={()=>travel('launch',2)}/>}
   <SceneBoundary key={scene+'/'+id} back={()=>go('classic',2)}>
   <Suspense fallback={trip?.kind==='launch'?<div className="launch-ridge"/>:<div className="loading">Loading orbit…</div>}>
    {(scene==='space'||scene==='fly'||scene==='rings')&&<Explorer rings={scene==='rings'} flying={scene==='fly'} jump={wormhole} busy={!!trip} key={world.id}
      launch={trip?.kind==='launch'?{started:trip.started,duration:durations.launch}:null}
      world={world} view={view} go={go} approach={(i,p)=>travel(p?.impact?'impact':'approach',i,p)} landing={trip?.kind==='land'} land={(destination=id)=>travel('land',destination)} showMap={()=>open('map')}/>}
   </Suspense>
   {scene==='land'&&<Suspense fallback={<div className="loading">Preparing the surface…</div>}><Surface key={world.id} view={view} busy={!!trip} world={world} art={art} go={go} visitCount={visited.length} open={open}/></Suspense>}
   </SceneBoundary>
   {trip&&<Journey skipRef={skip} trip={trip} skip={()=>go(trip.next,trip.world.id)}/>}
   {scene!=='home'&&scene!=='classic'&&<button inert={!!trip} aria-pressed={audio} aria-label={audio?'Sound on':'Sound off'} className={'sound '+(audio?'on':'')} onClick={()=>soundtrack(!audio)}>
     <span className="wave">{[7,13,21,11,16,7].map((x,i)=><i key={i} style={{height:x,animationDelay:(i*.17)+'s'}}/>)}</span><span>Sound {audio?'on':'off'}</span>
   </button>}
   <dialog className={page==='projects'||page==='lab'?'work-panel':''} ref={modal} aria-label={page==='map'?'Star map':sections[page]||'Portfolio'} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===modal.current)close()}}>
     {page==='map'?<SceneBoundary back={()=>go('classic',2)}><Suspense fallback={<p>Opening map…</p>}><Catalog jump={wormhole} close={close} world={world} visited={visited} select={i=>go('space',i)}/></Suspense></SceneBoundary>:page?<Panel key={page} onSelect={onSelect} initial={initial} page={page} open={open} close={close} go={go}/>:null}
   </dialog>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>)
