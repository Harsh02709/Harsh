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
function relay(c,x,y,r,angle){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r)
  c.fillStyle='#edce9a';c.fillRect(-.93,-.023,1.86,.046)
  for(const s of [-1,1]){
    c.fillStyle='#234a76';c.strokeStyle='#9ab6d5';c.lineWidth=.012
    for(let i=0;i<4;i++){
      const x=s*(.21+i*.19)
      c.fillRect(x,-.15,s*.18,.3);c.strokeRect(x,-.15,s*.18,.3)
    }
  }
  c.fillStyle='#c09254';c.fillRect(-.14,-.22,.28,.36)
  c.fillStyle='#fff3cd';c.fillRect(-.15,-.2,.08,.31)
  c.beginPath();c.ellipse(0,.18,.18,.08,0,0,Math.PI*2);c.fill()
  c.restore()
}
export function drawTransit(c,w,h,event,t,eye){
  const r=Math.min(h*.085,w*.161)*eye.zoom
  const x=w*(.5+eye.x),y=h*((w<h&&h<725?.351:.316)+eye.y)
  switch(event){
    case 'Lunar relay':
      disc(c,x+r*(.11-.014*t),y,r,'moon',t)
      relay(c,x+r*(t*.132-1.5+eye.x),y+r*(.69-.05*t+eye.y),.12*r,-.44+.035*t)
      break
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
    case 'Twin transit':
      disc(c,x,y,r,'neptune',t)
      disc(c,x+r*(t*.13-1.43),y+r*(.45-.04*t),r*.46,'mars',t)
      break
    case 'Solar fleet':
      for(let i=0;i<3;i++)relay(c,x+r*(.096*t-1.45+.48*i),y+r*(.49*Math.cos(i*2+t*.22)),r*(.28+.16*i),-.35+.4*Math.sin(i+t*.3))
      break
    default:return false
  }
  return true
}
// Reuse the C++ renderer's inverse-depth pass to extract the actual horizon.
// No planet or trail is ever composited over a foreground mountain.
export function softwareView(world,site){
  const base='./surfaces/'+site.terrain
  const photo=asset(base+'.webp'),depth=asset(base+'-z.webp')
  const galaxy=asset('./cinema/cosmos.webp'),actor=asset('./folio/luna.webp')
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
        c.drawImage(actor,x-size*.39,foot-size*1.02,size*.82,size*.82)
      }
    }
  }
}
