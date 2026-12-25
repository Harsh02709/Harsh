import {rng} from './worlds.js'
import {relief,framing} from './horizon.js'

// Lightweight optical view for a lost context, data saving or the first GPU frame.
const textures=new Map()
export const postersReady=new EventTarget()
function disc(c,x,y,r,name,t){
  if(!textures.has(name)){
    const img=new Image()
    img.onload=()=>postersReady.dispatchEvent(new Event('load'))
    img.src='./maps/'+name+'.webp'
    textures.set(name,img)
  }
  const img=textures.get(name)
  c.save();c.translate(x,y)
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip()
  c.fillStyle=name==='saturn'?'#ecd5ad':name==='mars'?'#cd7a4b':'#bccde0'
  c.fillRect(-r,-r,2*r,2*r)
  if(img.naturalWidth)c.drawImage(img,-r*(2.8+t*.026),-r,5.5*r,2*r)
  const g=c.createRadialGradient(-r*.62,-r*.59,r*.26,-r*.72,-r*.54,1.73*r)
  g.addColorStop(0,'#ffe7be33');g.addColorStop(.44,'#25335444')
  g.addColorStop(.65,'#070d1def');g.addColorStop(1,'#020816ff')
  c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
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
// Software perspective projection of the same valley when WebGL is unavailable.
// Draw the foreground last so a distant object can never cover the mountains.
export function softwareView(world,site){
  const rand=rng(world.seed),height=relief(world.seed,site)
  const stars=Array.from({length:755},()=>[rand(),rand(),rand()])
  const strips=[145,92,54,28].map(d=>Array.from({length:501},(_,i)=>{
    const x=(i-250)*d*.01
    return [x,height(x,-d),d]
  }))
  return {
    begin(c,w,h,eye,t){
      const g=c.createLinearGradient(0,0,0,h*.63)
      g.addColorStop(0,'#010711');g.addColorStop(.65,'#162d47');g.addColorStop(1,'#a06c58')
      c.fillStyle=g;c.fillRect(0,0,w,h)
      c.fillStyle='#ecf6ff'
      for(const [x,y,r] of stars){
        c.globalAlpha=.17+r*.73
        c.fillRect(((x+eye.x+t*.00024+1)%1)*w,(y*.65+eye.y)*h,r*1.25,r*1.25)
      }
      c.globalAlpha=1
    },
    finish(c,w,h,eye){
      const {altitude,z,yaw,pitch,fov}=framing(w,h,eye,0)
      const focus=h*.5/Math.tan(.5*fov)
      const lake=h*.5+focus*(pitch+altitude/(87+z))
      for(const [i,row] of strips.entries()){
        c.fillStyle=['#374559','#1c3044','#101f2e','#09131c'][i]
        c.beginPath();c.moveTo(-w,h)
        for(const [x,y,d] of row){
          const k=focus/Math.max(2,d+z)
          if(y<=0)c.lineTo(w*.5+x*k+yaw*focus,lake+1)
          else c.lineTo(w*.5+x*k+yaw*focus,h*.5+pitch*focus+(altitude-y)*k)
        }
        c.lineTo(w*3,h);c.closePath();c.fill()
      }
      const pool=c.createLinearGradient(0,lake,0,h)
      pool.addColorStop(0,'#223449');pool.addColorStop(1,'#040812')
      c.fillStyle=pool;c.fillRect(0,lake,w,h)
    }
  }
}
