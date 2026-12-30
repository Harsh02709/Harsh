import {inkFrame} from './iris.js'
import {quietScene,animateVisitor} from './visitor.js'
export {prepareVisitor} from './visitor.js'

// Milliseconds from the start of playback. Each phase has a single
// owner. The visitor cannot appear while the book or header is visible.
export const score={top:600,black:1780,book:1930,visitor:4930,restore:10270,done:10800}

// One gravity curve for controls, lettering and ice. A radial impulse first
// kicks a piece free. The surface then tips and accelerates out of view.
export function fallFrames(dx,dy,spin,lift=160,depth=0){
  return Array.from({length:15},(_,i)=>{
    const t=i/14,throwTime=t*(1-t)
    const x=dx*(t+.56*throwTime)
    const y=dy*t*t-lift*throwTime
    const angle=spin*(t*.6+t*t*.4)
    return {
      transform:`perspective(920px) translate3d(${x}px,${y}px,${depth*throwTime}px) rotateZ(${angle}deg) rotateX(${angle*.9}deg) rotateY(${-spin*throwTime}deg)`,
      opacity:t>.78?(1-t)/.22:1
    }
  })
}

// Each adjoining pair shares its cut points. The cracks meet at the lit
// edge of the planet in the wide and portrait compositions.
export function panes(w,h){
  const portrait=w/h<=1.2
  const cx=w*(portrait?.43:.68),cy=h*(portrait?.29:.42)
  const rim=[[0,0],[.24,0],[.61,0],[.81,0],[1,0],[1,.26],[1,.62],[1,1],
    [.77,1],[.35,1],[0,1],[0,.68],[0,.45],[0,.16]]
  const rays=rim.map(([u,v],i)=>{
    const x=u*w-cx,y=v*h-cy
    const at=t=>[cx+x*t,cy+y*t]
    return [at(.18+.10*Math.sin(3.7*i)),at(.55+.16*Math.cos(2.6*i)),[u*w,v*h]]
  })
  const cells=[]
  rays.forEach(([a,b,c],i)=>{
    const [d,e,f]=rays[(i+1)%rays.length]
    cells.push([[cx,cy],a,d])
    if(i%3===0)cells.push([a,b,c,f,e,d])
    else cells.push([a,b,e,d],[b,c,f,e])
  })
  return {cx,cy,cells}
}

// Crop one bounded sky capture into irregular pieces. The canvas textures
// are static. While falling the browser only composites transforms and alpha.
export function splitSky(surface,source,w,h,run){
  const {cx,cy,cells}=panes(w,h)
  const ratio=source.width/w
  const fragments=document.createDocumentFragment()
  for(const [i,points] of cells.entries()){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    const x=Math.min(...xs),y=Math.min(...ys)
    const width=Math.max(...xs)-x,height=Math.max(...ys)-y
    const u=x+width*.5-cx,v=y+height*.5-cy
    const tile=document.createElement('canvas')
    tile.width=Math.ceil(width*ratio)
    tile.height=Math.ceil(height*ratio)
    const ctx=tile.getContext('2d')
    if(!ctx)break
    ctx.setTransform(ratio,0,0,ratio,-x*ratio,-y*ratio)
    ctx.moveTo(...points[0])
    for(let j=1;j<points.length;j++)ctx.lineTo(...points[j])
    ctx.closePath()
    ctx.clip()
    ctx.drawImage(source,0,0,w,h)
    const line=ctx.createLinearGradient(x,y,x+width,y+height)
    line.addColorStop(0,'#d6f7ff90')
    line.addColorStop(.38,'#95cde63b')
    line.addColorStop(.63,i%3?'#e1f2ffa3':'#81b0ff47')
    line.addColorStop(1,'#67839919')
    ctx.strokeStyle=line
    ctx.lineWidth=2/ratio
    ctx.stroke()
    Object.assign(tile.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'})
    fragments.append(tile)
    const z=Math.sin(i*71+1),distance=Math.hypot(u/w,v/h)
    const impulse=u*.4+z*68
    const travel=h-y+Math.min(350,width*.68)+80
    const frames=fallFrames(impulse,travel,22*Math.cos(23*i)+70*z,190-v*.81,860*z)
    run(tile,frames,{duration:620+i%5*56,delay:36+distance*240+i%4*16,fill:'both'})
  }
  for(let j=0;j<18;j++){
    const chip=document.createElement('i')
    const dx=Math.sin(j*2.4),dy=Math.cos(j*2.4)
    chip.style.left=(cx+dx*w*.085)+'px'
    chip.style.top=(cy+dy*h*.062)+'px'
    fragments.append(chip)
    run(chip,fallFrames(dx*w*.54,h*1.3,240+dy*160,420-dy*h,590),{
      duration:530+(j%6)*71,delay:16+j%5*21,fill:'both'
    })
  }
  surface.append(fragments)
}

function dropType(root,h,run,undo){
  const rows=root.querySelectorAll('h1>span')
  rows.forEach((row,r)=>{
    const original=[...row.childNodes]
    const characters=Array.from(row.textContent+(r===rows.length-1?'.':''))
    const letters=characters.map((letter,i)=>{
      const glyph=document.createElement('i')
      glyph.textContent=letter
      const side=i-(characters.length-1)/2
      const frames=fallFrames(37*side+19*Math.cos(i*32),h*1.12,side*44+(r?21:-21),246+(i%3)*90,300*Math.sin(i*6.6))
      run(glyph,frames,{duration:635+i%3*46,delay:110+r*85+Math.abs(side)*42,fill:'both'})
      return glyph
    })
    undo.push(()=>row.replaceChildren(...original))
    row.replaceChildren(...letters)
  })
  // The two CTAs crack along different fault lines. Their original links
  // remain mounted for restoration, including focus and event listeners.
  for(const link of root.querySelectorAll('.actions a')){
    const launch=link.classList.contains('launch')
    const cuts=launch?[0,34,72,100]:[0,25,54,81,100]
    const pieces=[]
    for(let i=1;i<cuts.length;i++){
      const part=link.cloneNode(true)
      part.removeAttribute('href')
      part.setAttribute('aria-hidden','true')
      part.classList.add('piece-of-link')
      const coord=(j,k)=>cuts[j]+(j>0&&j<cuts.length-1?(j%2?1:-1)*k:0)+'%'
      part.style.clipPath=`polygon(${coord(i-1,6)} 0,${coord(i,6)} 0,${coord(i,-7)} 100%,${coord(i-1,-7)} 100%)`
      const side=i-cuts.length/2
      part.style.transformOrigin=(cuts[i]+cuts[i-1])/2+'% 50%'
      run(part,fallFrames(side*61+(launch?46:-46),h*.85+135,side*86,265+i%2*145,side*180),
        {duration:570+i*45,delay:185+i*34+(launch?54:0),fill:'both'})
      pieces.push(part)
    }
    const shell=document.createElement('div')
    shell.className='fractured-link'
    undo.push(()=>{if(shell.isConnected)shell.replaceWith(link)})
    link.replaceWith(shell)
    shell.append(link,...pieces)
  }
  root.querySelectorAll('header a,.roles,.descend,.blue-guide').forEach((node,i)=>{
    const dir=i%2?1:-1
    run(node,fallFrames(dir*(48+i*7),h*1.25+100,dir*(33+i*13),220+i*19,dir*300),
      {duration:725+i%3*61,delay:140+(i*53)%165,fill:'forwards',composite:'add'})
  })
}

function cut(root,run,quiet,undo){
  const sky=root.querySelector('.universe')
  const sheet=document.createElement('div')
  sheet.className='shards'
  sheet.setAttribute('aria-hidden','true')
  root.prepend(sheet)
  if(!quiet){
    const w=innerWidth,h=innerHeight
    const snapshot=document.createElement('canvas')
    const scale=Math.min(1,Math.sqrt(460000/(w*h)))
    snapshot.width=Math.ceil(w*scale)
    snapshot.height=Math.ceil(h*scale)
    const ctx=snapshot.getContext('2d')
    // The live frame must be read in the same task as its WebGL draw.
    // No preserveDrawingBuffer or continuous readback during normal use.
    sky.dispatchEvent(new CustomEvent('break-freeze',{detail:{snapshot}}))
    if(ctx&&!snapshot.dataset.painted){
      const img=sky.querySelector('img')
      if(img?.naturalWidth){
        const r=img.getBoundingClientRect()
        ctx.drawImage(img,r.left*scale,r.top*scale,r.width*scale,r.height*scale)
      }
    }
    if(ctx)splitSky(sheet,snapshot,w,h,run)
    dropType(root,h,run,undo)
    run(sheet,[{translate:'0 0'},{translate:'-4px 6px'},{translate:'3px -2px'},{translate:'-1px 1px'},{translate:'0 0'}],
      {duration:155})
  }else{
    sky.dispatchEvent(new CustomEvent('break-freeze'))
    run(root,[{opacity:1},{opacity:0}],{duration:460,fill:'forwards'})
  }
  document.documentElement.classList.add('breaking')
}

export function fracture(root,audio,finish){
  const quiet=quietScene()
  const stage=document.createElement('div')
  const html=document.documentElement
  const animations=[],undo=[]
  // Start decoding the artwork before the climb, including on a direct #write visit.
  const row=document.createElement('div')
  row.className='index'
  const book=root.querySelector('.work-link.novel').cloneNode(true)
  book.removeAttribute('href')
  book.removeAttribute('target')
  const cover=book.querySelector('img')
  cover.loading='eager'
  cover.decode?.().catch(()=>{})
  row.append(book)
  const life=new AbortController()
  const events={signal:life.signal}
  const clock=performance.now()
  const keyboard=root.querySelector('.break')?.matches(':focus-visible')
  let frame,alarm
  const run=(node,frames,timing)=>animations.push(node.animate(frames,timing))
  function restore(){
    html.classList.remove('breaking')
    root.querySelector('.shards')?.remove()
    for(const effect of animations)effect.cancel()
    animations.length=0
    for(const reset of undo)reset()
    undo.length=0
    root.querySelector('.universe').dispatchEvent(new Event('break-release'))
    root.style.visibility=''
  }
  function end(){
    if(life.signal.aborted)return
    life.abort()
    clearTimeout(alarm)
    cancelAnimationFrame(frame)
    audio?.pause()
    if(!restored)restore()
    stage.remove()
    root.inert=false
    if(keyboard)root.querySelector('.signet')?.focus({preventScroll:true})
    finish()
  }
  const start=scrollY
  let broken=false,black=false,revealed=false,arrived=false,restored=false
  function tick(now){
    const ms=Math.max(0,now-clock)
    if(ms>=score.done){end();return}
    if(!broken){
      const t=quiet?1:Math.min(1,ms/score.top)
      scrollTo({top:Math.round(start*(1-t)**3),behavior:'instant'})
      if(t===1&&ms>=score.top){
        broken=true
        cut(root,run,quiet,undo)
      }
    }
    if(!black&&ms>=score.black){
      black=true
      root.style.visibility='hidden'
      stage.style.backgroundColor='#000'
      root.querySelector('.shards')?.remove()
    }
    if(!revealed&&ms>=score.book){
      revealed=true
      stage.append(row)
      inkFrame(book,0,true)?.(1.6)
      run(row,[{opacity:0},{opacity:1,offset:.065},{opacity:1,offset:.72},{opacity:0}],
        {duration:score.visitor-score.book,fill:'forwards',delay:score.book-ms})
    }
    if(!arrived&&ms>=score.visitor){
      arrived=true
      animateVisitor(stage,quiet,life.signal,run,ms-score.visitor)
    }
    if(!restored&&ms>=score.restore){
      restore()
      restored=true
      stage.replaceChildren()
      run(stage,[{opacity:1},{opacity:0}],{duration:score.done-score.restore,fill:'forwards'})
    }
    frame=requestAnimationFrame(next)
  }
  function next(now){
    try{tick(now)}catch{end()}
  }
  try{
    alarm=setTimeout(end,score.done+1000)
    addEventListener('pagehide',end,events)
    addEventListener('hashchange',end,events)
    addEventListener('keydown',e=>{if(e.key==='Escape')end()},events)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)end()},events)
    dispatchEvent(new Event('hollow-break'))
    stage.className='fracture-screen'
    stage.setAttribute('aria-hidden','true')
    stage.addEventListener('wheel',e=>e.preventDefault(),{passive:false})
    document.body.append(stage)
    root.inert=true
    history.replaceState(history.state,'','#start')
    frame=requestAnimationFrame(next)
  }catch{end()}
}
