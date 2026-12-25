import {governor} from './quality.js'
import {cell,tileSize,atlasURL} from './atlas.js'
import {worlds,rng,engine,clamp,fiction,firstFiction} from './worlds.js'
import {flightAssets} from './flightAssets.js'
const tau=2*Math.PI
const sectorSize=680

// An initial conjunction gives the pilot an immediately recognisable landmark.
// Beyond it, jittered sectors are stable in all directions, including behind you.
export function neighbourhood(X,Y,Z,start,compact=false){
  const seed=worlds[start].seed
  const random=rng(seed^0xc32f)
  const show=[16,20,42,21,32,49,5,18].filter(id=>id!==start)
  const companion=start===2?16:show[Math.floor(random()*show.length)]
  const paired=['ringed','twins','polar'].includes(worlds[start].form)
  const cluster=[
    [compact?16:78,compact?84:41,408,paired?112:106,start],
    [compact?-307:-477,compact?-221:149,1020,compact?76:98,companion],
    [1097,-384,344,72,start===20?32:20],
    [-1130,742,392,63,start===5?42:5]
  ]
  for(let i=X-3;i<=X+3;i++)for(let j=Y-3;j<=Y+3;j++)for(let k=Z-3;k<=Z+3;k++){
    if(!i&&!j&&(k===0||k===1))continue
    const key=engine?.sector(i,j,k)??((i*73856093^j*19349663^k*83492791)>>>0)
    const r=rng(key)
    if(r()<.60)continue
    const id=firstFiction+((key>>>0)%fiction.length)
    if(id===start||id===companion)continue
    const axis=n=>(n+r()*.49-.245)*sectorSize
    const x=axis(i),y=axis(j),z=axis(k)
    // Protect the opening sightline, regardless of which sector the pilot returns from.
    if(z>0&&z<2360&&Math.abs(x)<z*1.04&&Math.abs(y)<z*1.32)continue
    const size=68+69*r()
    if(cluster.slice(0,4).some(([a,b,c,s])=>Math.hypot(x-a,y-b,z-c)<1.25*(s+size)))continue
    cluster.push([x,y,z,size,id])
  }
  return cluster
}

export function projectedRadius(radius,depth,focus){
  return focus*radius/Math.max(depth,radius*1.24)
}
// Screen-space reservations include the rings, atmosphere and the
// additional safety margin of nearby spheres. Use the same selection
// for rendering, picking, route selection and labels.
export function sightlines(input,focus){
  const visible=[]
  for(const p of input.sort((a,b)=>a.d-b.d||a.id-b.id)){
    const bound=p.r*(1.23+.26*Math.min(1,(p.r/focus)**2))
    let margin=Infinity
    for(const q of visible){
      if(q.id===p.id){margin=-1;break}
      margin=Math.min(margin,Math.hypot(q.x-p.x,q.y-p.y)-q.bound-bound-focus*.02)
    }
    if(margin<=0)continue
    const t=clamp(margin/(focus*.077),0,1)
    visible.push({...p,bound,fade:t*t*(3-2*t)})
  }
  return visible
}
function sunlight(){
  const sun=document.createElement('canvas')
  sun.width=sun.height=768
  const g=sun.getContext('2d')
  g.translate(384,384)
  function glow(height,stops){
    g.save();g.scale(1,height)
    const grad=g.createRadialGradient(0,0,0,0,0,384)
    for(const [offset,color] of stops)grad.addColorStop(offset,color)
    g.fillStyle=grad;g.fillRect(-384,-384,768,768);g.restore()
  }
  glow(1,[[0,'#fff'],[.027,'#fff9d9'],[.071,'#ffcf8de6'],[.18,'#ff974365'],[.57,'#ff6b2521'],[1,'#ff591100']])
  glow(.012,[[0,'#fff'],[.14,'#fff4dca1'],[1,'#ffaf4100']])
  return sun
}
export function flight(canvas,stick,navigate,flyHUD,start,art,layer,steering){
  const ctx=canvas.getContext('2d',{alpha:false}),keys=new Set()
  const rand=rng(worlds[start].seed),sun=sunlight()
  const dots=Array.from({length:368},()=>[rand()*900-450,rand()*900-450,rand()*900-450,rand()])
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const adapt=governor()
  let quality=1
  let w,h,pixel,focus,old=0,raf,yaw=0,pitch=0,forward=0,side=0,frame=0,time=0
  let drag,found=[],target=start,joystick=[0,0],ux=0,uy=0,uz=0,bank=0,turn=0,manual=false
  let lastSector='',cluster=[],ended=false,view,assets
  const sky=new Image(),atlas=new Image()
  sky.src='./cinema/cosmos.webp'
  atlas.src=atlasURL
  const ready=v=>{
    if(ended){v?.dispose();return}
    view=v;assets=flightAssets(art,view,w<700)
    resize();assets.load(start,focus*.38*pixel)
  }
  function resize(){
    const box=canvas.getBoundingClientRect()
    w=box.width;h=box.height;pixel=Math.min(devicePixelRatio,1.6,2080/Math.max(w,h))*quality
    if(!w||!h)return
    canvas.width=w*pixel;canvas.height=h*pixel;ctx.setTransform(pixel,0,0,pixel,0,0)
    focus=Math.min(w*1.08,h*.99)
    lastSector=''
    view?.resize(w,h,pixel,focus)
  }
  resize()
  if(layer.getContext('webgl2',{alpha:true,antialias:true})){
    import('./system.js').then(m=>{if(!ended)ready(m.flightView(layer,art))}).catch(()=>ready(null))
  }else ready(null)
  const offset=x=>((x+450)%900+900)%900-450
  const keydown=e=>{
    if(document.querySelector('dialog[open],.transit')||e.target.matches('input,textarea,select'))return
    if(!/^(Key[WASDC]|Arrow(Up|Right|Down|Left)|Space|Shift(Left|Right))$/.test(e.code))return
    if(e.code==='Space'&&e.target.closest('button,a'))return
    e.preventDefault()
    manual=true;keys.add(e.code)
  }
  const keyup=e=>keys.delete(e.code)
  const blur=()=>{
    steering.current.boost=false;keys.clear();joystick=[0,0];drag=null
    stick.firstChild.style.transform='none'
  }
  canvas.onpointerdown=e=>{
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    yaw-=dx*.004;pitch=clamp(pitch+dy*.004,-1.48,1.48)
    turn=clamp(turn-dx*.026,-1,1)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:drag.d+Math.hypot(dx,dy)}
  }
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    if(drag.d<8){
      const bounds=canvas.getBoundingClientRect()
      const hit=found.find(p=>p.fade>.1&&Math.hypot(p.x-e.clientX+bounds.left,p.y-e.clientY+bounds.top)<Math.max(23,p.r+6))
      if(hit)navigate(hit.id)
    }
    drag=null
  }
  canvas.onpointercancel=()=>{drag=null}
  function stickTo(e){
    const b=stick.getBoundingClientRect()
    const x=(e.clientX-b.left)/b.width*2-1,y=1-(e.clientY-b.top)/b.height*2
    const len=Math.max(1,Math.hypot(x,y))
    joystick=[x/len,y/len];manual=true
    stick.firstChild.style.transform='translate('+joystick[0]*b.width*.29+'px,'+-joystick[1]*b.width*.29+'px)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stickTo(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))stickTo(e)}
  stick.onlostpointercapture=()=>{joystick=[0,0];stick.firstChild.style.transform='none'}
  const input=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const approach=(v,input,dt)=>engine?.approach(v,input,dt)??(v+input*dt*9)/(1+dt*9)
  function draw(ms){
    raf=requestAnimationFrame(draw)
    if(ms-old<15)return
    const nextQuality=adapt(ms-old)
    if(quality!==nextQuality){quality=nextQuality;resize()}
    const dt=Math.min(.05,(ms-old)*.001);old=ms
    if(document.hidden||w<1||h<1||document.querySelector('dialog[open]')){blur();return}
    // Keep drawing under the fading wormhole. Resizing clears both canvases,
    // and the worker can return the first detailed body during that fade.
    const paused=!!document.querySelector('.transit')
    if(paused)blur()
    else time+=dt
    forward=approach(forward,clamp(input('KeyW','KeyS')+joystick[1]+Number(steering.current.boost),-1,1),dt)
    side=approach(side,clamp(input('KeyD','KeyA')+joystick[0],-1,1),dt)
    const rotate=input('ArrowRight','ArrowLeft')
    yaw+=dt*1.36*rotate
    pitch=clamp(pitch+dt*1.36*input('ArrowUp','ArrowDown'),-1.48,1.48)
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
    const boost=keys.has('ShiftLeft')||keys.has('ShiftRight')||steering.current.boost
    const speed=boost?460:132
    const drift=paused||manual||reduced.matches?0:50*Math.exp(-time*.92)
    const vz=forward*speed+drift,vx=side*speed,vy=input('Space','KeyC')*speed
    if(!paused){
      ux+=dt*(vz*sy*cp+vx*cy)
      uy+=dt*(vz*sp+vy)
      uz+=dt*(vz*cy*cp-vx*sy)
    }
    const velocity=Math.hypot(vz,vx,vy)
    turn*=Math.exp(-6*dt)
    bank=approach(bank,clamp(.72*side+.77*rotate+turn,-1,1),dt)
    const guide=steering.current
    guide.bank=bank;guide.pitch=pitch
    if(!reduced.matches){
      guide.pilot.style.setProperty('--bank',bank.toFixed(3))
      guide.pilot.style.setProperty('--thrust',Math.min(1,velocity/220).toFixed(3))
    }
    const project=(x,y,z)=>{
      const d=sy*x+cy*z,D=d*cp+y*sp
      if(D<1)return null
      return [w*.5+focus*(cy*x-sy*z)/D,h*.5-focus*(cp*y-sp*d)/D,D]
    }
    ctx.fillStyle=art?'#10071a':'#02040d';ctx.fillRect(0,0,w,h)
    if(sky.naturalWidth){
      const tile=Math.max(w*2.48,h*3.5)
      const bearing=start===2?0:(worlds[start].seed%37)/37
      const left=-(.5+((yaw/tau+bearing)%1+1)%1)*tile+w*.5
      const top=h*.5-tile*.25+pitch*tile*.068
      ctx.globalAlpha=art?.49:.69
      for(let j=0;j<=1;j++)ctx.drawImage(sky,left+j*tile,top,tile,tile*.5)
      ctx.globalAlpha=1
    }
    // A distant reference star follows the sky. The system key remains
    // outside the initial field of view, behind and to the left of the pilot.
    const light=project(-248,w<h?393:277,1000)
    if(light){
      const s=focus*.135
      ctx.globalCompositeOperation='screen';ctx.drawImage(sun,light[0]-s,light[1]-s,2*s,2*s);ctx.globalCompositeOperation='source-over'
    }
    const X=Math.round(ux/sectorSize),Y=Math.round(uy/sectorSize),Z=Math.round(uz/sectorSize)
    const key=[X,Y,Z].join()
    if(lastSector!==key){
      lastSector=key;cluster=neighbourhood(X,Y,Z,start,w<h)
    }
    found=[];let best=Infinity
    const bob=reduced.matches?0:Math.sin(time*.44)*1.6
    for(const [a,b,c,r,id] of cluster){
      const pt=project(a-ux,b-uy-bob,c-uz)
      if(!pt)continue
      const [x,y,d]=pt,R=projectedRadius(r,d,focus)
      if(x< -1.2*R||x>w+1.2*R||y< -1.2*R||y>h+1.2*R||d>1960||R<focus*.034)continue
      found.push({x,y,r:R,d,id,radius:r})
    }
    found=sightlines(found,focus)
    for(const {x,y,d,id,fade} of found){
      if(fade<.1)continue
      const rank=Math.hypot(x-w/2,y-h/2)/focus+.00036*d
      if(rank<best){best=rank;target=id}
    }
    let high=0
    for(const p of found){
      if(p.r*pixel<48||high>=4||p.d>1520||p.fade<.1)continue
      high++;assets?.load(p.id,p.r*pixel)
      p.gpu=view?.has(p.id)&&p.fade>.98
    }
    for(let j=found.length-1;j>=0;j--){
      const {x,y,r,d,id,gpu,fade}=found[j]
      const t=r*1.2
      ctx.globalAlpha=fade*clamp((1960-d)/440,0,1)
      if(r>45&&worlds[id].kind!=='lunar'){
        const glow=ctx.createRadialGradient(x,y,r*.986,x,y,r*1.11)
        glow.addColorStop(0,(id===2?'#469aff':worlds[id].sky)+'40')
        glow.addColorStop(1,'#060a1700')
        if(worlds[id].form==='sphere'){
          ctx.fillStyle=glow;ctx.fillRect(x-r*1.14,y-r*1.14,r*2.28,r*2.28)
        }
      }
      if(gpu)continue
      const tile=assets?.tile(id)
      if(tile)ctx.drawImage(tile,x-t,y-t,2*t,2*t)
      else if(atlas.naturalWidth){
        const [col,row]=cell(id)
        ctx.drawImage(atlas,col*tileSize,row*tileSize,tileSize,tileSize,x-t,y-t,2*t,2*t)
      }
    }
    ctx.globalAlpha=1
    // Rotate the world-space key into the camera frame once for all materials.
    const forwardSun=-.87*sy-.29*cy
    view?.draw(found,w,h,focus,reduced.matches?0:time,[-.87*cy+.29*sy,.47*cp-forwardSun*sp,-forwardSun*cp-.47*sp])
    // Foreground ice crystals have finite exposure. No rock sprites.
    if(!reduced.matches){
      const dx=vx*focus*.024,dy=vy*focus*.024
      ctx.lineWidth=1.05
      for(const [x,y,z,l] of dots){
        const p=project(offset(x-ux),offset(y-uy),offset(z-uz-time*2.8))
        if(!p||p[0]<0||p[0]>w||p[1]<0||p[1]>h||p[2]>400)continue
        const k=1/p[2]
        ctx.globalAlpha=clamp((400-p[2])*.00155*l,0,.48)
        ctx.strokeStyle=l>.56?'#ffe7ce':'#aad4ff'
        ctx.beginPath();ctx.moveTo(p[0],p[1])
        ctx.lineTo(p[0]+dx*k-(p[0]-w*.5)*(.7+.037*vz)*k,p[1]-dy*k-(p[1]-h*.5)*(.7+.037*vz)*k)
        ctx.stroke()
      }
    }
    ctx.globalAlpha=1
    const labels=flightLabels(found,target,w,h)
    ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=6;ctx.textAlign='center'
    for(const label of labels){
      ctx.fillStyle=label.id===target?'#fff':'#d1d9e5';ctx.globalAlpha=label.opacity
      ctx.font=(label.id===target?'650 15px':'500 14px')+' Manrope, sans-serif'
      ctx.fillText(worlds[label.id].name,label.x,label.y)
    }
    ctx.restore()
    if(!(frame++%5))flyHUD(target,Math.round(velocity))
    const close=found.find(p=>p.fade>.1&&p.d<p.radius*1.6&&Math.hypot(p.x-w/2,p.y-h/2)<focus*.54)
    if(close&&forward>.22&&!paused)navigate(close.id)
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas);raf=requestAnimationFrame(draw)
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur)
  return ()=>{ended=true;assets?.dispose();cancelAnimationFrame(raf);ro.disconnect();window.removeEventListener('keydown',keydown)
    window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)
    canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null
    stick.onpointerdown=stick.onpointermove=stick.onlostpointercapture=null
  }
}
// Draw the focus label first. Keep other names apart and out of the HUD.
export function flightLabels(nearFirst,target,width,height){
  const result=[]
  const max=width<550?2:width<920?3:5
  const featured=nearFirst.find(item=>item.id===target)
  const ordered=featured?[featured,...nearFirst]:nearFirst
  for(const p of ordered){
    if(result.length>=max)break
    if(p.fade<.1)continue
    const primary=p.id===target
    if(!primary&&(p.d>310||p.r<9))continue
    const x=p.x
    let y=p.y-p.r-12
    const half=worlds[p.id].name.length*4.8+12
    const overlaps=()=>nearFirst.some(q=>p!==q&&Math.hypot(Math.max(0,Math.abs(x-q.x)-half),Math.max(0,Math.abs(y-q.y-6)-9))<q.r+2)
    if(primary&&overlaps())y-=22
    if(x<half||x>width-half||y<height*.229||y>height*.72)continue
    if(!primary&&Math.abs(x-width/2)<half+52&&y>height*.42)continue
    if(result.some(q=>p.id===q.id||Math.abs(y-q.y)<35&&Math.abs(x-q.x)<q.half+half))continue
    if(overlaps())continue
    result.push({x,y,id:p.id,half,opacity:primary?1:clamp((310-p.d)/125,.04,.78)})
  }
  return result
}
