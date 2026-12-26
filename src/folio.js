import {person} from './data.js'
const legacy=()=>/^#(world|land|rings|fly|map|projects|lab|classic|about|contact)(\/|$)/.test(location.hash)
if(legacy()){
 import('./main.jsx')
 addEventListener('hashchange',()=>{if(!legacy())location.reload()})
}else{
 import('./folio.css')
 const film=(name,label)=>`<video aria-label="${label}" muted loop playsinline preload="metadata" src="./films/${name}.mp4"></video>`
 document.querySelector('#root').innerHTML=`
 <header><a href="#start">H K ✦</a><nav><a href="#work">Work</a><a href="${person.resume}">Résumé ↗</a><a href="#write">Contact</a></nav></header>
 <main id="start">
 <section>${film('bloom','A luminous flower opening over dark water')}
 <div><small>Jabalpur, India</small><h1>Harsh<br><i>Khatri</i></h1>
 <p>Game developer, artist &amp; writer</p></div>
 <aside><a href="#work">Selected work ↓</a><button>Pause films</button></aside></section>
 <article id="work"><figure>${film('flight','An orbital flight over Earth')}</figure>
 <div><small>I　/　Interactive 3D</small><h2>Orbit</h2><p>I built a universe of 256 fictional worlds. Fly past a rotating station, cross the rings of Saturn or land and watch the sky.</p><a href="?play#fly/2">Take flight ↗</a>　<a href="?play#rings/5">Saturn ↗</a></div></article>
 <article><figure><img src="./covers/relay.webp" loading="lazy" alt="Power lines in the red light of a forest moon"></figure>
 <div><small>II　/　Unreal Engine</small><h2>Intergalacto-1</h2><p>In Mystic Town, an invisible ghost follows you. Every second spent searching for a key gives it time to catch up. I built and published the game independently in 2024.</p><a href="https://store.steampowered.com/app/2990800/">View on Steam ↗</a></div></article>
 <article><figure>${film('bloom','Procedural petals reflected in a lake')}</figure>
 <div><small>III　/　Generative film</small><h2>Night Bloom</h2><p>I scattered 48,000 points across four layers of petals. As the flower opens, its reflection breaks into ripples.</p><a href="./films/bloom.mp4">Watch the film ↗</a></div></article>
 <article><figure><img src="./folio/wanderer.webp" loading="lazy" alt="A traveller with a long orange scarf beneath a ringed moon"></figure>
 <div><small>IV　/　Novel in progress</small><h2>Empty Inside</h2><p>Every planet has one prodigy. On Earth, a boy is being helped toward that title by a guardian whose loyalty belongs to someone else.</p></div></article>
 <footer id="write"><small>Harsh Khatri　/　Jabalpur</small><h2><a href="mailto:${person.email}">${person.email} ↗</a></h2>
 <nav><a href="${person.github}">GitHub</a><a href="${person.linkedin}">LinkedIn</a><a href="?play#projects/orvyn">Backend studies</a><a href="#start">↑ Top</a></nav></footer></main>`
 const button=document.querySelector('button')
 const films=[...document.querySelectorAll('video')]
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 function sync(){
   button.textContent=paused?'Play films':'Pause films'
   for(const video of films){
     video.muted=true
     if(!paused&&video.visible&&!document.hidden)video.play().catch(e=>{if(e.name==='NotAllowedError'){paused=true;sync()}})
     else video.pause()
   }
 }
 const observer=new IntersectionObserver(entries=>{for(const e of entries)e.target.visible=e.isIntersecting;sync()})
 films.forEach(v=>{observer.observe(v);v.addEventListener('loadedmetadata',()=>{if(paused)v.currentTime=2})})
 button.onclick=()=>{paused=!paused;sync()}
 document.addEventListener('visibilitychange',sync)
 document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
