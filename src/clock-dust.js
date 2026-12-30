import {nextSeed,paintGrains,sampleDial} from './watch-grains.js'

// Typeset the fragments once, then project them around the escapement.
// This canvas never receives input or samples a pixel of the homepage.
const tau=Math.PI*2
export function dust(loader,signal){
  const chain=loader.querySelector('.chain')
  for(let i=0;i<32;i++){
    const link=document.createElement('i')
    link.style.bottom='calc(var(--size)*'+(i*.033-.012)+')'
    chain.append(link)
  }
  const canvas=loader.querySelector('.cinders')
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const atlas=document.createElement('canvas')
  const glyphs='0:.+1*7:|✧'
  const palette=['#edf4ff','#a2bdce','#ecc78d','#080b10']
  atlas.width=20*glyphs.length
  atlas.height=20*palette.length
  const pen=atlas.getContext('2d')
  if(!pen)return
  pen.font='bold 17px monospace'
  pen.textAlign='center'
  palette.forEach((color,row)=>{
    pen.fillStyle=color
    for(let j=0;j<glyphs.length;j++)pen.fillText(glyphs[j],10+j*20,row*20+15)
  })
  let seed=2709
  const random=()=>((seed=nextSeed(seed))/4294967296)
  const pieces=Array.from({length:1720},(_,i)=>({
    a:random()*tau,r:random(),z:random(),size:random()**4,
    hue:i%7===1?2:i%3===0?3:i%2,glyph:i%glyphs.length
  }))
  let w,h,r,count,last=-100
  function resize(){
    w=loader.clientWidth;h=loader.clientHeight
    r=loader.querySelector('.timepiece').offsetWidth*.47
    if(!w||!h)return
    const ratio=Math.min(1.5,devicePixelRatio||1,Math.sqrt(680000/(w*h)))
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,canvas.width/2,canvas.height*.48)
    count=w<620?1050:pieces.length
  }
  resize()
  addEventListener('resize',resize,{signal})
  const face=assemble(loader,atlas,seed,signal)
  function draw(now,ms,release){
    if(ms-last<30||!r)return
    last=ms
    face?.draw(now)
    const t=ms*.001
    ctx.clearRect(-w*.5,-h*.49,w,h)
    for(let i=0;i<count;i++){
      const p=pieces[i]
      const drift=i%4===0
      const wind=Math.max(0,1-t/(.9+1.82*p.z))
      const a=p.a+t*(.15+p.r*.22)+wind*wind*3.7
      const radius=r*(1.025+.26*p.r*p.r+wind*(.47+p.r*1.65)+
        (drift?p.r*1.94:0)+release*release*(1.5+p.r))
      const depth=Math.sin(a)
      const x=radius*Math.cos(a)
      const y=radius*depth*(1-.72*wind)-x*wind*.51
      const s=(1.57+p.size*9.8)*(1+.5*wind)*(drift?1.24:1)
      if(Math.abs(x)>w*.5+s||Math.abs(y)>h*.55+s)continue
      ctx.globalAlpha=(.47+.33*p.z+.2*Math.sin(a*7+t*2))*(drift?.62:1)
      if(s<3){
        ctx.fillStyle=palette[p.hue]
        ctx.fillRect(x,y,1,1)
      }else ctx.drawImage(atlas,20*p.glyph,20*p.hue,20,20,x,y,s,s)
    }
  }
  return {draw,ready:face?.ready}
}

// The page owns the timeline and the final solid dial. The worker
// processes the engraving and draws thousands of grains without blocking the page.
function assemble(loader,atlas,seed,signal){
  const fob=loader.querySelector('.fob')
  let canvas=fob.querySelector('.watch-grains')
  const size=fob.clientWidth<400?540:760
  const image=new Image()
  image.src='./folio/escapement.webp'
  let worker,painter,timer,start,finish,decoded=false,transferred=false,busy=false,closed=false
  const ready=new Promise(resolve=>{finish=resolve})
  function stopWorker(){
    clearTimeout(timer)
    if(!worker)return
    worker.onmessage=worker.onerror=worker.onmessageerror=null
    worker.terminate()
    worker=null
  }
  function release(){
    if(closed)return
    closed=true
    stopWorker()
    painter=null
    canvas.remove()
    if(!transferred)canvas.width=canvas.height=0
    fob.classList.remove('pending')
    fob.classList.add('wound')
    finish()
  }
  function begin(){
    clearTimeout(timer)
    if(start!==undefined)return
    start=performance.now()
    fob.classList.replace('pending','forming')
  }
  function local(){
    stopWorker()
    if(closed||!decoded||painter)return
    // Once transferred, the original canvas cannot regain a 2D context.
    try{
      if(transferred){
        const fresh=canvas.cloneNode()
        canvas.replaceWith(fresh)
        canvas=fresh
        transferred=false
      }
      painter=paintGrains(canvas,atlas,image,size,seed,sampleDial(image,size))
      if(painter)begin()
      else release()
    }catch{release()}
  }
  fob.classList.add('pending')
  signal.addEventListener('abort',release,{once:true})
  // Fetch the worker alongside the image. Keep the original Canvas2D path
  // for unsupported browsers, blocked workers and stalled script requests.
  if(canvas.transferControlToOffscreen&&typeof createImageBitmap==='function'){
    try{
      worker=new Worker(new URL('./watch.worker.js',import.meta.url),{type:'module'})
      worker.onerror=worker.onmessageerror=local
      worker.onmessage=({data})=>{
        if(!worker)return
        // Receipt alone doesn't mean the renderer has a working context.
        if(data==='ready'&&start===undefined)begin()
        else if(data==='failed')local()
        else if(data==='drawn'&&busy){
          clearTimeout(timer)
          busy=false
        }
      }
    }catch{stopWorker()}
  }
  async function setup(){
    await image.decode()
    if(closed)return
    decoded=true
    if(!worker)return local()
    timer=setTimeout(local,800)
    try{
      const [dial,type]=await Promise.all([createImageBitmap(image),createImageBitmap(atlas)])
      if(!worker){dial.close();type.close();return}
      // Sample the original image before transfer. Bitmap downsampling can
      // change the engraved highlights and the resulting particle pattern.
      const sample=sampleDial(image,size)
      const surface=canvas.transferControlToOffscreen()
      transferred=true
      worker.postMessage({surface,dial,type,size,seed,sample},[surface,dial,type,sample.data.buffer])
    }catch{local()}
  }
  setup().catch(release)

  function draw(now){
    if(start===undefined||closed)return
    const t=Math.max(0,(now-start)/1000)
    if(t>=3.58)return release()
    if(painter){
      try{painter(t)}catch{release()}
      return
    }
    // Don't let slow devices queue frames and fall behind the CSS movement.
    if(!busy){
      busy=true
      // A silent worker can stall on any frame. Keep the original clock
      // when switching back so the particles stay aligned with the hands.
      timer=setTimeout(local,350)
      try{worker.postMessage(t)}catch{local()}
    }
  }
  return {draw,ready}
}
