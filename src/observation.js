import {skyCycle} from './phenomena.js'
import {clamp} from './worlds.js'

export const seconds=22
export const deepPasses={
  'Spiral galaxy':'Watch the star lanes turn around the brighter core.',
  'Fireball':'A single meteor splits into hot fragments.',
  'Copper moon':'The planet’s shadow sweeps across a cratered moon.',
  'Star nursery':'Young stars shine through a cloud of gas and dust.',
  'Pulsar':'Twin jets sweep around a compact spinning star.',
  'Dark lens':'A glowing disc bends around a black hole.',
  'Light echo':'An expanding shell catches light from a stellar flash.',
  'Solar flare':'A loop of hot plasma arches over the stellar limb.',
  'Star trails':'A long exposure traces the rotation of the sky.'
}
export const notes={
  ...deepPasses,
  'Lunar relay':'A sunlit relay rolls across the cratered limb.',
  'Ring passage':'Watch two moons slip behind the ring plane.',
  'Twin transit':'A rust-red moon eclipses an ice giant.',
  'Solar fleet':'Three solar probes bank into formation.',
  'Aurora':'Curtains of charged particles ripple along the field.',
  'Comet':'The nucleus sheds a fan of sunlit dust.',
  'Meteor shower':'Trails diverge from a common radiant.',
  'Eclipse':'Look for the corona at mid-transit.',
  'Lightning':'Follow the branching discharge across the clouds.'
}
export function programme(world,site,extended=true){
  const events=['Lunar relay','Ring passage','Twin transit','Solar fleet']
  const offset=world.id===2?0:world.seed%events.length
  const local=[...events.slice(offset),...events.slice(0,offset),...skyCycle(world,site)]
  return extended?[...local,...Object.keys(deepPasses)]:local
}

// Discard suspended wall time. Viewing time and playhead are independent:
// a scrub is not a discovery and an intentionally paused scene still counts.
export function tick(clock,now,blocked,playing){
  const dt=clock.last==null?0:clamp((now-clock.last)*.001,0,.25)
  clock.last=blocked?null:now
  if(blocked)return false
  clock.seen+=dt
  if(playing)clock.time=Math.min(seconds,clock.time+dt)
  return playing&&clock.time>=seconds
}

export function bindLens(node,lens,onTap){
  let tap
  const fingers=new Map()
  const separation=()=>{
    const [a,b]=[...fingers.values()]
    return b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):1
  }
  const zoom=k=>{lens.zoom=clamp(lens.zoom*k,.7,1.6)}
  const wheel=e=>{if(!e.ctrlKey)zoom(Math.exp(-e.deltaY*.001))}
  node.onpointerdown=e=>{
    if(e.button!==0||fingers.size===2)return
    tap=fingers.size?null:{id:e.pointerId,x:e.clientX,y:e.clientY}
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    node.setPointerCapture(e.pointerId)
  }
  node.onpointermove=e=>{
    const f=fingers.get(e.pointerId)
    if(!f)return
    const gap=separation(),dx=e.clientX-f.x,dy=e.clientY-f.y
    if(tap&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>7)tap=null
    f.x=e.clientX;f.y=e.clientY
    if(fingers.size===2)zoom(separation()/gap)
    else{
      lens.x=clamp(lens.x+dx/node.clientWidth,-.26,.26)
      lens.y=clamp(lens.y+dy/node.clientHeight,-.129,.129)
    }
  }
  node.onpointerup=e=>{
    if(onTap&&tap?.id===e.pointerId){
      const b=node.getBoundingClientRect()
      onTap((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)
    }
    fingers.delete(e.pointerId);tap=null
  }
  node.onpointercancel=node.onlostpointercapture=e=>{fingers.delete(e.pointerId);if(tap?.id===e.pointerId)tap=null}
  node.addEventListener('wheel',wheel,{passive:true})
  return ()=>{
    node.removeEventListener('wheel',wheel)
    node.onpointerdown=node.onpointermove=node.onpointerup=node.onpointercancel=node.onlostpointercapture=null
  }
}
