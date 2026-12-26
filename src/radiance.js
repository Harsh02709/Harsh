import {rng,worlds,clamp} from './worlds.js'

const tau=2*Math.PI
const gold='#ffc294',white='#fff9dc',blue='#9ce6ff'
const seed=0x41535452

// A Fibonacci sphere gives every destination the same share of sky.
// The alternate target has three trailing arms and a diffuse stellar core.
export function catalogue(count){
  const r=rng(seed)
  return Array.from({length:count},(_,i)=>{
    // Decimating the golden angle by eleven puts the labelled subset
    // into narrow arcs. Give it its own equal-area longitude sequence.
    const y=(i+.5)/count*2-1,a=2.39996323*(i%11?i:i/11)
    const circle=Math.sqrt(1-y*y)
    const radius=Math.sqrt(r())*1.29,phase=i%3*tau/3+radius*3.52+r()*.41
    return {x:Math.cos(a)*circle,y,z:Math.sin(a)*circle,weight:r(),phase:r()*tau,
      u:Math.cos(phase)*radius,v:(r()-.5)*.14,w:Math.sin(phase)*radius}
  })
}
export function projectSky(p,spin,tilt,blend){
  const x=p.x+(p.u-p.x)*blend,z=p.z+(p.w-p.z)*blend
  const y=p.y+(p.v-p.y)*blend
  const u=x*Math.cos(spin)-z*Math.sin(spin),d=z*Math.cos(spin)+x*Math.sin(spin)
  const v=y*Math.cos(tilt)-d*Math.sin(tilt)
  const depth=d*Math.cos(tilt)+y*Math.sin(tilt)
  const f=3.6/(3.6-depth)
  return [u*f,v*f,depth]
}

function flare(ctx,x,y,size,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,size)
  g.addColorStop(0,color+'e0');g.addColorStop(.11,color+'55')
  g.addColorStop(.38,color+'12');g.addColorStop(1,color+'00')
  ctx.fillStyle=g;ctx.fillRect(x-size,y-size,2*size,2*size)
}
function atlas(ctx,R,time,spin,tilt,mix,points,compact,halfWidth,device){
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=.28
  flare(ctx,0,0,1.6*R,blue)
  if(mix>.01){
    ctx.globalAlpha=mix*.78
    flare(ctx,0,0,R*.88,gold)
    flare(ctx,0,0,R*.24,white)
  }
  const paths=[new Path2D(),new Path2D(),new Path2D(),new Path2D()]
  ctx.rotate(-.19)
  const labels=[]
  for(let i=0;i<points.length;i+=device?11:1){
    const p=points[i]
    const [a,b,z]=projectSky(p,spin,tilt,mix)
    const px=a*R,py=b*R
    const idx=z<-.06?0:p.weight<.67?1:p.weight<.91?2:3
    const d=(compact?.64:.84)+p.weight**4*1.06
    if(!device)paths[idx].rect(px,py,d,d)
    if(i%11===0)labels.push({i:i/11,x:px,y:py,z})
  }
  for(let i=0;i<paths.length;i++){
    ctx.fillStyle=['#539ad1',blue,'#e3faff',gold][i]
    ctx.globalAlpha=[.38,.73,.97,1][i];ctx.fill(paths[i])
  }
  // Visible nearest-neighbour links, with no all-pairs search per frame.
  const bins=new Map(),links=new Path2D()
  for(const p of labels){
    if(p.z<0)continue
    const bin=Math.floor(p.x/R*3)+','+Math.floor(p.y/R*3)
    const last=bins.get(bin)
    if(last){links.moveTo(p.x,p.y);links.lineTo(last.x,last.y)}
    bins.set(bin,p)
  }
  ctx.lineWidth=.6;ctx.strokeStyle=blue;ctx.globalAlpha=.4;ctx.stroke(links)
  ctx.rotate(.19)
  // Keep names clear of adjacent labels and the cropped edge of the sky.
  // Monospace makes a single measurement sufficient for all names in a frame.
  const avoid=[]
  ctx.textAlign='center'
  ctx.font='500 '+(compact?9:11)+'px monospace'
  const unit=ctx.measureText('M').width
  for(const p of labels.sort((a,b)=>b.z-a.z)){
    if(p.z<(device?.26-.31*mix:-.1)||p.i>=worlds.length)continue
    const X=p.x*.982+p.y*.189,Y=p.y*.982-p.x*.189
    const name=worlds[p.i].name,half=name.length*unit/2+5
    if(Math.abs(X)+half>halfWidth)continue
    if(device&&avoid.length>=(compact?10:21))break
    if(device&&X>.26*R&&Y>.56*R)continue
    if(avoid.some(([u,v,w])=>Math.abs(u-X)<w+half&&Math.abs(v-Y)<(compact?14:17)))continue
    avoid.push([X,Y,half])
    ctx.globalAlpha=clamp(.32+.66*p.z,.18,1)
    if(device){ctx.globalCompositeOperation='source-over';ctx.shadowColor='#000';ctx.shadowBlur=3}
    ctx.fillStyle=p.i%5===0?gold:white
    ctx.fillText(name,X,Y-3)
    if(p.i%6===0)flare(ctx,X,Y,8+10*p.z,p.i%4?blue:gold)
  }
  if(device)return
  ctx.globalAlpha=.42
  ctx.strokeStyle='#9cd9ff'
  ctx.lineWidth=.55
  for(let i=0;i<3;i++){
    ctx.beginPath();ctx.ellipse(0,0,R*(1.4+i*.061),R*(.29+i*.024),-.38+.047*Math.sin(time*.43+i),0,tau);ctx.stroke()
  }
}

function debris(count){
  const r=rng(seed+9)
  return Array.from({length:count},()=>({
    a:tau*r(),r:1.02+2.28*r()**2,l:(r()-.5)*.27,s:r()**4,k:r()
  }))
}
// Foreground grains accelerate towards periapsis. The shadow occludes the
// far half of each orbit. An impulse sends a wave along the accretion disc.
function stream(ctx,R,time,pulse,points){
  ctx.rotate(-.285)
  ctx.globalCompositeOperation='lighter'
  const paths=[new Path2D(),new Path2D(),new Path2D()]
  const center=pulse*3.85
  // Faint caustics advance at different orbital rates. The secondary
  // image below the shadow is compressed and more strongly redshifted.
  for(let i=0;i<38;i++){
    const q=(i+.5)/38,r=1.02+.67*q*q
    const a=time*.155/Math.pow(r,1.5)+i*2.39996
    const side=Math.sin(a)<0?1:.74
    const speedUp=.78-.32*Math.cos(a)
    ctx.globalAlpha=(.018+.068*(1-q))*speedUp*side
    ctx.strokeStyle=i%3?'#ffb079':'#ffdfb6'
    ctx.lineWidth=R*(.002+.004*q)
    ctx.beginPath()
    ctx.ellipse(0,0,r*R,r*R*side,0,a,a+.17+.29*q)
    ctx.stroke()
  }
  for(const p of points){
    const a=p.a+time*.32/(p.r**1.5),s=Math.sin(a),c=Math.cos(a)
    const wave=pulse<1?Math.exp(-(((p.r-center)/.32)**2)):0
    const x=p.r*c,y=.14+p.r*(s*(.132+.22*p.l)+p.l*.75)+wave*p.l*.95
    if(s<0&&x*x+y*y<1)continue
    const u=R*x,v=R*y
    const overshoot=1+wave*8
    const len=(.66+5*p.s)*overshoot
    const path=paths[p.k>.92?2:p.k>.6?1:0]
    path.moveTo(u,v);path.lineTo(u+s*len,v-c*len*.15)
    if(p.s>.988&&p.k>.42){
      ctx.globalAlpha=.54+.31*Math.sin(a*9)
      flare(ctx,u,v,3+6*overshoot,p.k>.81?blue:gold)
    }
  }
  for(let i=0;i<3;i++){
    ctx.globalAlpha=.26+.14*i;ctx.strokeStyle=[gold,white,blue][i]
    ctx.lineWidth=[.71,1.09,.93][i];ctx.stroke(paths[i])
  }
  const a=time*.18
  ctx.globalAlpha=.42+.24*Math.cos(2*a)
  flare(ctx,-.89*R,.14*R,R*.54,'#ff8857')
  ctx.globalAlpha=.66
  flare(ctx,Math.cos(a)*R,Math.sin(a)*R,.12*R,white)
}
export function skyMotion(canvas,mode,control,depth){
  const ctx=canvas.getContext('2d'),parent=canvas.parentElement
  let compact=innerWidth<760
  const dots=mode==='atlas'?catalogue(worlds.length*11):debris(compact?650:1180)
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  let t=0,x=0,y=0,last=0,blend=0,pulse=1,frame,visible=true,width,height
  let gpu,ended=false
  const render=now=>{
    if(!visible||document.hidden)return
    if(!still.matches)frame=requestAnimationFrame(render)
    if(now-last<30&&!still.matches)return
    const dt=clamp((now-last)/1000,0,.055)
    last=now
    if(document.querySelector('dialog[open]')&&!still.matches)return
    const state=control.current
    if(state.fire){
      pulse=still.matches?(pulse===1?.5:1):0
      state.fire=false
    }
    if(!still.matches)pulse=Math.min(1,pulse+dt*.73)
    t+=still.matches?0:dt
    x+=(state.x-x)*.095;y+=(state.y-y)*.095
    blend+=(Number(state.spiral)-blend)*(still.matches?1:.087)
    const X=still.matches?0:x,Y=still.matches?0:y
    ctx.clearRect(0,0,width,height)
    ctx.save();ctx.translate(width*.5,height*.5)
    if(mode==='atlas'){
      const r=Math.min(width,height)*.323
      const spin=t*.089+X*.86+state.yaw,tilt=-.23+.35*Y+state.tilt-.31*blend
      gpu?.paint(width,height,r,t,spin,tilt,blend)
      atlas(ctx,r,t,spin,tilt,blend,dots,compact,Math.min(width*.48,innerWidth*(compact?.44:.27)),gpu)
    }
    else{
      parent.style.setProperty('--drift-x',X*10+'px')
      parent.style.setProperty('--drift-y',Y*8+'px')
      stream(ctx,height*305/1600,t,pulse,dots)
    }
    ctx.restore()
  }
  function start(){
    cancelAnimationFrame(frame)
    compact=innerWidth<760
    width=canvas.clientWidth;height=canvas.clientHeight
    if(!width||!height)return
    const d=Math.min(devicePixelRatio,1.6,2140/width)
    canvas.width=width*d;canvas.height=height*d;ctx.setTransform(d,0,0,d,0,0)
    last=-100;render(performance.now())
  }
  function fallback(){
    if(ended)return
    gpu?.dispose();gpu=null
    depth.hidden=true
    start()
  }
  if(depth&&!navigator.connection?.saveData&&depth.getContext('webgl2',{alpha:true,antialias:false})){
    depth.addEventListener('webglcontextlost',fallback)
    import('./constellations.js').then(({planetarium})=>{
      if(ended||depth.hidden)return
      gpu=planetarium(depth,dots);start()
    }).catch(fallback)
  }
  control.current.refresh=()=>{if(still.matches)start()}
  const resize=new ResizeObserver(start)
  const watch=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;start()})
  resize.observe(canvas);watch.observe(canvas)
  still.addEventListener('change',start)
  document.addEventListener('visibilitychange',start)
  return ()=>{
    cancelAnimationFrame(frame);resize.disconnect();watch.disconnect()
    still.removeEventListener('change',start);document.removeEventListener('visibilitychange',start)
    ended=true;depth?.removeEventListener('webglcontextlost',fallback);gpu?.dispose()
    control.current.refresh=null
  }
}
