// All coordinates are fractions of the engraved face width. The winding loop
// extends 30% above the square. Keep the grains in that same moving 3D plane.
const tau=Math.PI*2
const clamp=v=>Math.min(1,Math.max(0,v))
const sweep=t=>t*t*(3-2*t)

export function engraving(pixels,width,random){
  const grains=[]
  for(let i=0;i<pixels.length;i+=4){
    const alpha=pixels[i+3]
    if(alpha<110)continue
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
    const light=(r+2*g+b)/1020
    // Blue-black enamel stays sparse. Closely sample the teeth, lettering,
    // glints, and champagne highlights so they read before any solid metal.
    if(random()>.016+.72*light**1.65)continue
    const x=(i/4%width+.5)/width-.5
    const y=(Math.floor(i/4/width)+.5)/width-.8
    const radius=Math.hypot(x,y),angle=Math.atan2(y,x)
    const band=clamp((.49-radius)*2.3)
    const jitter=random(),turn=random()
    grains.push({
      x,y,angle,radius,light,
      hue:r>b+12?2:light>.68?0:1,
      glyph:Math.floor(random()*10),
      size:(1.35+1.95*light)*(1+.62*turn),
      arrival:.69+1.26*band+.27*(1+Math.sin(2*angle+3*band))+.31*jitter,
      spin:(1.6+turn*2.8)*(y<-.48?-1:1),
      spread:.18+.64*jitter
    })
  }
  return grains
}

export function wind(grain,seconds){
  const remaining=clamp((grain.arrival-seconds)/1.27)
  return remaining*remaining*(2-remaining)
}

// Sample just the original dial, once. No page capture, second texture or
// extra animation loop. On failure the regular watch can still wind up.
export function assemble(loader,atlas,random,signal){
  const fob=loader.querySelector('.fob')
  const canvas=fob.querySelector('.watch-grains')
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const size=fob.clientWidth<400?540:760
  const width=size===540?240:300
  const image=new Image()
  image.src='./folio/escapement.webp'
  let grains,start,finish
  const ready=new Promise(resolve=>{finish=resolve})
  function release(){
    if(!canvas.parentNode)return
    grains=null
    canvas.remove()
    canvas.width=canvas.height=0
    fob.classList.remove('pending')
    fob.classList.add('wound')
    finish()
  }
  fob.classList.add('pending')
  signal.addEventListener('abort',release,{once:true})
  image.decode().then(()=>{
    if(signal.aborted)return
    const sampler=document.createElement('canvas')
    sampler.width=width
    sampler.height=width*1.3
    const pen=sampler.getContext('2d')
    pen.drawImage(image,0,0,width,sampler.height)
    grains=engraving(pen.getImageData(0,0,width,sampler.height).data,width,random)
    if(!grains.length)return release()
    canvas.width=size*1.8
    canvas.height=size*2
    ctx.translate(size*.9,size*1.15)
    start=performance.now()
    fob.classList.replace('pending','forming')
  }).catch(release)

  function draw(now){
    if(!grains)return
    const t=Math.max(0,(now-start)/1000)
    if(t>=3.58)return release()
    ctx.clearRect(-size*.9,-size*1.15,canvas.width,canvas.height)
    // A circular front welds each band to the original artwork, from the
    // crown through the Roman chapter ring and finally the centre pin.
    const radius=.81*(1-sweep(clamp((t-2.37)/1.18)))
    if(t>2.37){
      ctx.save()
      ctx.beginPath()
      ctx.rect(-size*.5,-size*.8,size,size*1.3)
      ctx.moveTo(radius*size,0)
      ctx.arc(0,0,radius*size,0,tau)
      ctx.clip('evenodd')
      ctx.drawImage(image,-size*.5,-size*.8,size,size*1.3)
      ctx.restore()
    }
    let color=-1
    for(const p of grains){
      if(p.radius>radius+.035)continue
      const drift=wind(p,t)
      let x=p.x,y=p.y
      if(drift){
        const a=p.angle+p.spin*drift
        const r=p.radius+p.spread*drift
        x=r*Math.cos(a)
        y=r*Math.sin(a)*(1-.64*drift)-x*.31*drift
      }
      const spark=clamp(1-Math.abs(radius-p.radius)*27)
      const s=p.size*(1+drift+spark*.85)
      ctx.globalAlpha=(.16+.84*p.light)*(1-.86*drift)
      if(p.glyph<2||drift>.15&&p.glyph<5){
        const d=s*2.7
        ctx.drawImage(atlas,p.glyph*20,p.hue*20,20,20,x*size-d/2,y*size-d/2,d,d)
      }else{
        if(color!==p.hue){
          color=p.hue
          ctx.fillStyle=color===2?'#ffd391':color===1?'#a9d7ff':'#fffaf2'
        }
        ctx.fillRect(x*size-s/2,y*size-s/2,s,s)
      }
    }
    ctx.globalAlpha=1
  }
  return {draw,ready}
}
