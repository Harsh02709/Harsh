import {clamp,smooth} from './worlds.js'

const tau=Math.PI*2
const orbitRadius=3.68
const lapSeconds=16
const turnNear=(from,to)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))

// A segment, not a reticle test. A low frame rate, a sideways skim or
// reversing into the night side must all resolve to the first surface crossed.
export function intercept(from,to,cluster){
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z
  const speed2=dx*dx+dy*dy+dz*dz
  if(!speed2)return null
  let closest=Infinity,hit=null
  for(const body of cluster){
    const [x,y,z,r]=body
    const a=from.x-x,b=from.y-y,c=from.z-z
    const gap=a*a+b*b+c*c-(1.18*r)**2
    const dot=a*dx+b*dy+c*dz
    if(dot>=0)continue
    const discriminant=dot*dot-speed2*gap
    if(discriminant<0)continue
    const t=Math.max(0,(-dot-Math.sqrt(discriminant))/speed2)
    if(t<=1&&t<closest){closest=t;hit=body}
  }
  if(!hit)return null
  return {body:hit,x:from.x+dx*closest,y:from.y+dy*closest,z:from.z+dz*closest}
}

export function firstContact(from,to,cluster){
  return intercept(from,to,cluster)?.body??null
}

// Pick a reachable neighbour, checking both the transfer and the entire
// orbital envelope. Recent destinations lose priority even across sectors.
export function nextDestination(pose,cluster,recent=[],preferred=null){
  const {x,y,z,yaw,pitch}=pose
  const sx=Math.sin(yaw)*Math.cos(pitch),sy=Math.sin(pitch),sz=Math.cos(yaw)*Math.cos(pitch)
  let best=Infinity,next=null
  for(const body of cluster){
    const [a,b,c,r,id]=body
    if(id===recent.at(-1))continue
    const dx=a-x,dy=b-y,dz=c-z,d=Math.hypot(dx,dy,dz)
    if(!d||d>2050)continue
    const facing=(dx*sx+dy*sy+dz*sz)/d
    const rank=d+440*(1-facing)+Math.abs(dy)/d*220+(recent.includes(id)?3000:0)
      -(preferred?.centre.every((v,i)=>v===body[i])?4000:0)
    if(rank>=best)continue
    let room=orbitRadius*r
    for(const other of cluster){
      if(other===body)continue
      const [u,v,w,s]=other
      const t=clamp(((u-x)*dx+(v-y)*dy+(w-z)*dz)/(d*d),0,1)
      if(Math.hypot(u-x-t*dx,v-y-t*dy,w-z-t*dz)<s*1.24){room=0;break}
      room=Math.min(room,Math.hypot(u-a,v-b,w-c)-s*1.42)
    }
    if(room<r*2.65)continue
    best=rank
    next={id,centre:[a,b,c],radius:r,range:room}
  }
  return next
}

// A leg begins exactly at the previous camera pose. First steer toward
// the new world, brake into its orbit, then fly one complete inclined lap.
export function flyby({x,y,z,yaw,pitch},target,mode='auto'){
  const [a,b,c]=target.centre
  const dx=a-x,dy=b-y,dz=c-z
  const initial=Math.hypot(dx,dy,dz),range=target.range??orbitRadius*target.radius
  const angle=turnNear(yaw,Math.atan2(dx,dz))
  const elev=Math.atan2(dy,Math.hypot(dx,dz))
  const fast=mode==='fast'
  const aimTime=fast?.61+Math.abs(angle-yaw)*.29:1.4+Math.abs(angle-yaw)*.58
  const arrival=mode==='resume'?0:aimTime+(fast?clamp(Math.abs(initial-range)/620,.95,2.35):clamp(Math.abs(initial-range)/205,1.2,7.5))
  const sample=seconds=>{
    const aim=arrival?smooth(clamp(seconds/aimTime,0,1)):1
    const approach=arrival?smooth(clamp((seconds-aimTime*.55)/(arrival-aimTime*.55),0,1)):1
    const t=clamp((seconds-arrival)/lapSeconds,0,1)
    // Constant angular velocity through most of the lap, with soft banks
    // at either end. Integrate the two linear speed ramps analytically.
    const ramp=.14
    const sweep=(t<ramp?t*t/(2*ramp):t>1-ramp?1-ramp-(1-t)**2/(2*ramp):t-ramp/2)/(1-ramp)
    const bearing=angle+tau*sweep
    const rise=elev*(1-smooth(Math.min(1,t*3)))+.17*Math.sin(tau*sweep)
    const distance=initial+(range-initial)*approach
    const far=distance*Math.cos(rise)
    return {x:a-far*Math.sin(bearing),y:b-distance*Math.sin(rise),z:c-far*Math.cos(bearing),
      yaw:yaw+(bearing-yaw)*aim,pitch:pitch+(clamp(rise-.132,-1.48,1.48)-pitch)*aim,
      bank:clamp((angle-yaw)*.28,-.7,.7)*Math.sin(Math.PI*aim)+.41*Math.min(1,t/ramp,(1-t)/ramp),
      orbiting:seconds>=arrival&&t<1,done:t===1}
  }
  sample.entry=sample(arrival)
  return sample
}

// A straight line back from the far side would cut through the planet.
// First follow the cleared orbital shell to the stored transfer point,
// then retrace the same safe segment in either direction.
function retrace(pose,current,target,exit,entry){
  const [a,b,c]=current.centre
  const bearing=p=>Math.atan2(a-p.x,c-p.z)
  const elevation=p=>Math.atan2(b-p.y,Math.hypot(a-p.x,c-p.z))
  const angle=bearing(pose),rise=elevation(pose)
  const turn=turnNear(angle,bearing(exit))-angle,tilt=elevation(exit)-rise
  const duration=.18+.39*Math.hypot(turn,tilt)
  const lap=flyby(entry,target,'resume')
  const end=lap(0)
  const yaw=pose.yaw+turn,finalYaw=turnNear(yaw,end.yaw)
  const offset=finalYaw-end.yaw
  return seconds=>{
    if(seconds<duration){
      const f=smooth(seconds/duration),az=angle+turn*f,el=rise+tilt*f
      const horizontal=current.range*Math.cos(el)
      return {x:a-horizontal*Math.sin(az),y:b-current.range*Math.sin(el),z:c-horizontal*Math.cos(az),
        yaw:pose.yaw+turn*f,pitch:pose.pitch+(exit.pitch-pose.pitch)*f,bank:.3*Math.sin(Math.PI*f)*Math.sign(turn)}
    }
    const t=(seconds-duration)/2
    if(t>=1){
      const p=lap(seconds-duration-2)
      p.yaw+=offset
      return p
    }
    const f=smooth(t),pan=smooth(Math.min(1,t*1.65))
    return {x:exit.x+(entry.x-exit.x)*f,y:exit.y+(entry.y-exit.y)*f,z:exit.z+(entry.z-exit.z)*f,
      yaw:yaw+(finalYaw-yaw)*pan,pitch:exit.pitch+(end.pitch-exit.pitch)*pan,bank:.24*Math.sin(Math.PI*pan)*Math.sign(finalYaw-yaw)}
  }
}

// One history per uninterrupted Auto session. Keep positions as well as
// IDs because separate sectors can contain copies of the same world.
export function tourRoute(){
  const stops=[]
  let index=-1
  return (pose,cluster,direction=1,preferred=null,fast=false)=>{
    const next=index+direction
    if(next<0)return null
    let path
    if(next===stops.length){
      const target=nextDestination(pose,cluster,stops.slice(-10).map(s=>s.target.id),preferred)
      if(!target)return null
      path=flyby(pose,target,fast?'fast':'auto')
      stops.push({target,departure:pose,entry:path.entry})
    }else{
      const link=stops[Math.max(next,index)]
      path=retrace(pose,stops[index].target,stops[next].target,
        direction<0?link.entry:link.departure,direction<0?link.departure:link.entry)
    }
    index=next
    if(stops.length>32){stops.shift();index--}
    return {target:stops[index].target,path,canBack:index>0}
  }
}
