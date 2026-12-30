import './piece.css'
import {works,archive,workURL} from './collection.js'
import {screening} from './screening.js'

function media(piece){
  if(!piece.film)return `<img src="${piece.image||piece.cover}" alt="${piece.alt}">`
  return `<video muted loop playsinline preload="none" aria-label="${piece.alt}" poster="${piece.poster||piece.cover}" data-film="${piece.film}"></video>
    <button class="motion" type="button" aria-label="Pause film"><span></span></button>`
}

export function displayPiece(root,piece){
  document.title=piece.title+' · Harsh Khatri'
  document.querySelector('meta[name="description"]')?.setAttribute('content',piece.text.join(' '))
  const list=archive.includes(piece)?archive:works
  const i=list.indexOf(piece)
  function another(delta,label){
    const item=list[(i+delta+list.length)%list.length]
    return `<a href="${workURL(item.id)}"><small>${label}</small><span>${item.title}</span></a>`
  }
  root.className='piece'
  root.dataset.work=piece.id
  root.innerHTML=`
    <header><a class="signet" href="./#start" aria-label="Harsh Khatri home"><img src="./signet.svg" width="56" height="49" alt=""></a>
    <a class="all-work" href="${list===archive?'?play#lab':'./#work'}">${list===archive?'Project Archive':'Selected work'}</a></header>
    <main>
      <article>
        <div class="piece-heading"><small>${piece.medium}</small><h1>${piece.heading||piece.title}</h1></div>
        <div class="holder">
          <figure class="plate">${media(piece)}
            <button class="enlarge" aria-label="Expand artwork" aria-haspopup="dialog">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6"/></svg>
            </button>
          </figure>
        </div>
        <div class="notes">
          ${piece.text.map(p=>`<p>${p}</p>`).join('')}
          ${piece.tech.length&&piece.id!=='book'?`<p class="materials">${piece.tech.join(' · ')}</p>`:''}
          <div class="links">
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
