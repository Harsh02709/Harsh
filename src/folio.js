import './press.js'
import {layout} from './letters.js'
import {journey} from './passage.js'
import {atlasURL} from './atlas.js'
import {person,projects} from './showcase.js'
import {screening} from './screening.js'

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
  addEventListener('hashchange',()=>{if(explore())location.reload()})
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
  const [game,orbit,orvyn]=projects
  const source=orbit.link.replace('/tree/','/blob/')
  const icon=d=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`
  const down=icon('M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5')
  const tiles=icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')
  const outside=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
  const film=(name,label)=>`<video muted loop playsinline preload="none" aria-label="${label}" poster="./folio/${name}.webp" data-film="${name}"></video>`
  const toggle='<button class="motion" type="button" aria-label="Pause films"><span></span></button>'
  const launch=`<a href="?play#launch/2" class="launch"><svg aria-hidden="true" viewBox="0 0 42 32"><circle cx="21" cy="16" r="12.8"/><ellipse cx="21" cy="16" rx="21" ry="4" transform="rotate(-29 21 16)"/></svg>Play Orbit</a>`
  const work=[
    ['town','The Mystic Town','Game','town'],
    ['orbit','Orbit','WebGL','eclipse'],
    ['orvyn','Orvyn','Backend',null],
    ['book','Empty Inside','Novel','wanderer-small'],
    ['bloom','Night Bloom','Sculpture','bloom']
  ]
  const stream=`<svg viewBox="0 0 540 320" aria-hidden="true" fill="none">
    <defs><linearGradient id="thread"><stop stop-color="#557b95"/><stop offset=".35" stop-color="#96d8ff"/><stop offset=".78" stop-color="#ffe0ae"/><stop offset="1" stop-color="#ff8e49"/></linearGradient></defs>
    ${Array.from({length:100},(_,i)=>{
      const y=28+i*2.66
      return `<path pathLength="1" d="M4 ${y}C200 ${y+Math.sin(i/16)*63} 241 ${152+168*Math.cos(i*.065)} 529 160"/>`
    }).join('')}
    <circle cx="529" cy="160" r="6" fill="#ffab63" />
  </svg>`
  root.innerHTML=`
    <a class="skip" href="#work">Skip to work</a>
    <div class="universe" aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 2/3)" srcset="./folio/rings-tall.webp">
        <source media="(max-aspect-ratio: 6/5)" srcset="./folio/rings-square.webp">
        <img fetchpriority="high" src="./folio/rings-wide.webp" alt="">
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
          ${work.map(([anchor,title,kind,photo])=>`<a href="#${anchor}">
            <span class="mini">${photo?`<img alt="" loading="lazy" src="./folio/${photo}.webp">`:'<span class="thread-mini"></span>'}</span>
            <span>${title}</span><small>${kind}</small></a>`).join('')}
        </div>
      </nav>
      <article id="town" class="screen">
        <figure>${film('town','A locked door and an underground passage from my Steam trailer.')}${toggle}</figure>
        <div class="essay">
          <small>Independent release / Unreal Engine</small>
          <h2>ZERO<span class="subtitle">The Mystic Town</span></h2>
          <p>How long would you spend looking for a key if you couldn’t see what was chasing you? I built the town, programmed the game and released it on Steam as Intergalacto-1 on 16 July 2024.</p>
          <div class="links">${outside(game.link,'View on Steam')}<a href="?play#projects/game">Game design</a></div>
        </div>
      </article>
      <article id="orbit" class="screen">
        <figure>${film('eclipse','A traveller watches a solar eclipse above a sea of clouds.')}${toggle}</figure>
        <div class="essay">
          <small>C++ / WebAssembly / Three.js</small>
          <h2>Orbit</h2>
          <p>Follow Moth from Earth to Saturn’s rings, or set out for one of 256 fictional worlds. My renderer grows each landscape from a seed and keeps only nearby worlds in detail.</p>
          <div class="links">${launch}<a href="?play#rings/5">Fly the rings</a><a href="?play#map">Star map</a>
          <a href="?play#projects/orbit">Inside the renderer</a>${outside(orbit.link,'Source')}</div>
        </div>
      </article>
      <article id="orvyn" class="spread">
        <div class="essay"><small>Backend study / Node.js / SQLite</small>
          <h2>Orvyn</h2>
          <p>A document opens. The server records the event, but the reply gets lost. Should a retry count as a second read?</p>
          <p>I keyed each event by document, recipient copy and request. The storage study runs locally. The separate React demo simulates events.</p>
          <div class="links"><a href="?play#projects/orvyn">Case study</a>${outside(orvyn.evidence,'Storage code')}${outside(source+'/tests/journal.test.js','Tests')}</div>
        </div>
        <figure class="result">${stream}
          <figcaption><span>100 <small>identical requests</small></span><span>1 <small>row saved</small></span></figcaption>
        </figure>
      </article>
      <article id="book" class="screen">
        <figure><img src="./folio/wanderer.webp" srcset="./folio/wanderer-small.webp 820w, ./folio/wanderer.webp 1672w" sizes="100vw" loading="lazy" alt="A lone traveller beneath a ringed moon."></figure>
        <div class="essay"><small>Novel in progress</small><h2>Empty Inside</h2>
          <p>Every planet has one prodigy. On Earth, a boy is being helped toward that title by a guardian whose loyalty belongs to someone else.</p>
        </div>
      </article>
      <article id="bloom" class="spread">
        <div class="essay"><small>Interactive sculpture / Short film</small><h2>Night Bloom</h2>
          <p>The first flower grew from 48,000 points in a Python script. In the live version, letters from its name curl into petals. Drag to turn it and change how far it opens.</p>
          <div class="links"><button class="switch" aria-controls="flower" aria-pressed="false">Open sculpture</button>${outside('./films/bloom.mp4','Full film')}${outside(source+'/src/bloom.js','Source')}</div>
          <p class="feedback" role="status"></p>
        </div>
        <figure id="flower">${film('bloom','A flower made of points of light opens over water.')}
          <canvas hidden tabindex="0" aria-label="Night Bloom. Left and right turn the flower. Up and down open and close it. Home resets the view."></canvas>
          <div hidden class="bloom-controls"><button aria-label="Turn left">${icon('M14 6l-6 6 6 6')}</button><button aria-label="Close petals">−</button><button aria-label="Open petals">+</button><button aria-label="Turn right">${icon('M10 6l6 6-6 6')}</button></div>
          ${toggle}
        </figure>
      </article>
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
  journey(root,screening(root))
  document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})
}
