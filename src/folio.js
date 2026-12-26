import {person,projects} from './showcase.js'

const explore=()=>/^#(world|land|rings|fly|map|projects|lab|classic|about|contact)(\/|$)/.test(location.hash)
const root=document.getElementById('root')
if(explore()){
  import('./main.jsx')
  addEventListener('hashchange',()=>{if(!explore())location.reload()})
}else{
  import('./folio.css').then(render)
}

function render(){
  const [game,orbit,orvyn]=projects
  const arrow='<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 17 17 3M4 3h13v13"/></svg>'
  const outside=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ${arrow}</a>`
  const film=(name,label)=>`<video muted loop playsinline preload="none" aria-label="${label}" poster="./folio/${name}.webp" data-film="${name}"></video>`
  const toggle=`<button class="motion" type="button" aria-label="Pause films"><span></span></button>`
  root.innerHTML=`
    <a class="skip" href="#work">Skip to work</a>
    <header>
      <a href="#start" aria-label="Harsh Khatri home"><img width="56" height="48" alt="" src="./signet.svg"></a>
      <nav aria-label="Portfolio"><a href="#work">Work</a><a href="#profile">About</a><a href="#write">Contact</a>${outside(person.resume,'Résumé')}</nav>
    </header>
    <main>
      <section id="start">
        ${film('eclipse','A traveller watches birds cross a solar eclipse above a sea of clouds.')}
        <div class="title">
          <p class="roles">Game developer <b>✦</b> Artist <b>✦</b> Writer</p>
          <h1>Harsh Khatri</h1>
          <a class="down" href="#work">Selected work <span aria-hidden="true">↓</span></a>
        </div>
        <div class="footage">${toggle}<i>The Crossing</i><span class="meter"><span></span></span></div>
        <a class="launch" href="?play#fly/2"><svg aria-hidden="true" viewBox="0 0 42 32"><circle cx="21" cy="16" r="13"/><ellipse cx="21" cy="16" rx="21" ry="4" transform="rotate(-29 21 16)"/></svg>Play Orbit ${arrow}</a>
      </section>
      <nav aria-label="Selected work" id="work">
        <a href="#town">The Mystic Town</a><a href="#orbit">Orbit</a><a href="#orvyn">Orvyn</a><a href="#book">Empty Inside</a><a href="#bloom">Night Bloom</a>
      </nav>
      <article id="town">
        <small>01 &nbsp; / &nbsp; Solo release · Unreal Engine</small>
        <h2>ZERO <i>The Mystic Town</i></h2>
        <figure>${film('town','Gameplay from the Steam trailer, passing through a locked door and into the underground world.')}${toggle}</figure>
        <div class="caption">
          <p>How long would you spend looking for a key if you couldn’t see what was chasing you? I built the town, programmed the game and published it on Steam as Intergalacto-1 on 16 July 2024.</p>
          <div>${outside(game.link,'View on Steam')}<a href="?play#projects/game">Game design ${arrow}</a></div>
        </div>
      </article>
      <article id="orbit" class="split">
        <figure>${film('flight','Moth in flight over Earth beside an orbital station.')}${toggle}</figure>
        <div><small>02 &nbsp; / &nbsp; C++ · WebAssembly · Three.js</small>
          <h2>Orbit</h2>
          <p>Fly with Moth to 256 fictional worlds. I built a renderer that generates terrain from a seed and keeps only nearby worlds in detail. A Canvas version takes over when WebGL is unavailable.</p>
          <div class="links"><a href="?play#fly/2">Take flight ${arrow}</a><a href="?play#rings/5">Saturn’s rings ${arrow}</a><a href="?play#map">Star map ${arrow}</a>
          <a href="?play#projects/orbit">How it works ${arrow}</a>${outside(orbit.link,'Source')}</div>
        </div>
      </article>
      <article id="orvyn" class="split">
        <div><small>03 &nbsp; / &nbsp; Node.js · SQLite</small>
          <h2>Orvyn</h2>
          <p>If the server records a document open but the response gets lost, a retry could count it twice. I used a unique key per document, recipient copy and request to prevent duplicates.</p>
          <p>The React demo simulates events. The storage study runs locally.</p>
          <div class="links"><a href="?play#projects/orvyn">Case study ${arrow}</a>${outside(orvyn.evidence,'Storage code')}${outside(orbit.link.replace('/tree/','/blob/')+'/tests/journal.test.js','Tests')}</div>
        </div>
        <figure class="result"><strong>100 <i>→</i> 1</strong><figcaption>Sequential deliveries of the same event<br>One row in SQLite</figcaption></figure>
      </article>
      <article id="book">
        <img src="./folio/wanderer.webp" srcset="./folio/wanderer-small.webp 820w, ./folio/wanderer.webp 1672w" sizes="100vw" loading="lazy" alt="A lone traveller beneath a ringed moon.">
        <div><small>04 &nbsp; / &nbsp; Novel in progress</small><h2>Empty Inside</h2>
        <p>Every planet has one prodigy. On Earth, a boy is being helped toward that title by a guardian whose loyalty belongs to someone else.</p></div>
      </article>
      <article id="bloom" class="split">
        <figure><video muted playsinline loop preload="none" poster="./folio/bloom.webp" aria-label="A flower of light over dark water" data-film="bloom"></video>${toggle}</figure>
        <div><small>05 &nbsp; / &nbsp; Generative film · Python</small><h2>Night Bloom</h2>
        <p>I scattered 48,000 points over four layers of petals. As the flower opens, its reflection breaks into ripples.</p>
        <div class="links">${outside('./films/bloom.mp4','Full film')}${outside(orbit.link.replace('/tree/','/blob/')+'/art/bloom.py','Source')}</div></div>
      </article>
      <section id="profile">
        <small>About &nbsp; / &nbsp; ${person.location}</small>
        <p>I’m Harsh, a computer science student at Gyan Ganga Institute of Technology and Sciences. I’m graduating in 2028 and looking for software engineering internships.</p>
        <div class="links">${outside(person.resume,'Résumé')}<a href="?play#classic">Text portfolio ${arrow}</a><a href="?play#lab">Orbit studies ${arrow}</a></div>
      </section>
    </main>
    <footer id="write">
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
  const media=[...root.querySelectorAll('video')]
  const pref=matchMedia('(prefers-reduced-motion: reduce)')
  let paused=pref.matches||!!navigator.connection?.saveData
  const visible=new Set()
  function sync(){
    for(const b of root.querySelectorAll('.motion')){
      b.setAttribute('aria-label',paused?'Play films':'Pause films')
      b.classList.toggle('paused',paused)
    }
    for(const video of media){
      if(paused||!visible.has(video)||document.hidden){video.pause();continue}
      video.muted=true
      if(!video.hasAttribute('src'))video.src='./films/'+video.dataset.film+'.mp4'
      if(video.paused)video.play().catch(error=>{
        if(error.name==='NotAllowedError'&&!paused){paused=true;sync()}
      })
    }
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.isIntersecting?visible.add(entry.target):visible.delete(entry.target)
    sync()
  })
  media.forEach(v=>observer.observe(v))
  for(const b of root.querySelectorAll('.motion'))b.onclick=()=>{paused=!paused;sync()}
  media[0].ontimeupdate=()=>root.querySelector('.meter span').style.transform='scaleX('+(media[0].currentTime/media[0].duration||0)+')'
  pref.onchange=()=>{paused=pref.matches;sync()}
  document.addEventListener('visibilitychange',sync)
  sync()
  const header=root.querySelector('header')
  const shade=()=>header.classList.toggle('solid',scrollY>56)
  addEventListener('scroll',shade,{passive:true})
  document.getElementById(location.hash.slice(1))?.scrollIntoView()
  shade()
}
