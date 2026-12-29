import {visitor,animateVisitor} from './visitor.js'

// Milliseconds from the start of playback. Each phase has a single
// owner. The visitor cannot appear while the book or header is visible.
export const score={top:510,black:1780,book:1900,visitor:4900,restore:9940,done:10350}
export function fallFrames(dx,dy,spin){
  return Array.from({length:13},(_,i)=>{
    const t=i/12
    const y=dy*t*t-36*t*(1-t)
    return {
      transform:'perspective(850px) translate3d('+dx*t+'px,'+y+'px,0) rotate('+spin*t+'deg) rotateX('+spin*.63*t+'deg)',
      opacity:t>.82?(1-t)/.18:1
    }
  })
}

// Cut a single, bounded snapshot into separate tiles. Each tile allocates
// only its bounding rectangle. After this step the compositor moves them.
export function splitSky(surface,source,w,h,run){
  const ratio=Math.min(1,Math.sqrt(460000/(w*h)))
  const portrait=w<h
  const cx=w*(portrait?.51:.71),cy=h*(portrait?.3:.46)
  const rim=[[0,0],[w*.45,0],[w*.73,0],[w,0],[w,h*.43],[w,h*.68],[w,h],
    [w*.58,h],[w*.29,h],[0,h],[0,h*.45],[0,h*.15],[0,0]]
  for(let i=0;i<rim.length-1;i++){
    const [ax,ay]=rim[i],[bx,by]=rim[i+1]
    const x=Math.min(ax,bx,cx),y=Math.min(ay,by,cy)
    const width=Math.max(ax,bx,cx)-x,height=Math.max(ay,by,cy)-y
    const tile=document.createElement('canvas')
    tile.width=Math.ceil(width*ratio)
    tile.height=Math.ceil(height*ratio)
    const ctx=tile.getContext('2d')
    if(!ctx)break
    ctx.setTransform(ratio,0,0,ratio,-x*ratio,-y*ratio)
    ctx.moveTo(cx,cy)
    ctx.lineTo(ax,ay)
    ctx.lineTo(bx,by)
    ctx.closePath()
    ctx.clip()
    ctx.drawImage(source,0,0,w,h)
    ctx.strokeStyle=i%3?'#8dd9ff52':'#fcfbddaa'
    ctx.lineWidth=1.7
    ctx.stroke()
    Object.assign(tile.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'})
    surface.append(tile)
    run(tile,fallFrames((ax+bx-2*cx)*.19,h-y+width+170,Math.sin(i*19+2)*52),
      {duration:780+i%3*58,delay:i%4*49,fill:'both'})
  }
  for(let j=0;j<22;j++){
    const chip=document.createElement('i')
    chip.style.left=(cx+Math.sin(j*12)*w*.2)+'px'
    chip.style.top=(cy+Math.cos(j*14)*h*.2)+'px'
    surface.append(chip)
    run(chip,fallFrames(Math.sin(j*39)*w*.6,h*1.44,240+Math.cos(j*5)*250),{
      duration:540+(j%6)*74,delay:(j%5)*28,fill:'forwards'
    })
  }
}

function cut(root,run,quiet){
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
    const parts=root.querySelectorAll('header a,.roles,h1>span,.actions a,.descend,.blue-guide')
    parts.forEach((node,i)=>{
      const dir=i%2?1:-1
      const toss=fallFrames(dir*(18+i*5),h*1.38+160,dir*(17+i*3))
      run(node,toss,{duration:720+i%3*84,delay:(i*73)%264,fill:'forwards',composite:'add'})
    })
  }else{
    sky.dispatchEvent(new CustomEvent('break-freeze'))
    run(root,[{opacity:1},{opacity:0}],{duration:460,fill:'forwards'})
  }
  document.documentElement.classList.add('breaking')
}

export function fracture(root,audio,finish){
  const quiet=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches
  const stage=document.createElement('div')
  const html=document.documentElement
  const animations=[]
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
        cut(root,run,quiet)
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
      const row=document.createElement('div')
      row.className='index'
      const book=root.querySelector('.work-link.novel').cloneNode(true)
      book.removeAttribute('href')
      book.removeAttribute('target')
      book.querySelector('canvas')?.remove()
      book.querySelector('img').loading='eager'
      row.append(book)
      stage.append(row)
      run(row,[{opacity:0},{opacity:1,offset:.09},{opacity:1,offset:.68},{opacity:0}],
        {duration:score.visitor-score.book,fill:'forwards',delay:score.book-ms})
    }
    if(!arrived&&ms>=score.visitor){
      arrived=true
      stage.innerHTML=visitor()
      animateVisitor(stage,run,quiet)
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
    alarm=setTimeout(end,11500)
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
