import {stamp} from './planet.js'
import {cell,tileSize,atlasURL} from './atlas.js'
import {worlds,rng,engine,clamp} from './worlds.js'
const tau=2*Math.PI
export function flight(canvas,stick,navigate,flyHUD,start,art){
  const ctx=canvas.getContext('2d',{alpha:false}),keys=new Set()
  const rand=rng(7209), dots=Array.from({length:1300},()=>[rand()*1200-600,rand()*1200-600,rand()*1200-600,rand()])
  let w,h,pixel,focus,old=0,raf,yaw=0,pitch=0,forward=0,side=0,frame=0
  let drag,found=[],target=start,joystick=[0,0],ux=0,uy=0,uz=0
  const sky=new Image()
  sky.src='./maps/milky-way.webp'
  const atlas=new Image()
  atlas.src=atlasURL
  const images=new Map(),loading=new Set()
  let ended=false
  // Limit work to the nearest new texture per frame, and bound the cache as
  // travellers cross sectors. Assets already in use become most recent.
  function load(id){
    if(images.has(id)||loading.has(id)||loading.size>=3)return
    loading.add(id)
    stamp(worlds[id],art).then(tile=>{
      if(ended)return
      if(images.size>=12)images.delete(images.keys().next().value)
      images.set(id,tile)
    }).finally(()=>loading.delete(id))
  }
  load(start)
  function resize(){
    const box=canvas.getBoundingClientRect()
    w=box.width;h=box.height;pixel=Math.min(devicePixelRatio,1.65)
    canvas.width=w*pixel;canvas.height=h*pixel;ctx.setTransform(pixel,0,0,pixel,0,0)
    focus=Math.min(w,h)*.87
  }
  const offset=(x,s)=>((x+s*.5)%s+s)%s-s*.5
  const save=(code,down)=>{if(down)keys.add(code);else keys.delete(code)}
  const keydown=e=>{if(!document.querySelector('dialog[open], .transit')&&!e.target.matches('input,textarea,select'))save(e.code,true)}
  const keyup=e=>save(e.code,false)
  const blur=()=>{keys.clear();joystick=[0,0];drag=null}
  canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,d:0};canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(!drag)return
    let dx=e.clientX-drag.x,dy=e.clientY-drag.y
    yaw-=dx*.005; pitch=clamp(pitch+dy*.005,-1.48,1.48)
    drag={x:e.clientX,y:e.clientY,d:drag.d+Math.hypot(dx,dy)}
  }
  canvas.onpointerup=e=>{
    if(drag&&drag.d<8){
      const bounds=canvas.getBoundingClientRect()
      const hit=found.find(p=>Math.hypot(p.x-e.clientX+bounds.left,p.y-e.clientY+bounds.top)<Math.max(23,p.r+6))
      if(hit)navigate(hit.id)
    }
    drag=null
  }
  canvas.onpointercancel=()=>{drag=null}
  function stickTo(e){
    const b=stick.getBoundingClientRect()
    const x=(e.clientX-b.left)/b.width*2-1,y=1-(e.clientY-b.top)/b.height*2
    const len=Math.max(1,Math.hypot(x,y))
    joystick=[x/len,y/len]
    stick.firstChild.style.transform='translate('+joystick[0]*32+'px,'+-joystick[1]*32+'px)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stickTo(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))stickTo(e)}
  stick.onlostpointercapture=()=>{joystick=[0,0];stick.firstChild.style.transform='none'}
  const input=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const approach=(v,input,dt)=>engine?.approach(v,input,dt)??(v+input*dt*9)/(1+dt*9)
  let lastSector='',cluster=[]
  function draw(ms){
    raf=requestAnimationFrame(draw)
    if(ms-old<22)return
    const dt=Math.min(.065,(ms-old)*.001);old=ms
    if(document.hidden||w<1||h<1||document.querySelector('dialog[open], .transit')){blur();return}
    forward=approach(forward,clamp(input('KeyW','KeyS')+joystick[1],-1,1),dt)
    side=approach(side,clamp(input('KeyD','KeyA')+joystick[0],-1,1),dt)
    yaw+=dt*1.5*input('ArrowRight','ArrowLeft')
    pitch=clamp(pitch+dt*1.5*input('ArrowUp','ArrowDown'),-1.48,1.48)
    let cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
    const speed=(keys.has('ShiftLeft')?275:88)*dt
    ux+=speed*(forward*sy*cp+side*cy)
    uy+=speed*(forward*sp+input('Space','KeyC'))
    uz+=speed*(forward*cy*cp-side*sy)
    const project=(x,y,z)=>{
      const d=sy*x+cy*z,D=d*cp+y*sp
      if(D<1)return null
      return [w*.5+focus*(cy*x-sy*z)/D,h*.5-focus*(cp*y-sp*d)/D,D]
    }
    ctx.fillStyle=art?'#0c0714':'#03060e';ctx.fillRect(0,0,w,h)
    if(sky.naturalWidth){
      const tile=Math.max(w*1.75,h*3)
      const left=-((.641+yaw/tau)%1+1)%1*tile+w*.5
      const top=h*.5-tile*.25+pitch*tile*.077
      ctx.globalAlpha=art?.56:.92
      for(let j=-1;j<=1;j++)ctx.drawImage(sky,left+j*tile,top,tile,tile*.5)
      ctx.globalAlpha=1
    }
    for(const [x,y,z,l] of dots){
      const p=project(offset(x-ux,1200),offset(y-uy,1200),offset(z-uz,1200))
      if(!p||p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue
      const r=clamp(focus/p[2]*l,.55,2.55)
      ctx.fillStyle=l>.65?'#fff3da':l>.34?'#aabbdd':'#7483a6'
      ctx.fillRect(p[0],p[1],r,r)
    }
    let X=Math.round(ux/155),Y=Math.round(uy/155),Z=Math.round(uz/155)
    if(lastSector!==[X,Y,Z].join()){
      lastSector=[X,Y,Z].join();cluster=[]
      for(let i=X-3;i<=X+3;i++)for(let j=Y-3;j<=Y+3;j++)for(let k=Z-3;k<=Z+3;k++){
        const key=engine?.sector(i,j,k)??((i*73856093^j*19349663^k*83492791)>>>0)
        const r=rng(key)
        if(i===0&&j===0&&k===1)cluster.push([0,3,123,16,start])
        else if(i||j||k)cluster.push([(i+r()*.72-.36)*155,(j+r()*.7-.35)*155,(k+r()*.68-.34)*155,6+r()*11,16+((key>>>0)%256)])
      }
    }
    found=[];let best=Infinity
    for(const [a,b,c,r,id] of cluster){
      let pt=project(a-ux,b-uy,c-uz)
      if(!pt)continue
      const [x,y,d]=pt,R=Math.min(focus*.48,r*focus/d)
      if(x< -R||x>w+R||y< -R||y>h+R||d>490)continue
      const rank=Math.hypot(x-w/2,y-h/2)/focus+.002*d
      if(rank<best){best=rank;target=id}
      found.push({x,y,r:R,d,id})
    }
    found.sort((a,b)=>b.d-a.d)
    for(let k=found.length-1;k>=0&&loading.size<3;k--){
      const p=found[k]
      // Distant worlds already have their exact, offline-rendered profiles.
      if((p.r*pixel>55||atlas.complete&&!atlas.naturalWidth)&&!images.has(p.id)&&!loading.has(p.id)){
        load(p.id);break
      }
    }
    for(const {x,y,r,d,id} of found){
      const t=r*1.2
      ctx.globalAlpha=clamp((490-d)/110,.04,1)
      const tile=images.get(id)
      if(tile){
        images.delete(id);images.set(id,tile)
        ctx.drawImage(tile,x-t,y-t,2*t,2*t)
      }else if(atlas.naturalWidth){
        const [col,row]=cell(id)
        ctx.drawImage(atlas,col*tileSize,row*tileSize,tileSize,tileSize,x-t,y-t,2*t,2*t)
      }else{
        ctx.fillStyle='#fbf4de';ctx.fillRect(x-1,y-1,2,2)
      }
    }
    ctx.globalAlpha=1;found.reverse()
    const labels=flightLabels(found,target,w,h)
    ctx.save()
    ctx.shadowColor='#000';ctx.shadowBlur=6;ctx.textAlign='center'
    for(const label of labels){
      ctx.fillStyle=label.id===target?'#fff':'#d1d9e5'
      ctx.globalAlpha=label.opacity
      ctx.font=(label.id===target?'650 15px':'500 14px')+' Manrope, sans-serif'
      ctx.fillText(worlds[label.id].name,label.x,label.y)
    }
    ctx.restore()
    if(!(frame++%5))flyHUD(target,Math.floor(Math.hypot(ux,uy,uz)))
    const close=found.find(p=>p.d<19&&Math.hypot(p.x-w/2,p.y-h/2)<focus*.37)
    if(close&&forward>.22)navigate(close.id)
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas);resize();raf=requestAnimationFrame(draw)
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur)
  return ()=>{ended=true;images.clear();cancelAnimationFrame(raf);ro.disconnect();window.removeEventListener('keydown',keydown)
    window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)}
}

// Draw the focus label first. Keep other names apart and out of the HUD.
export function flightLabels(nearFirst,target,width,height){
  const result=[]
  const max=width<550?2:width<920?3:5
  const featured=nearFirst.find(item=>item.id===target)
  const ordered=featured?[featured,...nearFirst]:nearFirst
  for(const p of ordered){
    if(result.length>=max)break
    const primary=p.id===target
    if(!primary&&(p.d>310||p.r<9))continue
    const x=p.x,y=p.y-p.r-12
    const half=worlds[p.id].name.length*4.8+12
    if(x<half||x>width-half||y<height*.229||y>height*.72)continue
    if(!primary&&Math.abs(x-width/2)<half+52&&y>height*.42)continue
    if(result.some(q=>p.id===q.id||Math.abs(y-q.y)<35&&Math.abs(x-q.x)<q.half+half))continue
    if(!primary&&nearFirst.some(q=>p!==q&&Math.abs(x-q.x)<q.r+half&&Math.abs(y-q.y-6)<q.r+14))continue
    result.push({x,y,id:p.id,half,opacity:primary?1:clamp((310-p.d)/125,.04,.78)})
  }
  return result
}
