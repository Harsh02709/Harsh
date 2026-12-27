import {contactTime,impactPath,impactFlash} from './observation.js'
import {rng} from './worlds.js'
import {framing} from './horizon.js'

// Lightweight optical view for a lost context, data saving or the first GPU frame.
const textures=new Map()
export const postersReady=new EventTarget()
function asset(src){
  if(!textures.has(src)){
    const img=new Image()
    img.onload=()=>postersReady.dispatchEvent(new Event('load'))
    img.src=src
    textures.set(src,img)
    if(textures.size>10)textures.delete(textures.keys().next().value)
  }
  return textures.get(src)
}
const buffer=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
// Software ray/sphere intersection. Cache the equirectangular lookup until
// the sub-observer longitude has changed by a visible amount.
const phases=new Map()
function disc(c,x,y,r,name,t){
  const img=asset('./maps/'+name+'.webp')
  if(!img.naturalWidth)return
  const w=1024,h=512,N=320,frame=Math.floor(t*3)
  let globe=phases.get(name)
  if(!globe){
    const tex=buffer(w,h).getContext('2d')
    tex.drawImage(img,0,0,w,h)
    globe={src:tex.getImageData(0,0,w,h).data,map:buffer(N,N)}
    phases.set(name,globe)
  }
  if(globe.frame!==frame){
    const gc=globe.map.getContext('2d'),pixels=gc.createImageData(N,N)
    for(let i=0;i<N*N;i++){
      const u=((i%N)+.5)*2/N-1,v=1-(Math.floor(i/N)+.5)*2/N
      const rr=1-u*u-v*v
      if(rr<=0)continue
      const z=Math.sqrt(rr)
      const az=.5+Math.atan2(u,z)/(2*Math.PI)+frame*.00065
      const ix=Math.floor(az*w)%w,iy=Math.floor(h*(.5-Math.asin(v)/Math.PI))
      const k=(ix+w*iy)*4
      const mu=Math.max(0,-.79*u+.46*v+.395*z)
      const light=.09+1.44*Math.pow(mu,.56)
      const rim=(1-z)**3
      for(let j=0;j<3;j++)pixels.data[i*4+j]=globe.src[k+j]*light+9+j*6+rim*(17+mu*57)
      pixels.data[i*4+3]=Math.min(255,rr*11000)
    }
    gc.putImageData(pixels,0,0);globe.frame=frame
  }
  c.drawImage(globe.map,x-r,y-r,2*r,2*r)
}
export function drawTransit(c,w,h,event,t,eye,seed){
  const r=Math.min(h*.085,w*.161)*eye.zoom
  const x=w*(.5+eye.x),y=h*((w<h&&h<725?.351:.316)+eye.y)
  switch(event){
    case 'Kilonova':
    case 'Star flock':
      stardust(c,x,y,r,event,t,seed)
      break
    case 'Copper moon':{
      c.save()
      c.translate(x+r*(.5-t*.052),y)
      disc(c,0,0,r,'moon',t)
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip()
      const shadow=c.createRadialGradient((t-11)*.27*r,-r*.17,0,(t-11)*.27*r,-r*.17,r*1.67)
      shadow.addColorStop(0,'#130708fa');shadow.addColorStop(.63,'#7c291bbd');shadow.addColorStop(1,'#b5461500')
      c.fillStyle=shadow;c.fillRect(-r,-r,2*r,2*r)
      c.restore()
      break
    }
    case 'Ring passage':{
      c.save();c.translate(x,y);c.rotate(-.31)
      for(const front of [false,true]){
        if(front)disc(c,0,0,r*.76,'saturn',t)
        for(let j=0;j<52;j++){
          const a=r*(.87+j*.014)
          c.strokeStyle=j%6?'#e9ce9796':'#5e5867ab';c.lineWidth=r*.011
          c.beginPath();c.ellipse(0,0,a,a*.25,0,front?0:Math.PI,front?Math.PI:Math.PI*2);c.stroke()
        }
      }
      c.restore()
      disc(c,x+1.34*r*Math.cos(t*.32),y-r*.6*Math.sin(t*.32),r*.096,'moon',t)
      break
    }
    default:return false
  }
  return true
}
// Reuse the C++ renderer's inverse-depth pass to extract the actual horizon.
// No planet or trail is ever composited over a foreground mountain.
export function softwareView(world,site){
  const base='./surfaces/'+site.terrain
  const photo=asset(base+'.webp'),depth=asset(base+'-z.webp')
  const galaxy=asset('./cinema/cosmos.webp'),actor=asset('./poses/wistful.webp')
  const rand=rng(world.seed),stars=Array.from({length:470},()=>[rand(),rand(),rand()])
  const light=site.terrain==='lava'?'#bd5034':site.flora?'#608f71':site.ice?'#6583ac':'#b28267'
  let ridge
  function assemble(){
    if(!depth.naturalWidth||!photo.naturalWidth)return
    const w=photo.naturalWidth,h=photo.naturalHeight
    ridge=buffer(w,h)
    const ctx=ridge.getContext('2d'),mini=buffer(depth.width,depth.height).getContext('2d')
    mini.drawImage(depth,0,0)
    const mask=mini.getImageData(0,0,depth.width,depth.height).data
    ctx.beginPath();ctx.moveTo(0,h)
    for(let x=0;x<depth.width;x++){
      let y=0
      while(y<depth.height&&mask[(x+y*depth.width)*4]<4)y++
      ctx.lineTo(x*w/depth.width,(y+1)*h/depth.height)
    }
    ctx.lineTo(w,h);ctx.closePath();ctx.clip();ctx.drawImage(photo,0,0)
    ctx.fillStyle='#05122c3d';ctx.fillRect(0,0,w,h)
  }
  return {
    begin(c,w,h,eye,t){
      const g=c.createLinearGradient(0,0,0,h*.61)
      g.addColorStop(0,'#010511');g.addColorStop(.42,'#0d1c32');g.addColorStop(1,light)
      c.fillStyle=g;c.fillRect(0,0,w,h)
      if(galaxy.naturalWidth){
        c.globalAlpha=.58;c.globalCompositeOperation='screen'
        const ww=Math.max(h*1.69,w*1.35)
        c.drawImage(galaxy,(w-ww)*(.61-eye.x*.51),-h*.06+eye.y*h*.38,ww,ww/2)
        c.globalCompositeOperation='source-over'
      }
      c.fillStyle='#ecf6ff'
      for(const [x,y,r] of stars){
        c.globalAlpha=.17+r*.73
        c.fillRect(((x+eye.x+t*.00024+1)%1)*w,(y*.65+eye.y)*h,r*1.25,r*1.25)
      }
      c.globalAlpha=1
    },
    finish(c,w,h,eye,t,visible){
      if(!ridge)assemble()
      const {altitude,yaw}=framing(w,h,eye,0)
      const ww=Math.max(w*1.52,h*2.36)*Math.max(.92,eye.zoom)
      const hh=ww*9/16
      const base=h*(.631+eye.y*.76-eye.rise*.14+(altitude-4.5)*.003)
      if(ridge)c.drawImage(ridge,(w-ww)*.51+yaw*w*.46,base-hh*.423,ww,hh)
      // The ledge follows the near camera. The distant terrain stays behind it.
      if(eye.travel<.22&&visible&&actor.naturalWidth){
        const size=Math.min(w*.33,h*.198)*eye.zoom,x=w*(.73+eye.x*.56),foot=h*(.798+eye.y*.71+eye.travel)
        const stone=asset('./field/'+(site.ice?'frost':site.flora?'moss':site.terrain==='lava'?'cinder':'ledge-medium')+'.webp')
        if(stone.naturalWidth)c.drawImage(stone,x-size*.74,foot-size*.23,size*3.68,size*1.95)
        c.drawImage(actor,x-size*.46,foot-size*.932,size,size)
      }
    }
  }
}

function halo(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'#00000000')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}

export function drawImpact(c,w,h,eye,t,seed){
  const rand=rng(seed),p=impactPath(t)
  const f=h*.91/(45-p.z),x=w*(.5+eye.x)+(p.x-2)*f,y=h*(.64+eye.y*.76-eye.rise*.14)-p.y*f
  c.save();c.globalCompositeOperation='lighter'
  if(t<contactTime){
    for(let i=0;i<30;i++){
      const dx=(-8+rand()*12)*f,dy=(-29+rand()*11)*f
      const g=c.createLinearGradient(x,y,x+dx,y+dy)
      g.addColorStop(0,'#ffa34e80');g.addColorStop(1,'#87cfff00')
      c.strokeStyle=g;c.lineWidth=f*.5
      c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke()
    }
    halo(c,x,y,5*f,'#ff7926');halo(c,x,y,1.4*f,'#fff9ca')
  }else{
    const age=t-contactTime
    halo(c,x,y,h*.56*impactFlash(t)+1,'#ffce87')
    for(let i=0;i<245;i++){
      const a=rand()*Math.PI*2,d=age*f*(5+rand()*17)
      const j=age*f*(6+rand()*15-age*13)
      c.fillStyle=i%2?'#ff7b2b':'#ffe3a9'
      c.fillRect(x+Math.cos(a)*d,y-j+Math.sin(a)*d*.28,2,2)
    }
  }
  c.restore()
}

// Small deterministic point set for devices without a WebGL context.
function stardust(c,x,y,r,event,t,seed){
  const rand=rng(seed),flock=event==='Star flock'
  c.save()
  c.translate(x,y)
  c.globalCompositeOperation='lighter'
  c.rotate(flock?.24*Math.sin(t*.46):-.39+.035*t)
  const age=Math.max(0,t-12)
  for(let i=0;i<980;i++){
    const u=rand(),v=rand(),z=rand()
    let a,b
    if(flock){
      const span=u*2-1,edge=Math.abs(span),phase=t*1.12-3.3*edge-.83*v
      a=span*(2.06-.23*Math.cos(phase))+.42*Math.sin(t*.31)
      b=(.16+.71*edge)*Math.sin(phase)+.26+(.4-v)*(1-edge)*.42+(z-.5)*(.1+.6*v*v)
      c.fillStyle=z>.95?'#ffe2ac':edge<.54?'#53dfef':'#959aff'
    }else{
      const left=Math.max(0,12-t+u*u*3.4)
      const angle=age?v*6.28+u*1.8:(i%2)*Math.PI-5.4*Math.sqrt(left)
      const radius=age?.55*Math.sqrt(age)*(.55+.83*z):.36*Math.sqrt(left)
      a=radius*Math.cos(angle)+(v-.5)*(.03+u*.14)
      b=radius*Math.sin(angle)*.59+(z-.5)*.16
      c.fillStyle=age||i%2?'#ffab62':'#78bbff'
    }
    c.globalAlpha=.15+.47*z
    c.fillRect(a*r,-b*r,1+v,1+v)
  }
  if(!flock)halo(c,0,0,1+r*Math.exp(-(((t-12.15)*1.75)**2)),'#fff1be')
  c.restore()
}
