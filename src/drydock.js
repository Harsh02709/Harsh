// A station in the launch sector. The cockpit overlay shares the pilot's
// projection, so the same geometry also works with software planet stamps.
import {clamp,rng} from './worlds.js'

const tau=Math.PI*2
const hull=['#e3e9ef','#93adcd','#5a708f','#253451','#131b32','#5c7185']
const gold=['#ffdfa2','#ffaf56','#c67229','#6a351d','#281a1a','#8e4824']
const glass=['#ccf8ff','#72e7ff','#4d9cb9','#31506c','#142b48','#1c6891']
const solar=['#314d75','#3963a0','#1c4274','#15284e','#081635','#556a97']
const sides=[[0,1,3,2],[2,3,7,6],[1,5,7,3],[0,4,5,1],[4,6,7,5],[0,2,6,4]]
export function stationMesh(){
  const vertices=[],faces=[],lamps=[]
  // Every module has a local frame. Part 1 rotates around the spindle
  // and the two solar arrays track the sun with independent bearings.
  function box(part,x,y,z,w,h,d,palette=hull,angle=0){
    const start=vertices.length,c=Math.cos(angle),s=Math.sin(angle)
    for(let i=0;i<8;i++){
      const a=x+w*((i&1)-.5),b=y+h*(((i>>1)&1)-.5)
      vertices.push([a*c-b*s,b*c+a*s,z+d*((i>>2)-.5),part])
    }
    for(let i=0;i<6;i++)faces.push([sides[i].map(k=>k+start),palette[i]])
  }
  box(0,0,0,0,53,1.06,1.1)
  box(0,0,0,0,3.4,3.6,16)
  box(0,0,0,-9,2.9,2.9,2,gold)
  box(0,0,0,-10.2,1.8,1.8,.68,glass)
  for(let j=0;j<32;j++){
    const a=j*tau/32
    box(1,9.2,0,0,1.86,1.9,3.9,j%8===0?gold:j%4===0?solar:hull,a)
    box(1,9.22,0,-2.03,.77,1.53,.16,j%2?glass:solar,a)
    if(j%8===0)box(1,4.7,0,0,7.8,.54,.76,hull,a)
    if(j%4===0)lamps.push([10.24*Math.cos(a),10.24*Math.sin(a),-1.9,1])
  }
  for(const side of [-1,1]){
    const part=side<0?2:3
    box(0,side*13,0,0,3.3,2.35,2.2,gold)
    box(0,side*14.5,0,0,1,2.64,2.48)
    for(const panel of [18.6,24.7]){
      const x=panel*side
      box(part,x,0,0,5.6,21,.32,solar)
      for(const sign of [-1,1]){
        box(part,x,5.35*sign,-.24,5.16,9.7,.12,solar)
        for(let i=1;i<6;i++)box(part,x,(.53+i*1.6)*sign,-.34,5.16,.104,.06,hull)
      }
      box(part,x,0,-.39,.15,20.7,.18,gold)
      for(const edge of [-1,1])box(part,x+2.77*edge,0,-.29,.15,21,.2,gold)
    }
    lamps.push([side*27.55,0,0,part])
    box(0,0,side*4.7,6,.57,8,.65)
    box(0,0,side*9.4,6,2.7,1.63,2.64,gold)
  }
  return {vertices,faces,lamps}
}

export function stationPose(compact,t){
  const a=t*.012
  return [(compact?-42:-75)+29*Math.sin(a), (compact?-56:-14)+8*Math.sin(a),213+29*(1-Math.cos(a))]
}

export function drydock(){
  const {vertices,faces,lamps}=stationMesh(),rand=rng(9543)
  const ballast=Array.from({length:162},(_,i)=>{
    const a=rand()*tau,d=48+rand()*189,r=.15+rand()**7*2.73
    return [Math.cos(a)*d*.85,Math.sin(a)*d*.32,d,r,a,i]
  }).sort((a,b)=>b[2]-a[2])
  return (ctx,project,eye,w,h,focus,t,spark)=>{
    const phone=w<h
    const [cx,cy,cz]=stationPose(phone,t)
    const x=cx-eye.x,y=cy-eye.y,z=cz-eye.z
    const centre=project(x,y,z)
    const k=phone?.68:1.26
    if(centre&&centre[2]>36*k){
      const r=focus*31*k/centre[2]
      if(centre[0]>-r&&centre[0]<w+r&&centre[1]>-r&&centre[1]<h+r){
        const angle=-.32+.16*Math.sin(t*.13),ax=Math.cos(angle),ay=Math.sin(angle)
        const yaw=.52+.29*Math.cos(t*.095),ca=Math.cos(yaw),sa=Math.sin(yaw)
        const spin=.171*t,cs=Math.cos(spin),sn=Math.sin(spin)
        const swing=.32+.4*Math.sin(.21*t),sw=Math.sin(swing),cw=Math.cos(swing)
        function transform([u,v,l,part]){
          if(part===1)[u,v]=[u*cs-v*sn,v*cs+u*sn]
          if(part>1)[v,l]=[v*cw-l*sw,l*cw+v*sw]
          const a=ca*u+sa*l,b=v*.97+.243*(ca*l-sa*u)
          return project(x+k*(ax*a-ay*b),y+k*(ay*a+ax*b),z+k*(.97*(ca*l-sa*u)-.243*v))
        }
        const projected=vertices.map(transform)
        const ordered=[]
        for(const [idx,color] of faces){
          const a=projected[idx[0]],b=projected[idx[1]],c=projected[idx[2]],d=projected[idx[3]]
          if(!a||!b||!c||!d)continue
          if((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))continue
          ordered.push([a[2]+b[2]+c[2]+d[2],a,b,c,d,color])
        }
        ordered.sort((a,b)=>b[0]-a[0])
        ctx.save()
        ctx.globalAlpha=clamp((centre[2]/k-36)/29,0,1)*clamp((r-7)*.11,0,1)
        ctx.lineJoin='round';ctx.lineWidth=.65
        for(const [,a,b,c,d,color] of ordered){
          ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.lineTo(d[0],d[1]);ctx.closePath()
          ctx.fillStyle=color;ctx.fill()
          ctx.strokeStyle=r>95?'#070f2255':color;ctx.stroke()
        }
        ctx.globalCompositeOperation='lighter'
        for(const lamp of lamps){
          const p=transform(lamp)
          if(!p)continue
          const s=Math.max(4,r*(.062+.048*Math.max(0,Math.cos(2.1*t+lamp[0]))))
          ctx.drawImage(spark,p[0]-s,p[1]-s,2*s,2*s)
        }
        ctx.restore()
      }
    }
    // Loose fragments occupy a sloped stream on both sides of the route.
    // Side and rear views see the same stones as the camera passes through.
    ctx.save()
    for(const [a,b,d,size,phase,i] of ballast){
      const p=project(a-eye.x,.41*a+b-36-eye.y,d-eye.z)
      if(!p||p[2]<10||p[2]>570)continue
      const [u,v,depth]=p,R=size*focus/depth
      if(R<.56||u<-R||u>w+R||v<-R||v>h+R)continue
      ctx.globalAlpha=clamp((depth-10)/40,0,1)*.93
      ctx.save();ctx.translate(u,v);ctx.rotate(phase+t*(.032+i%4*.06));ctx.scale(R,R)
      ctx.fillStyle=i%2?'#b8cce2':'#ffe2b2'
      ctx.beginPath();ctx.moveTo(-1,-.21);ctx.lineTo(-.21,-.78);ctx.lineTo(.82,-.34);ctx.lineTo(.94,.25);ctx.lineTo(-.36,.7);ctx.closePath();ctx.fill()
      if(R>2){
        ctx.fillStyle='#4a5870';ctx.beginPath();ctx.moveTo(-1,-.19);ctx.lineTo(-.18,-.45);ctx.lineTo(.82,-.34);ctx.lineTo(.94,.25);ctx.lineTo(-.36,.7);ctx.closePath();ctx.fill()
        ctx.fillStyle='#101929';ctx.beginPath();ctx.moveTo(-.36,.7);ctx.lineTo(-.04,.03);ctx.lineTo(.82,-.34);ctx.lineTo(.94,.25);ctx.fill()
      }
      ctx.restore()
    }
    ctx.restore()
  }
}
