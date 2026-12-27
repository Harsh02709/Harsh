import {bindNovel,prologue} from './prologue.js'
import './piece.css'
import {works,workURL} from './collection.js'
import {screening} from './screening.js'

function logStudy(){
  return `<div class="log-study"><svg viewBox="0 0 540 320" aria-hidden="true" fill="none">
    <defs><linearGradient id="thread"><stop stop-color="#557b95"/><stop offset=".35" stop-color="#96d8ff"/><stop offset=".78" stop-color="#ffe0ae"/><stop offset="1" stop-color="#ff8e49"/></linearGradient></defs>
    ${Array.from({length:100},(_,i)=>{
      const y=28+i*2.66
      return `<path pathLength="1" d="M4 ${y}C200 ${y+Math.sin(i/16)*63} 241 ${152+168*Math.cos(i*.065)} 529 160"/>`
    }).join('')}
    <circle cx="529" cy="160" r="6" fill="#ffab63" />
  </svg><div><span>100 <small>identical requests</small></span><span>1 <small>row saved</small></span></div></div>`
}

function media(piece){
  if(piece.diagram)return logStudy()
  if(!piece.film)return `<img src="${piece.image||piece.cover}" alt="${piece.alt}">`
  return `<video muted loop playsinline preload="none" aria-label="${piece.alt}" poster="${piece.cover}" data-film="${piece.film}"></video>
    ${piece.interactive?`<canvas hidden tabindex="0" aria-label="Night Bloom. Left and right turn the flower. Up and down open and close it. Home resets the view."></canvas>
      <div hidden class="bloom-controls"><button aria-label="Turn left">‹</button><button aria-label="Close petals">−</button><button aria-label="Open petals">+</button><button aria-label="Turn right">›</button></div>`:''}
    <button class="motion" type="button" aria-label="Pause film"><span></span></button>`
}

export function displayPiece(root,piece){
  document.title=piece.title+' · Harsh Khatri'
  document.querySelector('meta[name="description"]')?.setAttribute('content',piece.text.join(' '))
  const i=works.indexOf(piece)
  function another(delta,label){
    const item=works[(i+delta+works.length)%works.length]
    return `<a href="${workURL(item.id)}"><small>${label}</small><span>${item.title}</span></a>`
  }
  root.className='piece'
  root.innerHTML=`
    <header><a class="signet" href="./#start" aria-label="Harsh Khatri home"><img src="./signet.svg" width="54" height="46" alt=""></a>
    <a class="all-work" href="./#work">All work</a></header>
    <main>
      <article>
        <div class="piece-heading"><small>${piece.medium}</small><h1>${piece.heading||piece.title}</h1></div>
        <div class="holder">
          <figure ${piece.interactive?'id="flower"':''} class="plate">${media(piece)}
            <button class="enlarge" aria-label="Expand artwork" aria-haspopup="dialog">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6"/></svg>
            </button>
          </figure>
        </div>
        <div class="notes">
          ${piece.text.map(p=>`<p>${p}</p>`).join('')}
          <div class="links">
            ${piece.interactive?'<button class="switch" aria-controls="flower" aria-pressed="false">Open sculpture</button>':''}
            ${(piece.links||[]).map(([label,url])=>`<a href="${url}"${url.startsWith('http')?' target="_blank" rel="noopener noreferrer"':''}>${label}</a>`).join('')}
          </div>
          <p class="feedback" role="status"></p>
          ${(piece.details||[]).map(([heading,copy])=>`<details><summary>${heading}</summary><p>${copy}</p></details>`).join('')}
        </div>
      </article>
      <nav class="browse" aria-label="Other work">${another(-1,'Previous')}${another(1,'Next')}</nav>
    </main>
    <dialog aria-label="${piece.title} artwork"><button class="dismiss">Close</button></dialog>`
  const get=s=>root.querySelector(s)
  const holder=get('.holder'),plate=get('.plate'),modal=get('dialog'),expand=get('.enlarge')
  if(piece.film)screening(root)
  bindNovel(root)
  if(piece.id==='book')prologue(root)
  expand.onclick=()=>{
    expand.hidden=true
    modal.prepend(plate)
    modal.showModal()
    document.documentElement.classList.add('viewing')
    get('.dismiss').focus()
  }
  get('.dismiss').onclick=()=>modal.close()
  modal.onclose=()=>{
    holder.append(plate)
    document.documentElement.classList.remove('viewing')
    expand.hidden=false
    expand.focus({preventScroll:true})
  }
}
