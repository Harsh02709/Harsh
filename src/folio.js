import './press.js'
import {layout} from './letters.js'
import {journey} from './passage.js'
import {atlasURL} from './atlas.js'
import {person} from './showcase.js'
import {workIndex,workURL,lookup} from './collection.js'

const explore=()=>/^#(world|land|rings|fly|launch|map|projects|lab|classic|about|contact)(\/|$)/.test(location.hash)
const root=document.getElementById('root')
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
  import('./folio.css').then(render)
  addEventListener('hashchange',()=>{
    const old=lookup(location.hash.slice(1))
    if(old)location.replace(workURL(old.id))
    else if(explore())location.reload()
  })
}

// Use the two lines of Harsh's original outline drawing as an accessible
// logotype. Each row has its own depth as it clears the camera.
function signature(){
  const {items,width,height}=layout(false)
  const rows=[0,1].map(line=>{
    const ink=items.filter(g=>Number(g.y>100)===line).map(g=>
      `<path transform="translate(${g.x} ${g.y})" d="${g.path} ${g.hole||''}" fill-rule="evenodd"${g.accent?' fill="#ffa46d"':''}/>`
    ).join('')
    return `<g class="line${line}">${ink}</g>`
  })
  return `<svg aria-hidden="true" viewBox="-2 -4 ${width+5} ${height+8}" fill="currentColor">${rows.join('')}</svg>`
}

function render(){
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
  const launch=`<a href="?play#launch/2" class="launch"><svg aria-hidden="true" viewBox="0 0 42 32"><circle cx="21" cy="16" r="12.8"/><ellipse cx="21" cy="16" rx="21" ry="4" transform="rotate(-29 21 16)"/></svg>Play Orbit</a>`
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
      <a class="signet" href="#start" aria-label="Harsh Khatri home"><img width="56" height="48" alt="" src="./signet.svg"></a>
      <nav aria-label="Portfolio">
        <a href="#work">Work</a><a href="#profile">About</a><a href="#write">Contact</a>
        <a class="cv" href="${person.resume}" download>Résumé ${down}</a>
      </nav>
    </header>
    <main>
      <section id="start">
        <div class="opening">
          <div class="title">
            <p class="roles">Game developer <span>/</span> Artist <span>/</span> Writer</p>
            <h1><span class="sr">Harsh Khatri</span>${signature()}</h1>
            <div class="actions"><a class="key" href="?play#projects">${tiles} View projects</a>${launch}</div>
          </div>
          <div class="rail">
            <a href="#work" class="descend"><i></i>Scroll to explore</a>
            <button class="pace" aria-label="Pause motion"><svg aria-hidden="true" viewBox="0 0 32 32"><path d="M2 17Q13 2 25 11M4 22Q16 6 30 16M10 24Q20 15 29 21"/></svg><span>Motion on</span></button>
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
        <div class="essay"><p>I make games, write fiction and build software. I’m drawn to the details that make a place believable, from a locked door in a horror game to the way a cloud crosses a moon.</p>
        <p>I study computer science at Gyan Ganga Institute of Technology and Sciences. I graduate in 2028 and I’m looking for software engineering internships.</p>
        <div class="links">${outside(person.resume,'Résumé')}<a href="?play#classic">Text portfolio</a><a href="?play#lab">Orbit studies</a></div></div>
      </section>
    </main>
    <footer id="write">
      <small>Contact</small>
      <h2><a href="mailto:${person.email}">${person.email}</a></h2>
      <div class="links"><button class="copy">Copy email</button><span role="status"></span>${outside(person.github,'GitHub')}${outside(person.linkedin,'LinkedIn')}<a href="./NOTICE.txt">Credits</a><a href="#start">Back to top</a></div>
    </footer>`
  const copy=root.querySelector('.copy')
  copy.onclick=async()=>{
    const status=copy.nextElementSibling
    try{await navigator.clipboard.writeText(person.email);status.textContent='Copied'}
    catch{status.textContent='Select the address to copy it'}
    setTimeout(()=>status.textContent='',3000)
  }
  journey(root)
  document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})
}
