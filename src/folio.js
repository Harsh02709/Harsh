import './press.js'
import {atlasURL} from './atlas.js'
import {person,projects} from './showcase.js'
import {screening} from './screening.js'

const explore=()=>/^#(world|land|rings|fly|launch|map|projects|lab|classic|about|contact)(\/|$)/.test(location.hash)
const root=document.getElementById('root')
const films=[
  ['moonrise','Moonrise','A small blue butterfly crosses the moon above a mountain lake.'],
  ['eclipse','The Crossing','A figure looks out over a sea of clouds under a solar eclipse.'],
  ['town','The Mystic Town','A locked door and an underground passage from my Steam trailer.'],
  ['bloom','Night Bloom','A flower made of points of light opens over water.']
]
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

function render(){
  const [game,orbit,orvyn]=projects
  const source=orbit.link.replace('/tree/','/blob/')
  const icon=d=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`
  const arrow=icon('M4 20 20 4M6 4h14v14')
  const next=icon('M2 12h20M14 4l8 8-8 8')
  const star='<svg aria-hidden="true" class="star" viewBox="0 0 36 48"><path fill="currentColor" stroke="none" d="M18 0C16 20 15 21 0 24Q16 25 18 48Q20 25 36 24C21 22 20 20 18 0Z"/></svg>'
  const outside=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ${arrow}</a>`
  if(matchMedia('(max-width: 760px) and (orientation: portrait), (max-aspect-ratio: 4/5) and (max-width: 960px)').matches)films[0][0]='lake'
  const film=i=>`<video muted loop playsinline preload="none" aria-label="${films[i][2]}" poster="./folio/${films[i][0]}.webp" data-film="${films[i][0]}"></video>`
  const toggle='<button class="motion" type="button" aria-label="Pause films"><span></span></button>'
  const chapter=(n,label)=>`<div class="chapter"><small>0${n}</small>${star}<small>${label}</small></div>`
  const launch=`<a href="?play#launch/2" class="launch"><svg aria-hidden="true" viewBox="0 0 42 32"><circle cx="21" cy="16" r="13"/><ellipse cx="21" cy="16" rx="21" ry="4" transform="rotate(-29 21 16)"/></svg>Play Orbit</a>`
  root.innerHTML=`
    <a class="skip" href="#work">Skip to work</a>
    <header>
      <a href="#start" aria-label="Harsh Khatri home"><img width="56" height="48" alt="" src="./signet.svg"></a>
      <nav aria-label="Portfolio"><a href="#work">Work</a><a href="#profile">About</a><a href="#write">Contact</a><a class="cv" href="${person.resume}" download>Résumé ${icon('M12 2v14m-6-6 6 6 6-6M3 16v5h18v-5')}</a></nav>
    </header>
    <main>
      <section id="start">
        ${film(0)}
        <div class="title">
          <p class="roles">Game developer ${star} Artist ${star} Writer</p>
          <h1>Harsh <i>Khatri</i></h1>
          <div class="actions"><a class="key" href="?play#projects">View projects ${next}</a>${launch}</div>
        </div>
        <div class="deck">
          <div class="cut">${toggle}<div aria-live="polite"><small>Film 01 / 04</small><span>Moonrise</span></div></div>
          <div class="track"><span></span></div>
          <div class="advance"><button aria-label="Previous film">${next}</button><button aria-label="Next film">${next}</button></div>
        </div>
      </section>
      <nav aria-label="Selected work" id="work">
        <small>Selected work</small>
        ${['The Mystic Town','Orbit','Orvyn','Empty Inside','Night Bloom'].map((title,i)=>`<a href="#${['town','orbit','orvyn','book','bloom'][i]}"><small>0${i+1}</small>${title}</a>`).join('')}
      </nav>
      <article id="town" class="spread">
        ${chapter(1,'Independent release · Unreal Engine')}
        <h2>ZERO <i>The Mystic Town</i></h2>
        <figure>${film(2)}${toggle}</figure>
        <div class="caption">
          <p>How long would you spend looking for a key if you couldn’t see what was chasing you? I built the town, programmed the game and released it on Steam as Intergalacto-1 on 16 July 2024.</p>
          <div class="links">${outside(game.link,'View on Steam')}<a href="?play#projects/game">Game design ${arrow}</a></div>
        </div>
      </article>
      <article id="orbit" class="scene">
        <figure>${film(1)}${toggle}</figure>
        <div class="copyblock">${chapter(2,'C++ · WebAssembly · Three.js')}
          <h2>Orbit</h2>
          <p>Follow Moth from Earth to Saturn’s rings, or set out for one of 256 fictional worlds. My renderer grows each landscape from a seed and keeps only nearby worlds in detail.</p>
          <div class="links">${launch}<a href="?play#rings/5">Fly the rings ${arrow}</a><a href="?play#map">Star map ${arrow}</a>
          <a href="?play#projects/orbit">Inside the renderer ${arrow}</a>${outside(orbit.link,'Source')}</div>
        </div>
      </article>
      <article id="orvyn" class="spread">
        <div class="copyblock">${chapter(3,'Backend study · Node.js · SQLite')}
          <h2>Orvyn</h2>
          <p>A document opens. The server records the event, but the reply gets lost. Should a retry count as a second read?</p>
          <p>I keyed each event by document, recipient copy and request. The storage study runs locally. The separate React demo simulates events.</p>
          <div class="links"><a href="?play#projects/orvyn">Case study ${arrow}</a>${outside(orvyn.evidence,'Storage code')}${outside(source+'/tests/journal.test.js','Tests')}</div>
        </div>
        <figure class="result">
          <svg aria-hidden="true" viewBox="0 0 420 220">
           <defs><linearGradient id="thread"><stop stop-color="#60869c"/><stop offset=".7" stop-color="#b89165"/><stop offset="1" stop-color="#ffbd73"/></linearGradient></defs>
           ${Array.from({length:100},(_,i)=>{
             const y=11+i*2
             return `<path d="M10 ${y}C205 ${y+Math.sin(i/16)*46} 174 ${110+90*Math.cos(i*.065)} 406 110" stroke="url(#thread)" stroke-width=".68" fill="none" opacity=".67"/>`
           }).join('')}
           <circle cx="406" cy="110" r="6" fill="#ffbd73"/>
          </svg>
          <figcaption><span>100 <small>identical requests</small></span><span>1 <small>row saved</small></span></figcaption>
        </figure>
      </article>
      <article id="book" class="scene">
        <img src="./folio/wanderer.webp" srcset="./folio/wanderer-small.webp 820w, ./folio/wanderer.webp 1672w" sizes="100vw" loading="lazy" alt="A lone traveller beneath a ringed moon.">
        <div class="copyblock">${chapter(4,'Novel in progress')}<h2>Empty <i>Inside</i></h2>
          <p>Every planet has one prodigy. On Earth, a boy is being helped toward that title by a guardian whose loyalty belongs to someone else.</p>
        </div>
      </article>
      <article id="bloom" class="spread">
        <div class="copyblock">${chapter(5,'Interactive sculpture · Short film')}<h2>Night <i>Bloom</i></h2>
          <p>The first flower grew from 48,000 points in a Python script. In the live version, letters from its name curl into petals. Drag to turn it and change how far it opens.</p>
          <div class="links"><button class="switch" aria-controls="flower" aria-pressed="false">Open sculpture</button>${outside('./films/bloom.mp4','Full film')}${outside(source+'/src/bloom.js','Source')}</div>
          <p class="feedback" role="status"></p>
        </div>
        <figure id="flower">${film(3)}
          <canvas hidden tabindex="0" aria-label="Night Bloom. Left and right turn the flower. Up and down open and close it. Home resets the view."></canvas>
          <div hidden class="bloom-controls"><button aria-label="Turn left">${next}</button><button aria-label="Close petals">−</button><button aria-label="Open petals">+</button><button aria-label="Turn right">${next}</button></div>
          ${toggle}
        </figure>
      </article>
      <section id="profile" class="spread">
        <div><small>About the artist</small><h2>Harsh <i>Khatri</i></h2><small>${person.location}</small></div>
        <div><p>I make games, write fiction and build software. I’m drawn to the details that make a place believable, from a locked door in a horror game to the way a cloud crosses a moon.</p>
        <p>I study computer science at Gyan Ganga Institute of Technology and Sciences. I graduate in 2028 and I’m looking for software engineering internships.</p>
        <div class="links">${outside(person.resume,'Résumé')}<a href="?play#classic">Text portfolio ${arrow}</a><a href="?play#lab">Orbit studies ${arrow}</a></div></div>
      </section>
    </main>
    <footer id="write" class="spread">
      <small>Contact</small>
      <h2><a href="mailto:${person.email}">${person.email} ${arrow}</a></h2>
      <div class="links"><button class="copy">Copy email</button><span role="status"></span>${outside(person.github,'GitHub')}${outside(person.linkedin,'LinkedIn')}<a href="./NOTICE.txt">Credits</a><a href="#start">Top ↑</a></div>
    </footer>`
  const copy=root.querySelector('.copy')
  copy.onclick=async()=>{
    const status=copy.nextElementSibling
    try{await navigator.clipboard.writeText(person.email);status.textContent='Copied'}
    catch{status.textContent='Select the address to copy it'}
    setTimeout(()=>status.textContent='',3000)
  }
  screening(root,films)
  const header=root.querySelector('header')
  const shade=()=>header.classList.toggle('solid',scrollY>56)
  addEventListener('scroll',shade,{passive:true})
  document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})
  shade()
}
