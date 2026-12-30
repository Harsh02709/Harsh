import {installWordWave} from './word-wave.js'
import './touch-light.css'
import {installTouch} from './touch-light.js'
import './press.js'
import './type.css'
import {firstLight} from './first-light.js'
import {journey} from './passage.js'
import {atlasURL} from './atlas.js'
import {person} from './showcase.js'
import {workIndex,workURL,lookup} from './collection.js'

const explore=()=>/^#(world|land|rings|fly|launch|map|projects|lab|classic|about|contact)(\/|$)/.test(location.hash)
const root=document.getElementById('root')
const swiping=installTouch()
installWordWave()
if(explore()){
  // Get the cover and the low-cost planet fallback moving while React loads.
  if(/^#(fly|launch)\//.test(location.hash)){
    if(location.hash==='#launch/2'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const cover=document.createElement('div')
      cover.style.cssText='min-height:100svh;background:#050b13 url(./field/dawn.webp) 67% 50% / cover'
      root.append(cover)
    }
    for(const src of [atlasURL,'./cinema/cosmos.webp'])new Image().src=src
  }
  import('./main.jsx')
  addEventListener('hashchange',()=>{if(!explore())location.reload()})
}else{
  // Start winding as the gallery stylesheet loads. The reveal still waits
  // for the complete page, including its first rendered sky.
  const styles=import('./folio.css')
  const loader=document.getElementById('first-light')
  const prepare=loader&&firstLight(loader,root)
  styles.then(()=>render(prepare))
  addEventListener('hashchange',()=>{
    const old=lookup(location.hash.slice(1))
    if(old)location.replace(workURL(old.id))
    else if(explore())location.reload()
  })
}

function render(prepare){
  const key=new URLSearchParams(location.search).get('work')
  const piece=lookup(key||location.hash.slice(1))
  if(piece){
    if(!key)history.replaceState(null,'',workURL(piece.id))
    return import('./piece.js').then(({displayPiece})=>displayPiece(root,piece))
  }
  const icon=d=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`
  const down=icon('M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5')
  const tiles=icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')
  const outside=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
  const launch=`<a href="?play#launch/2" class="launch"><svg aria-hidden="true" viewBox="0 0 42 32"><circle cx="21" cy="16" r="12.8"/><ellipse cx="21" cy="16" rx="21" ry="4" transform="rotate(-29 21 16)"/></svg>Play Hollow</a>`
  root.innerHTML=`
    <a class="skip" href="#work">Skip to work</a>
    <div class="universe" aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 2/3)" srcset="./folio/thread-tall.webp">
        <source media="(max-aspect-ratio: 6/5)" srcset="./folio/thread-square.webp">
        <img fetchpriority="high" src="./folio/thread-wide.webp" alt="">
      </picture>
      <canvas></canvas>
    </div>
    <div class="blue-guide" aria-hidden="true"><canvas></canvas></div>
    <header>
      <a class="signet" href="#start" aria-label="Harsh Khatri home"><img width="56" height="49" alt="" src="./signet.svg"></a>
      <nav aria-label="Portfolio">
        <a href="#work">Work</a><a href="#profile">About</a><a href="#write">Contact</a>
        <a class="cv" href="${person.resume}" download>${person.resumeLabel} ${down}</a>
      </nav>
    </header>
    <main>
      <section id="start">
        <div class="opening">
          <div class="title">
            <p class="roles">Developer <span>/</span> Artist <span>/</span> Writer</p>
            <h1><span>Harsh</span> <span>Khatri</span></h1>
            <div class="actions"><a class="key" href="?play#projects">${tiles} View projects</a>${launch}</div>
          </div>
          <div class="rail">
            <a href="#work" class="descend"><i></i>Scroll to explore</a>
          </div>
        </div>
      </section>
      <nav aria-label="Selected work" id="work">
        <div class="index">
          <h2>Selected work</h2>
          ${workIndex()}
        </div>
      </nav>
      <div class="flythrough" aria-hidden="true"></div>
      <section id="profile" class="spread">
        <div><small>About me</small><h2>Harsh Khatri</h2><small>${person.location}</small></div>
        <div class="essay"><p>${person.intro}</p>
        <p>${person.education}</p>
        <div class="links">${outside(person.resume,person.resumeLabel)}<a href="?play#classic">Text portfolio</a>${outside(person.repositories,'All projects on GitHub')}</div></div>
      </section>
    </main>
    <footer id="write">
      <div class="contact">
        <small>Contact</small>
        <p class="enquiries">${person.contact}</p>
        <h2><a class="address" href="mailto:${person.email}">${person.email}</a></h2>
        <div class="links">
          <button class="copy">Copy email</button><span role="status"></span>
          ${outside(person.github,'GitHub')}${outside(person.linkedin,'LinkedIn')}
          <a href="#start">Back to top</a>
        </div>
        <a class="copyright" href="./NOTICE.txt" aria-label="Copyright and licences">© ${new Date().getFullYear()} Harsh Khatri. All rights reserved.</a>
        <button type="button" class="break" title="Play the horror scene" aria-label="Break the page · 11-second horror scene">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M18 2 4 10v15l8 4 5-11-6-3 7-13ZM22 4l6 4v14l-13 8 7-14-6-3 6-9Z"/>
          </svg>Break
        </button>
      </div>
    </footer>`
  const copy=root.querySelector('.copy')
  let clearStatus
  copy.onclick=async()=>{
    const status=copy.nextElementSibling
    try{await navigator.clipboard.writeText(person.email);status.textContent='Copied'}
    catch{status.textContent='Select the address to copy it'}
    clearTimeout(clearStatus)
    clearStatus=setTimeout(()=>status.textContent='',3000)
  }
  armBreak(root)
  const ready=journey(root,swiping)
  if(prepare)prepare(ready)
  document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})
}

// Warm the optional scene near the footer. On a cold click, wait for its
// visual assets before the first sound. Playback can also run silently.
function armBreak(root){
  const trigger=root.querySelector('.break')
  let chunk,audio,playing=false
  const warm=()=>chunk??=Promise.all([import('./fracture.js'),import('./fracture.css')])
    .then(([scene])=>{
      scene.prepareVisitor()
      root.querySelector('.work-link.novel img').loading='eager'
      return scene
    })
    .catch(()=>{chunk=null;return null})
  const muted=()=>{
    try{return localStorage.getItem('orbit:sound')==='false'}catch{return false}
  }
  if(window.IntersectionObserver&&!navigator.connection?.saveData){
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      observer.disconnect()
      warm()
      if(!muted()&&!playing)audio??=new Audio('./fracture.mp3')
    },{rootMargin:'350px'})
    observer.observe(trigger)
  }
  trigger.addEventListener('pointerdown',warm,{passive:true})
  trigger.addEventListener('focus',warm)
  trigger.onclick=async()=>{
    if(playing)return
    playing=true
    trigger.setAttribute('aria-busy','true')
    const reset=()=>{playing=false;trigger.removeAttribute('aria-busy')}
    let timer
    const url=location.href
    try{
      const timeout=new Promise(resolve=>{timer=setTimeout(resolve,3500)})
      const scene=await Promise.race([warm(),timeout])
      if(document.hidden||location.href!==url||!root.contains(trigger))return reset()
      if(scene){
        scene.prepareVisitor()
        if(!muted()){
          try{
            audio??=new Audio('./fracture.mp3')
            audio.currentTime=0
            audio.play()?.catch(()=>{})
          }catch{/* Sound is optional. */}
        }
        scene.fracture(root,audio,reset)
        return
      }
    }catch{/* Navigation and the regular Back to top link remain usable. */}
    finally{clearTimeout(timer)}
    audio?.pause()
    reset()
    const status=root.querySelector('.contact [role=status]')
    status.textContent='Scene unavailable. Try again.'
    setTimeout(()=>{if(status.textContent.startsWith('Scene'))status.textContent=''},3000)
  }
}
