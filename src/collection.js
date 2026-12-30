import {projects,experiments} from './showcase.js'

function page(item){
  const links=[]
  if(item.art==='hollow')links.push(['Play Hollow','?play#launch/2'],['Star map','?play#map'])
  if(item.link)links.push([item.action,item.link])
  if(item.live)links.push([item.liveTitle||'Live demo',item.live])
  if(item.evidence)links.push([item.evidenceTitle,item.evidence])
  if(item.flow)links.push(['Explore project','?play#'+(projects.includes(item)?'projects':'lab')+'/'+item.art])
  const details=[
    [item.art==='game'?'Designing the chase':'How it works',item.flow&&item.detail],
    ['Design decisions',item.decision],
    [item.art==='game'?'Release history':'In practice',item.outcome]
  ].filter(([,copy])=>copy)
  return {...item,title:item.name,medium:item.role||item.category,
    text:[item.summary,!item.flow&&item.detail].filter(Boolean),details,links}
}
export const works=projects.map(page)
export const archive=experiments.map(page)
export const workURL=id=>'?work='+encodeURIComponent(id)
export const lookup=id=>[...works,...archive].find(item=>item.id===(id==='orbit'?'hollow':id))

export function workIndex(collection=works){
  const row=({id,title,kind,cover,url})=>{
    const novel=id==='book'
    const image=`<img width="100" height="64" src="${cover}" alt="" loading="lazy">`
    return `<a class="work-link${novel?' novel':''}" href="${url||workURL(id)}" target="_blank" rel="noopener">
      <div class="ink" aria-hidden="true">${image}</div><canvas aria-hidden="true"></canvas>
      <span>${title}</span><small>${kind}</small>
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 21 20 4M4 4h16v16"/></svg>
      <span class="sr">Opens in a new tab</span>
    </a>`
  }
  return collection.map(row).join('')+(collection===works?row({
    title:'Project Archive',kind:'Collection',cover:'./folio/ink-archive.webp',url:'?play#lab'
  }):'')
}
